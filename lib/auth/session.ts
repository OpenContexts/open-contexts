// Data Access Layer for the current user. Every server-side permission check goes
// through here (pages, server actions, route handlers), never through layouts alone.
import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { MODERATOR_ROLES, type Role } from "@/lib/constants";
import { auth } from "./index";
import { ownAvatar } from "@/lib/avatars";
import { accountGaps, type ProfileGap } from "./profile";
import { completeProfileHref, type SignInState } from "./profile-rules";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** The profile picture's address, if one was uploaded here (lib/avatars.ts). */
  image?: string;
  /** What the account still needs before it may contribute (lib/auth/profile.ts); empty when complete. */
  gaps: ProfileGap[];
  /** A full name and a confirmed email address (lib/auth/profile.ts): may submit, comment, vote and upload. */
  complete: boolean;
  /** The session cookie said the account was not complete, so it was read from the database (see SessionRefresh). */
  readFresh: boolean;
};

/**
 * The signed-in user, or null.
 * Visitors without a session cookie cost no database query; signed-in ones usually none either, as the session is
 * read from its cookie cache. Once per request however many parts of the page ask.
 */
export const getCurrentUser = cache(async function getCurrentUser(): Promise<CurrentUser | null> {
  // Request time only. Without this, Next.js pre-runs the session lookup while prerendering
  // with the session cookie, and Better Auth's expiry check (`new Date()`) and database query
  // fail there.
  await connection();
  const requestHeaders = await headers();
  let session = await auth.api.getSession({ headers: requestHeaders });
  let gaps = session ? await accountGaps(session.user) : [];
  // The session usually comes from its cookie (session.cookieCache in lib/auth/index.tsx), which may be a few days
  // old. An account that was not complete then may be by now, e.g. with an address confirmed in another browser:
  // such accounts are read from the database instead, until SessionRefresh renews the cookie.
  const readFresh = !!session && gaps.length > 0;
  if (readFresh) {
    session = await auth.api.getSession({ headers: requestHeaders, query: { disableCookieCache: true } });
    gaps = session ? await accountGaps(session.user) : [];
  }
  if (!session || session.user.banned) return null;
  const { id, name, email, role, image } = session.user;
  return { id, name, email, role: (role as Role | null | undefined) ?? "user", image: ownAvatar(image), gaps, complete: !gaps.length, readFresh };
});

/** The visitor's SignInState, for SignedInProvider. */
export async function signInState(): Promise<SignInState> {
  const user = await getCurrentUser();
  return !user ? "signed-out" : user.complete ? "ready" : "incomplete";
}

export function isModerator(user: CurrentUser | null): boolean {
  return !!user && MODERATOR_ROLES.includes(user.role);
}

export async function requireUser(redirectTo = "/"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(redirectTo)}`);
  return user;
}

/** For the pages with a submission form: signed in, with a complete profile (else sent to /account first). */
export async function requireContributor(redirectTo: string): Promise<CurrentUser> {
  const user = await requireUser(redirectTo);
  if (!user.complete) redirect(completeProfileHref(redirectTo));
  return user;
}

export async function requireModerator(): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  // 404 rather than 403, so the admin area does not advertise itself.
  if (!isModerator(user)) notFound();
  // Moderators need a full name and a confirmed email address like everyone else.
  if (!user.complete) redirect(completeProfileHref("/admin"));
  return user;
}

export function isAdmin(user: CurrentUser | null): boolean {
  return user?.role === "admin";
}

/** For user management and other admin-only areas. Moderators only review submissions. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireModerator();
  if (!isAdmin(user)) notFound();
  return user;
}

/** Why `actor` may not block `target`, or undefined if they may. Shared by the block action and the UI. */
export function blockRefusal(actor: CurrentUser, target: { id: string; role: string | null } | undefined): string | undefined {
  if (!target) return "This user no longer exists.";
  if (target.id === actor.id) return "You cannot block yourself.";
  if (target.role === "admin") return "Admins cannot be blocked.";
  if (target.role === "moderator" && !isAdmin(actor)) return "Only admins can block moderators.";
  return undefined;
}
