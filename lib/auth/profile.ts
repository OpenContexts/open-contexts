// Whether an account may contribute. Everyone needs a full name and a confirmed institutional email address, however
// they sign in: accounts made with ORCID or GitHub may start without them (an ORCID record often shares no email at
// all), and are asked for them on /account before they can submit, comment, vote or upload anything.
// Worked out from the user row, so it needs no column of its own.
import "server-only";
import { isInstitutionalEmail } from "./institutional";
import { isPlaceholderEmail } from "./orcid";
import { isFullName } from "./profile-rules";

/** What is missing: a full name, an institutional address, or the confirmation of that address. */
export type ProfileGap = "name" | "email" | "confirmation";

export function profileGaps(user: { name: string; email: string; emailVerified: boolean }): ProfileGap[] {
  const gaps: ProfileGap[] = [];
  if (!isFullName(user.name)) gaps.push("name");
  if (isPlaceholderEmail(user.email) || !isInstitutionalEmail(user.email)) gaps.push("email");
  else if (!user.emailVerified) gaps.push("confirmation");
  return gaps;
}
