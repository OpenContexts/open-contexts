// Whether an account may contribute. Everyone needs a full name and a confirmed email address, so that the moderators
// can reach them: an institutional one for email-and-password accounts, any for accounts with ORCID or GitHub, which
// identify the person themselves. Accounts made with ORCID or GitHub may start without them (an ORCID record often
// shares no email at all), and are asked for them on /account before they can submit, comment, vote or upload.
// Worked out from the user row and its sign-in methods, so it needs no column of its own.
import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { account } from "@/lib/db/schema";
import { isInstitutionalEmail } from "./institutional";
import { isPlaceholderEmail } from "./orcid";
import { isFullName } from "./profile-rules";

/** What is missing: a full name, a usable address, or the confirmation of that address. */
export type ProfileGap = "name" | "email" | "confirmation";

/** Sign-ins that identify the person, so that their account may use any email address. */
export const ANY_EMAIL_PROVIDERS = ["orcid", "github"];

/** The cache tag of an account's sign-in methods; Better Auth's account hooks and mergeAccounts expire it. */
export const signInMethodsTag = (userId: string) => `sign-in-methods:${userId}`;

/**
 * Whether the account has an ORCID or GitHub sign-in, so that any email address will do. Cached, since it is asked on
 * every request of such an account (getCurrentUser), and sign-in methods rarely change.
 */
export async function acceptsAnyEmail(userId: string): Promise<boolean> {
  "use cache: remote";
  cacheLife("max");
  cacheTag(signInMethodsTag(userId));
  const [row] = await db
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), inArray(account.providerId, ANY_EMAIL_PROVIDERS)))
    .limit(1);
  return !!row;
}

/** Whether the account may use `email`: never a placeholder; otherwise institutional, or any with ORCID or GitHub. */
export async function isUsableEmail(userId: string, email: string): Promise<boolean> {
  if (isPlaceholderEmail(email)) return false;
  return isInstitutionalEmail(email) || acceptsAnyEmail(userId);
}

/** `anyEmail`: the account has an ORCID or GitHub sign-in (acceptsAnyEmail). */
export function profileGaps(user: { name: string; email: string; emailVerified: boolean }, anyEmail: boolean): ProfileGap[] {
  const gaps: ProfileGap[] = [];
  if (!isFullName(user.name)) gaps.push("name");
  if (isPlaceholderEmail(user.email) || (!anyEmail && !isInstitutionalEmail(user.email))) gaps.push("email");
  else if (!user.emailVerified) gaps.push("confirmation");
  return gaps;
}

/** profileGaps, looking up the sign-in methods only when they matter: for an address that is not institutional. */
export async function accountGaps(user: { id: string; name: string; email: string; emailVerified: boolean }): Promise<ProfileGap[]> {
  const needsLookup = !isPlaceholderEmail(user.email) && !isInstitutionalEmail(user.email);
  return profileGaps(user, needsLookup && (await acceptsAnyEmail(user.id)));
}
