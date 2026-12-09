// Profile pictures: chosen on /account, cropped to a small square in the browser (compressAvatar), stored in Vercel
// Blob and kept as the account's `image`. Shared by the browser and the server.

/** The side of the stored square, in pixels: sharp at the largest size the site shows it (/account), on any screen. */
export const AVATAR_SIDE = 256;
/** What the browser compresses a picture to, in bytes; at this size that is good quality. */
export const AVATAR_TARGET_BYTES = 40_000;
/** The most the server accepts, in bytes. */
export const AVATAR_MAX_BYTES = 80_000;

/**
 * The address of a picture uploaded on this site: the store's host, then avatars/<id>.<ext>. Accounts made with
 * GitHub arrive with the address of their GitHub picture in `image`; it is not shown, since nobody chose it here.
 */
const AVATAR_URL = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/avatars\/[0-9a-f-]{36}\.(webp|jpg)$/;

/** The account's picture if it is one uploaded here, else undefined (and the initials show). */
export function ownAvatar(image: string | null | undefined): string | undefined {
  return image && AVATAR_URL.test(image) ? image : undefined;
}
