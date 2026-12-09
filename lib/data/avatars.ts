// Storing and removing profile pictures (lib/avatars.ts).
import "server-only";
import { del } from "@vercel/blob";
import { and, eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { ownAvatar } from "@/lib/avatars";
import { db } from "@/lib/db";
import { comment, user } from "@/lib/db/schema";

/** Deletes a picture's file, if it is one uploaded here. Never throws: a file left over only takes a little space. */
export async function deleteAvatarFile(image: string | null | undefined): Promise<void> {
  const url = ownAvatar(image);
  if (!url) return;
  try {
    await del(url);
  } catch (error) {
    console.error("Deleting a profile picture failed", error);
  }
}

/**
 * After an account's picture changed: the cached pages that show it (its comments, under problems and blog posts)
 * are renewed, then the old file is deleted. Renewing them all is fine, since pictures rarely change, and only if the
 * account has comments on the site.
 */
export async function avatarChanged(userId: string, old: string | null | undefined): Promise<void> {
  const [shown] = await db.select({ id: comment.id }).from(comment).where(and(eq(comment.authorId, userId), eq(comment.status, "approved"))).limit(1);
  if (shown) revalidateTag("community", { expire: 0 });
  await deleteAvatarFile(old);
}

/** The account's `image` as stored, which the session cookie may not have caught up with yet. */
export async function storedImage(userId: string): Promise<string | null> {
  const [row] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));
  return row?.image ?? null;
}

/** Takes a picture off an account without its owner, e.g. a moderator removing an unsuitable one. */
export async function removeAvatarOf(userId: string): Promise<void> {
  const image = await storedImage(userId);
  if (!ownAvatar(image)) return;
  await db.update(user).set({ image: null, updatedAt: new Date() }).where(eq(user.id, userId));
  await avatarChanged(userId, image);
}
