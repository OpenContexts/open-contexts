import "server-only";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, captcha, genericOAuth } from "better-auth/plugins";
import { checkBotId } from "botid/server";
import { revalidateTag } from "next/cache";
import { MODERATOR_ROLES, type Role } from "@/lib/constants";
import { deleteAvatarFile } from "@/lib/data/avatars";
import { MODERATORS_TAG } from "@/lib/data/moderators";
import { sweepUploads } from "@/lib/data/uploads";
import { db, schema } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import ResetPassword from "@/emails/reset-password";
import VerifyEmail from "@/emails/verify-email";
import { isGitHubConfigured } from "./github";
import { isInstitutionalEmail } from "./institutional";
import { isOrcidConfigured, isPlaceholderEmail, orcidProvider } from "./orcid";
import { BLOCKED_MESSAGE, INSTITUTIONAL_EMAIL_ERROR, INSTITUTIONAL_EMAIL_MESSAGE } from "./institutional-messages";
import { isUsableEmail, signInMethodsTag } from "./profile";
import { FULL_NAME_ERROR, FULL_NAME_MESSAGE, isFullName } from "./profile-rules";

const isListedModerator = (u: Record<string, unknown>) => MODERATOR_ROLES.includes(u.role as Role) && !u.banned;
/** The About page lists the moderators. Not updateTag: these hooks also run in route handlers. */
const moderatorsChanged = () => revalidateTag(MODERATORS_TAG, { expire: 0 });

const github = isGitHubConfigured()
  ? { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! }
  : undefined;

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    // Proves the person owns the institutional address they signed up with.
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      if (isPlaceholderEmail(user.email)) return;
      await sendEmail({ to: user.email, subject: "Reset your OpenContexts password", template: <ResetPassword name={user.name} url={url} /> });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    // Also confirms a new address set on /account (`user.email` is then the new one). Only addresses that can
    // complete a profile are worth confirming (lib/auth/profile.ts), and placeholders take no mail.
    sendVerificationEmail: async ({ user, url }) => {
      if (!(await isUsableEmail(user.id, user.email))) return;
      await sendEmail({ to: user.email, subject: "Confirm your email for OpenContexts", template: <VerifyEmail name={user.name} url={url} /> });
    },
  },
  socialProviders: github ? { github } : {},
  session: {
    // Signed-in visitors would otherwise cost a database query on every page. The session and user are kept in a
    // signed cookie for a day, read without the database. The price: changes made elsewhere (a role, a block, a
    // sign-out on another device) reach the browser only when the day is up or the person signs in again. Their own
    // changes (name, email) update the cookie at once, and accounts that are not complete yet are always read fresh
    // (getCurrentUser). The session itself lasts 30 days from the last refresh; SessionRefresh renews both.
    expiresIn: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
    cookieCache: { enabled: true, maxAge: 1 * 24 * 60 * 60 },
  },
  account: {
    accountLinking: {
      // Lets a signed-in user connect ORCID or GitHub on /account although that account has another email address
      // (an ORCID record often has none). Only for linking by hand, while signed in: automatic linking at sign-in
      // still needs the same address, verified by the provider.
      allowDifferentEmails: true,
    },
  },
  // Rules for changes made through Better Auth's own endpoints, however they are called.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // /account changes the address with a link sent to the new one: an institutional one, or any if the account
      // has ORCID or GitHub (lib/auth/profile.ts).
      if (ctx.path === "/change-email") {
        const email: unknown = ctx.body?.newEmail;
        const session = await getSessionFromCtx(ctx);
        // Without a session, change-email refuses the request itself.
        if (session && (typeof email !== "string" || !(await isUsableEmail(session.user.id, email)))) {
          throw new APIError("BAD_REQUEST", { code: INSTITUTIONAL_EMAIL_ERROR.toUpperCase(), message: INSTITUTIONAL_EMAIL_MESSAGE });
        }
      }
      if (ctx.path === "/update-user" && ctx.body?.name !== undefined && !isFullName(String(ctx.body.name))) {
        throw new APIError("BAD_REQUEST", { code: FULL_NAME_ERROR.toUpperCase(), message: FULL_NAME_MESSAGE });
      }
    }),
  },
  // Changes made through Better Auth itself (its update-user endpoint, the admin plugin's set-role,
  // ban-user, …) rather than the dashboard's actions, which refresh the list themselves.
  databaseHooks: {
    // Whether an account may use any email address depends on its sign-in methods (acceptsAnyEmail, cached).
    account: {
      create: { after: async (a) => revalidateTag(signInMethodsTag(a.userId), { expire: 0 }) },
      update: { after: async (a) => revalidateTag(signInMethodsTag(a.userId), { expire: 0 }) },
      delete: { after: async (a) => revalidateTag(signInMethodsTag(a.userId), { expire: 0 }) },
    },
    user: {
      update: {
        after: async (u, context) => {
          if (isListedModerator(u) || context?.path?.startsWith("/admin/")) moderatorsChanged();
        },
      },
      delete: {
        after: async (u) => {
          if (isListedModerator(u)) moderatorsChanged();
          // The account's contributions went with it, and so may their images; and its profile picture.
          await Promise.all([sweepUploads(), deleteAvatarFile(u.image)]);
        },
      },
    },
  },
  user: {
    // New email-and-password accounts need an institutional address and a full name. GitHub and ORCID accounts
    // keep the address the provider gives, whatever it is, and may start without a name or address (ORCID often
    // shares no email), but cannot contribute until they have added both on /account (lib/auth/profile.ts). Only account creation is checked, so returning sign-ins and linking GitHub or
    // ORCID to an existing account are not affected.
    validateUserInfo: ({ user, source }) => {
      if (source.action !== "create-user") return;
      if (source.method === "oauth" && (source.oauth?.providerId === "github" || source.oauth?.providerId === "orcid")) return;
      if (!user.email || !isInstitutionalEmail(user.email)) {
        return { error: INSTITUTIONAL_EMAIL_ERROR, errorDescription: INSTITUTIONAL_EMAIL_MESSAGE };
      }
      if (typeof user.name !== "string" || !isFullName(user.name)) {
        return { error: FULL_NAME_ERROR, errorDescription: FULL_NAME_MESSAGE };
      }
    },
    // /account sets a new address with a confirmation link sent to it (not to the old one: an ORCID account's
    // placeholder takes no mail). The address is replaced, and counts as confirmed, once the link is opened.
    changeEmail: { enabled: true },
  },
  plugins: [
    // Adds `role`, `banned`, … to the user table and admin endpoints for user management.
    // Blocked users (banned = true) cannot sign in; see app/admin/users.
    admin({ defaultRole: "user", adminRoles: ["admin"], bannedUserMessage: BLOCKED_MESSAGE }),
    // Bot protection for signing in, signing up and asking for a password reset by email: Vercel BotID, which
    // checks invisibly in the browser (instrumentation-client.ts) that a person sends the form. Its default
    // endpoints are those three; on a local `next dev` it always lets the request through.
    captcha({ provider: "vercel-botid", checkBotId }),
    // ORCID sign-in, when configured (lib/auth/orcid.ts).
    ...(isOrcidConfigured() ? [genericOAuth({ config: [orcidProvider()] })] : []),
    // Must stay last: lets server actions set auth cookies.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
