"use server";

// The account's profile picture, set and removed on /account. The browser has already cropped and compressed it
// (compressAvatar); this checks what arrived, since anyone can call the action directly, and stores it in Vercel Blob.
// The change goes through Better Auth, so that the session cookie, which keeps the account's details, has it at once.
import { put } from "@vercel/blob";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { AVATAR_MAX_BYTES } from "@/lib/avatars";
import { avatarChanged, deleteAvatarFile, storedImage } from "@/lib/data/avatars";
import { isBlobConfigured } from "@/lib/data/uploads";
import { IMAGE_TYPES, sniffImage } from "@/lib/images";

export type AvatarResult = { error?: string };

export async function uploadAvatar(formData: FormData): Promise<AvatarResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session has ended. Please sign in again." };
  if (!isBlobConfigured()) return { error: "Picture uploads are not set up on this site yet." };

  const file = formData.get("picture");
  if (!(file instanceof File) || !file.size) return { error: "No picture arrived. Please try again." };
  if (file.size > AVATAR_MAX_BYTES) return { error: "This picture is too large. Please choose another one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) return { error: "This file is not a picture the site can store." };

  let stored: string | undefined;
  try {
    const old = await storedImage(user.id);
    // A new name for every picture, so it can be cached for good; the old one is deleted.
    const blob = await put(`avatars/${crypto.randomUUID()}.${IMAGE_TYPES[type]}`, Buffer.from(bytes), {
      access: "public",
      contentType: type,
      addRandomSuffix: false,
      cacheControlMaxAge: 365 * 24 * 60 * 60,
    });
    stored = blob.url;
    await auth.api.updateUser({ body: { image: blob.url }, headers: await headers() });
    stored = undefined;
    await avatarChanged(user.id, old);
  } catch (error) {
    console.error("Uploading a profile picture failed", error);
    // Stored, but not saved to the account: nothing would ever use or delete the file.
    await deleteAvatarFile(stored);
    return { error: "The picture could not be saved. Please try again in a moment." };
  }
  refresh();
  return {};
}

export async function removeAvatar(): Promise<AvatarResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session has ended. Please sign in again." };
  try {
    const old = await storedImage(user.id);
    await auth.api.updateUser({ body: { image: null }, headers: await headers() });
    await avatarChanged(user.id, old);
  } catch (error) {
    console.error("Removing a profile picture failed", error);
    return { error: "The picture could not be removed. Please try again in a moment." };
  }
  refresh();
  return {};
}
