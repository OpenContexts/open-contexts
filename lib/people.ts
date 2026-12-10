// People as the site names them: by the names credited publicly, which are typed in and need not be account names.
import { ownAvatar } from "@/lib/avatars";

/** "Jane Doe (ETH Zürich)" → "Jane Doe": the affiliation is not part of who someone is. */
export const bareName = (name: string) => name.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();

/** Names that differ only in case, accents, spacing or dots are one person: "J. Doé" and "j doe". */
export const personKey = (name: string) =>
  bareName(name)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** A profile picture shown next to a credit, and the credited name it belongs to (as credited, affiliation and all). */
export type CreditedPicture = { name: string; src: string };

/**
 * The submitting account's picture, for a blog post or contribution that credits it by name: only when the account's
 * name is one of the names credited (personKey), as for most posts and results, which their submitter wrote. Other
 * names get none: a name alone does not tell which account, if any, is that person's.
 */
export function creditedPicture(names: string[], submitter: { name: string; image: string | null } | null | undefined): CreditedPicture | undefined {
  const src = ownAvatar(submitter?.image);
  if (!submitter || !src) return undefined;
  const key = personKey(submitter.name);
  const name = key ? names.find((n) => personKey(n) === key) : undefined;
  return name ? { name, src } : undefined;
}
