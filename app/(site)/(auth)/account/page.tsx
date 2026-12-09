import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Callout, PageTitle } from "@/components/ui";
import { isGitHubConfigured } from "@/lib/auth/github";
import { isOrcidConfigured, isPlaceholderEmail } from "@/lib/auth/orcid";
import type { ProfileGap } from "@/lib/auth/profile";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { account } from "@/lib/db/schema";
import { ConnectButton } from "../github-button";
import { authErrorMessage, safeNext } from "../shared";
import { ProfileForm } from "./profile-form";
import { ProfilePicture } from "./profile-picture";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const param = (value: string | string[] | undefined) => (typeof value === "string" ? value : null);

/**
 * The account's name, email address and sign-in methods. Accounts made with ORCID or GitHub come here first (through
 * /account/continue) to add a full name and a confirmed email address before they can contribute; `next` is
 * where they were going.
 */
export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const params = await searchParams;
  const next = safeNext(param(params.next));
  const user = await requireUser(next === "/" ? "/account" : `/account?next=${encodeURIComponent(next)}`);
  const error = authErrorMessage(param(params.error));
  const methods = await db.select({ providerId: account.providerId, accountId: account.accountId }).from(account).where(eq(account.userId, user.id));
  const has = (provider: string) => methods.some((m) => m.providerId === provider);
  const email = isPlaceholderEmail(user.email) ? "" : user.email;
  // Accounts with ORCID or GitHub may use any address (lib/auth/profile.ts).
  const anyEmail = has("orcid") || has("github");
  const connect = [isOrcidConfigured() && !has("orcid") && ("orcid" as const), isGitHubConfigured() && !has("github") && ("github" as const)].filter((p) => !!p);

  return (
    <>
      <PageTitle>Your account</PageTitle>
      {error && <Callout tone="error">{error}</Callout>}
      {user.complete ? (
        next !== "/" && (
          <Callout tone="success">
            Your account is complete.{" "}
            <Link href={next} className="font-bold text-brand hover:underline">
              Continue
            </Link>
          </Callout>
        )
      ) : (
        <Callout>
          <p className="mb-1 font-bold">One more step before you can contribute</p>
          <p className="mb-1">
            Contributions, comments and votes need a real name and a confirmed {anyEmail ? "email" : "institutional"}{" "}
            address, so that we can reach you. Still missing:
          </p>
          <ul className="list-disc pl-5">
            {user.gaps.map((gap) => (
              <li key={gap}>{gapText(gap, email, anyEmail)}</li>
            ))}
          </ul>
        </Callout>
      )}

      <h2 className="mt-8 mb-3 font-bold">Profile</h2>
      <ProfilePicture name={user.name} image={user.image} />
      <ProfileForm
        name={user.name}
        email={email}
        confirmed={!!email && !user.gaps.includes("email") && !user.gaps.includes("confirmation")}
        unconfirmed={user.gaps.includes("confirmation")}
        anyEmail={anyEmail}
        next={next}
      />

      <h2 className="mt-10 mb-2 font-bold">Sign-in methods</h2>
      <ul className="space-y-1 text-[0.98rem]">
        {methods.map((m) => (
          <li key={`${m.providerId}:${m.accountId}`} className="flex items-baseline gap-2">
            <span aria-hidden className="text-success">
              ✓
            </span>
            {m.providerId === "credential" ? (
              "Email and password"
            ) : m.providerId === "orcid" ? (
              <span>
                ORCID iD{" "}
                <a href={`https://orcid.org/${m.accountId}`} className="text-brand hover:underline" target="_blank" rel="noreferrer">
                  {m.accountId}
                </a>
              </span>
            ) : m.providerId === "github" ? (
              "GitHub"
            ) : (
              m.providerId
            )}
          </li>
        ))}
      </ul>
      {connect.length > 0 && (
        <>
          <p className="mt-4 mb-2 text-[0.95rem] text-ink-muted">
            Connect another sign-in to this account, so that you can use either.
          </p>
          <div className="space-y-2.5">
            {connect.map((provider) => (
              <ConnectButton key={provider} provider={provider} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function gapText(gap: ProfileGap, email: string, anyEmail: boolean): string {
  switch (gap) {
    case "name":
      return "your full name, first and last";
    case "email":
      if (anyEmail) return "an email address where we can reach you";
      return email
        ? `an institutional email address: ${email} is not recognized as the address of a university or research institute`
        : "your institutional email address";
    case "confirmation":
      return `the confirmation of ${email}: open the link we sent there`;
  }
}
