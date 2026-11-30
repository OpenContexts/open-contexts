import type { Metadata } from "next";
import Link from "next/link";
import { Callout, PageTitle, SubmitButton } from "@/components/ui";
import { checkMerge, readMergeToken } from "@/lib/auth/merge";
import { getCurrentUser } from "@/lib/auth/session";
import { confirmMerge } from "../actions";

export const metadata: Metadata = { title: "Combine accounts", robots: { index: false } };

/**
 * The link from the merge email (lib/auth/merge.ts). Opening it changes nothing by itself, since mail scanners open
 * links too: the button does, and only in the browser signed in to the account that asked.
 */
export default async function MergePage({ searchParams }: PageProps<"/account/merge">) {
  const { token } = await searchParams;
  const ids = typeof token === "string" && token ? await readMergeToken(token) : undefined;
  const user = await getCurrentUser();

  if (!ids) {
    return (
      <Shell>
        <Callout tone="error">
          This link is invalid or has expired. Sign in with ORCID (or GitHub), enter the address on your{" "}
          <Link href="/account" className="text-brand hover:underline">
            account page
          </Link>{" "}
          and ask for a new one.
        </Callout>
      </Shell>
    );
  }
  if (!user || user.id !== ids.from) {
    const here = `/account/merge?token=${encodeURIComponent(token as string)}`;
    return (
      <Shell>
        <Callout>
          <p className="mb-2">
            Please open this link in the browser where you asked for it, signed in with the ORCID iD (or GitHub account)
            you want to add.
          </p>
          {user ? (
            <p>You are signed in to another account here. Sign out, sign in with ORCID (or GitHub), and open the link again.</p>
          ) : (
            <Link href={`/sign-in?next=${encodeURIComponent(here)}`} className="font-bold text-brand hover:underline">
              Sign in
            </Link>
          )}
        </Callout>
      </Shell>
    );
  }

  const check = await checkMerge(ids.from, { id: ids.to });
  if ("refusal" in check) {
    return (
      <Shell>
        <Callout tone="error">{check.refusal}</Callout>
      </Shell>
    );
  }
  const { from, to } = check.request;
  return (
    <Shell>
      <p className="mb-4">
        Add your sign-in with <strong>{from.providers.join(" and ")}</strong> to the account of <strong>{to.name}</strong>{" "}
        ({to.email})? Afterwards you can sign in to that account either way. The account you are signed in to now has
        nothing on the site yet and is removed; you will be signed out, and can then sign in again.
      </p>
      <form action={confirmMerge}>
        <input type="hidden" name="token" value={token as string} />
        <SubmitButton pendingLabel="Combining…" className="w-full">
          Combine accounts
        </SubmitButton>
      </form>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageTitle>Combine accounts</PageTitle>
      {children}
    </>
  );
}
