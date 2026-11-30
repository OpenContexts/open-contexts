import { getCurrentUser } from "@/lib/auth/session";
import { ProfileBanner } from "./profile-banner";

/**
 * Under the header, for a signed-in account that cannot contribute yet: it lacks a full name or a confirmed
 * institutional email (lib/auth/profile.ts), as accounts made with ORCID or GitHub may at first.
 */
export async function ProfileNotice() {
  const user = await getCurrentUser();
  if (!user || user.complete) return null;
  return <ProfileBanner />;
}
