// What a complete profile needs, in the parts that are safe to import into client components. The check that needs
// the list of institutional domains and the sign-in methods is in profile.ts (server only).

export const FULL_NAME_ERROR = "full_name_required";
export const FULL_NAME_MESSAGE = "Please enter your full name, first and last, as it should appear with your contributions.";

export const PROFILE_INCOMPLETE_MESSAGE =
  "Please complete your account first: your full name and a confirmed email address. You can add them on your account page.";

/** "  Ada   Lovelace " → "Ada Lovelace". */
export const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ");

/**
 * At least two words with letters in them: "Ada Lovelace", not "Ada", and not an ORCID iD, which ORCID sign-in uses
 * when the record has no name. A rough check, as there is nowhere to store first and last names apart.
 */
export function isFullName(name: string): boolean {
  return normalizeName(name)
    .split(" ")
    .filter((word) => /\p{L}/u.test(word) && !/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/i.test(word)).length >= 2;
}

/** Where an account without a full name or confirmed email address completes it, then goes on to `next`. */
export const completeProfileHref = (next: string) => (next === "/" ? "/account" : `/account?next=${encodeURIComponent(next)}`);

/** Signed out, signed in but not yet allowed to contribute (see CurrentUser.complete), or ready. */
export type SignInState = "signed-out" | "incomplete" | "ready";
