// Combining an account made with ORCID (or GitHub) with an older one that has the same email address, e.g. made with
// email and password. Better Auth does this by itself when ORCID shares that address at sign-in. When it does not, the
// person signs in with ORCID, enters the address on /account, and gets a link at it: opening the link in the same
// browser moves the ORCID sign-in to the older account and removes the new, empty one.
//
// Why this is safe: the link proves control of the mailbox (which could reset the older account's password anyway),
// and it only works in the browser that is signed in to the ORCID account that asked for it, so someone else cannot
// get their ORCID attached to your account by sending you a link. Only accounts without any content are merged:
// accounts cannot contribute before their profile is complete, so new ones are always empty; older ones with
// content are left to the moderators.
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, count, eq, gt } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { ownAvatar } from "@/lib/avatars";
import { deleteAvatarFile, storedImage } from "@/lib/data/avatars";
import { db } from "@/lib/db";
import { signInMethodsTag } from "./profile";
import {
  account,
  activityLog,
  blogPost,
  comment,
  contribution,
  contributionVote,
  problem,
  problemProposal,
  problemRevision,
  upload,
  user,
  verification,
} from "@/lib/db/schema";

/** Rows in Better Auth's verification table, kept apart from its own by this prefix. */
const PREFIX = "account-merge:";
const VALID_FOR_MS = 60 * 60 * 1000;

const hash = (token: string) => createHash("sha256").update(token).digest("base64url");

export type MergeRequest = {
  /** The account that asked: signed in with ORCID or GitHub only, about to be removed. */
  from: { id: string; name: string; providers: string[] };
  /** The older account the sign-ins move to. */
  to: { id: string; name: string; email: string };
};

/** "credential", "orcid", "github" for each sign-in method of the account. */
async function providersOf(userId: string): Promise<{ providerId: string; accountId: string }[]> {
  return db.select({ providerId: account.providerId, accountId: account.accountId }).from(account).where(eq(account.userId, userId));
}

/** Whether the account has anything on the site that would be lost or orphaned by removing it. */
async function hasContent(userId: string): Promise<boolean> {
  const counts = await db.batch([
    db.select({ n: count() }).from(comment).where(eq(comment.authorId, userId)),
    db.select({ n: count() }).from(contribution).where(eq(contribution.authorId, userId)),
    db.select({ n: count() }).from(problemRevision).where(eq(problemRevision.authorId, userId)),
    db.select({ n: count() }).from(problemProposal).where(eq(problemProposal.authorId, userId)),
    db.select({ n: count() }).from(blogPost).where(eq(blogPost.authorId, userId)),
    db.select({ n: count() }).from(contributionVote).where(eq(contributionVote.userId, userId)),
    db.select({ n: count() }).from(upload).where(eq(upload.uploaderId, userId)),
    db.select({ n: count() }).from(activityLog).where(eq(activityLog.moderatorId, userId)),
    db.select({ n: count() }).from(problem).where(eq(problem.createdById, userId)),
  ]);
  return counts.some(([row]) => row.n > 0);
}

/**
 * Whether the account `fromId` may be merged into the other one (found by email address when asking, by id when the
 * link is opened): the request, or why not. The messages are shown to the person asking, who is signed in to `fromId`.
 */
export async function checkMerge(fromId: string, other: { email: string } | { id: string }): Promise<{ refusal: string } | { request: MergeRequest }> {
  const [from, to] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, fromId), columns: { id: true, name: true, role: true } }),
    db.query.user.findFirst({
      where: "email" in other ? eq(user.email, other.email.toLowerCase()) : eq(user.id, other.id),
      columns: { id: true, name: true, email: true, banned: true },
    }),
  ]);
  if (!from || !to || from.id === to.id) return { refusal: "These accounts cannot be combined." };
  const [fromProviders, toProviders] = await Promise.all([providersOf(from.id), providersOf(to.id)]);
  const contact = "If both accounts are yours, please contact the moderators.";
  // An account with a password is not an empty side account; removing it would lock someone out.
  if (fromProviders.some((p) => p.providerId === "credential")) return { refusal: `This email address is already used by another account. ${contact}` };
  if ((from.role ?? "user") !== "user" || to.banned) return { refusal: `These accounts cannot be combined here. ${contact}` };
  if (fromProviders.some((p) => toProviders.some((q) => q.providerId === p.providerId))) {
    return { refusal: `The account with this address already has a sign-in of the same kind (e.g. another ORCID iD). ${contact}` };
  }
  if (await hasContent(from.id)) return { refusal: `This account already has contributions, comments or votes, so it cannot be combined automatically. ${contact}` };
  return {
    request: {
      from: { id: from.id, name: from.name, providers: fromProviders.map((p) => (p.providerId === "orcid" ? `ORCID iD ${p.accountId}` : p.providerId === "github" ? "GitHub" : p.providerId)) },
      to: { id: to.id, name: to.name, email: to.email },
    },
  };
}

/**
 * Stores a request to merge `fromId` into `toId` and returns the token for the link; an earlier request for the same
 * two accounts lapses. Undefined if one was made less than a minute ago, so the mailbox is not flooded.
 */
export async function createMergeToken(fromId: string, toId: string): Promise<string | undefined> {
  const value = JSON.stringify({ from: fromId, to: toId });
  const recent = await db.query.verification.findFirst({
    where: and(eq(verification.value, value), gt(verification.createdAt, new Date(Date.now() - 60_000))),
    columns: { id: true },
  });
  if (recent) return undefined;
  const token = randomBytes(32).toString("base64url");
  await db.batch([
    db.delete(verification).where(eq(verification.value, value)),
    db.insert(verification).values({
      id: randomBytes(16).toString("hex"),
      identifier: PREFIX + hash(token),
      value,
      expiresAt: new Date(Date.now() + VALID_FOR_MS),
    }),
  ]);
  return token;
}

/** The account ids a link's token stands for, while it is valid. */
export async function readMergeToken(token: string): Promise<{ from: string; to: string } | undefined> {
  const row = await db.query.verification.findFirst({
    where: and(eq(verification.identifier, PREFIX + hash(token)), gt(verification.expiresAt, new Date())),
  });
  if (!row) return undefined;
  try {
    const value = JSON.parse(row.value) as { from?: unknown; to?: unknown };
    return typeof value.from === "string" && typeof value.to === "string" ? { from: value.from, to: value.to } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Moves every sign-in of `fromId` to `toId` and removes `fromId` (with its sessions) and the link, in one transaction.
 * The caller has run checkMerge again just before.
 */
export async function mergeAccounts(token: string, fromId: string, toId: string): Promise<void> {
  // The profile picture: the one of the account kept, or else the one of the account removed (lib/avatars.ts).
  const [from, to] = await Promise.all([storedImage(fromId), storedImage(toId)]);
  const adopt = !ownAvatar(to) && ownAvatar(from);
  await db.batch([
    db.update(account).set({ userId: toId, updatedAt: new Date() }).where(eq(account.userId, fromId)),
    ...(adopt ? [db.update(user).set({ image: adopt, updatedAt: new Date() }).where(eq(user.id, toId))] : []),
    db.delete(user).where(eq(user.id, fromId)),
    db.delete(verification).where(eq(verification.identifier, PREFIX + hash(token))),
  ]);
  revalidateTag(signInMethodsTag(toId), { expire: 0 });
  if (!adopt) await deleteAvatarFile(from);
}
