"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui";
import { authClient, signIn } from "@/lib/auth/client";
import { safeNext } from "./shared";

/**
 * Signs in with GitHub, creating the account on first use. Errors come back to /sign-in as ?error=. The way back
 * passes /account/continue, which asks for a full name and email address first if the account lacks them.
 */
export function GitHubButton({ children = "Continue with GitHub" }: { children?: React.ReactNode }) {
  return (
    <ProviderButton provider="github" name="GitHub">
      {children}
    </ProviderButton>
  );
}

/** Signs in with ORCID (lib/auth/orcid.ts), creating the account on first use. */
export function OrcidButton({ children = "Continue with ORCID" }: { children?: React.ReactNode }) {
  return (
    <div>
      <ProviderButton provider="orcid" name="ORCID">
        {children}
      </ProviderButton>
      <OrcidNotice />
    </div>
  );
}

/**
 * Under every ORCID button: ORCID is in the USA and, as a non-profit, outside the EU–US Data Privacy Framework, so
 * continuing sends data there without EU-level protection. The privacy page (section 6) says more.
 */
function OrcidNotice() {
  return (
    <p className="mt-1.5 text-center text-xs text-ink-subtle">
      ORCID is in the USA, where your data lacks EU-level protection.{" "}
      <Link href="/privacy#sign-in" className="underline hover:text-brand">
        Details
      </Link>
    </p>
  );
}

function ProviderButton({ provider, name, children }: { provider: "github" | "orcid"; name: string; children: React.ReactNode }) {
  const next = safeNext(useSearchParams().get("next"));
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="quiet"
      disabled={pending}
      className="w-full"
      onClick={() =>
        startTransition(async () => {
          await signIn.social({ provider, callbackURL: `/account/continue?next=${encodeURIComponent(next)}`, errorCallbackURL: "/sign-in" });
        })
      }
    >
      {pending ? `Redirecting to ${name}…` : children}
    </Button>
  );
}

/** On /account: adds an ORCID or GitHub sign-in to the signed-in account. Errors come back to /account as ?error=. */
export function ConnectButton({ provider }: { provider: "github" | "orcid" }) {
  const name = provider === "orcid" ? "ORCID" : "GitHub";
  const [pending, startTransition] = useTransition();
  const button = (
    <Button
      variant="quiet"
      disabled={pending}
      className="w-full"
      onClick={() =>
        startTransition(async () => {
          await authClient.linkSocial({ provider, callbackURL: "/account", errorCallbackURL: "/account" });
        })
      }
    >
      {pending ? `Redirecting to ${name}…` : `Connect ${name}`}
    </Button>
  );
  return provider === "orcid" ? (
    <div>
      {button}
      <OrcidNotice />
    </div>
  ) : (
    button
  );
}

/** A horizontal rule with a word in the middle. */
export function OrDivider({ children = "or" }: { children?: React.ReactNode }) {
  return (
    <p className="my-5 flex items-center gap-3 text-sm text-ink-subtle before:h-px before:flex-1 before:bg-rule after:h-px after:flex-1 after:bg-rule">
      {children}
    </p>
  );
}
