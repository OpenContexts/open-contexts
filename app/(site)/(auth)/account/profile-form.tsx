"use client";

import { useActionState, useState } from "react";
import { Callout, Field, Input, SubmitButton } from "@/components/ui";
import { INSTITUTIONAL_EMAIL_MESSAGE } from "@/lib/auth/institutional-messages";
import { FULL_NAME_MESSAGE, isFullName } from "@/lib/auth/profile-rules";
import { checkInstitutionalEmail } from "../actions";
import { type ProfileState, requestMerge, resendConfirmation, saveProfile } from "./actions";

const idle: ProfileState = { status: "idle" };

/**
 * Full name and email address: institutional, or any for accounts with ORCID or GitHub. A new address takes effect once the link sent to it is opened; an address that
 * belongs to another account leads to the offer to combine the two.
 */
export function ProfileForm({
  name,
  email,
  confirmed,
  unconfirmed,
  anyEmail,
  next,
}: {
  name: string;
  /** The current address, or "" for none (an ORCID placeholder). */
  email: string;
  /** `email` is usable and confirmed. */
  confirmed: boolean;
  /** `email` is usable but waits for its confirmation. */
  unconfirmed: boolean;
  /** The account has ORCID or GitHub, so any address will do, not only an institutional one. */
  anyEmail: boolean;
  next: string;
}) {
  const [state, save] = useActionState(saveProfile, idle);
  const [nameHint, setNameHint] = useState(false);
  const [emailHint, setEmailHint] = useState<"ok" | "bad" | null>(null);

  async function checkEmail(value: string) {
    if (anyEmail || !value.includes("@") || value.trim().toLowerCase() === email.toLowerCase()) return setEmailHint(null);
    setEmailHint((await checkInstitutionalEmail(value)) ? "ok" : "bad");
  }

  return (
    <>
      {state.message && <Callout tone="error">{state.message}</Callout>}
      {state.status === "saved" && <Callout tone="success">Saved.</Callout>}
      {state.status === "sent" && <SentNotice email={state.email} />}
      {state.status === "merge" && state.email && <MergeOffer email={state.email} />}
      <form action={save}>
        <input type="hidden" name="next" value={next} />
        <Field
          label="Full name"
          htmlFor="name"
          hint="First and last name, shown with your comments and contributions."
          error={state.errors?.name ?? (nameHint ? FULL_NAME_MESSAGE : undefined)}
        >
          <Input
            id="name"
            name="name"
            required
            autoComplete="name"
            defaultValue={state.values?.name ?? name}
            onBlur={(e) => setNameHint(!!e.target.value.trim() && !isFullName(e.target.value))}
            onChange={() => nameHint && setNameHint(false)}
          />
        </Field>
        <Field
          label={anyEmail ? "Email" : "Institutional email"}
          htmlFor="email"
          hint={
            emailHint === "ok" ? (
              <span className="text-success">✓ Recognized as an institutional address. We will send a link to confirm it.</span>
            ) : confirmed ? (
              <span className="text-success">✓ Confirmed.</span>
            ) : anyEmail ? (
              "Where we can reach you, preferably at your university or research institute. We will send a link to confirm it."
            ) : (
              "The address of your university or research institute. We will send a link to confirm it."
            )
          }
          error={state.errors?.email ?? (emailHint === "bad" ? INSTITUTIONAL_EMAIL_MESSAGE : undefined)}
        >
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="name@uni-example.edu"
            defaultValue={state.values?.email ?? email}
            aria-invalid={emailHint === "bad" || undefined}
            onBlur={(e) => checkEmail(e.target.value)}
            onChange={() => emailHint && setEmailHint(null)}
          />
        </Field>
        <SubmitButton pendingLabel="Saving…" disabled={emailHint === "bad"} className="mt-5 w-full">
          Save
        </SubmitButton>
      </form>
      {unconfirmed && state.status !== "sent" && <ResendConfirmation email={email} next={next} />}
    </>
  );
}

function SentNotice({ email }: { email?: string }) {
  return (
    <Callout tone="success">
      <p className="mb-1 font-bold">Check your inbox</p>
      <p>
        We have sent a link to <strong>{email}</strong>. Open it to confirm the address; until then your account keeps
        its current one. The link is valid for one hour.
      </p>
    </Callout>
  );
}

function ResendConfirmation({ email, next }: { email: string; next: string }) {
  const [state, resend] = useActionState(resendConfirmation, idle);
  if (state.status === "sent") return <SentNotice email={state.email} />;
  return (
    <form action={resend} className="mt-4 text-[0.95rem]">
      <input type="hidden" name="next" value={next} />
      {state.message && <Callout tone="error">{state.message}</Callout>}
      <p className="mb-2 text-ink-muted">
        {email} is not confirmed yet. Open the link we sent there, or ask for a new one.
      </p>
      <SubmitButton variant="quiet" pendingLabel="Sending…" className="w-full">
        Send the link again
      </SubmitButton>
    </form>
  );
}

function MergeOffer({ email }: { email: string }) {
  const [state, request] = useActionState(requestMerge, idle);
  if (state.status === "sent") {
    return (
      <Callout tone="success">
        <p className="mb-1 font-bold">Check your inbox</p>
        <p>
          We have sent a link to <strong>{state.email}</strong>. Open it <strong>in this browser</strong> to combine
          the two accounts. The link is valid for one hour.
        </p>
      </Callout>
    );
  }
  return (
    <Callout>
      <p className="mb-1 font-bold">There is already an account with {email}</p>
      <p className="mb-3">
        If it is yours, you can add this sign-in to it: we send a link to {email}, and once you open it, you can sign in
        to that account either way. This account, which has nothing on the site yet, is then removed.
      </p>
      {state.message && <p className="mb-3 text-brand">{state.message}</p>}
      <form action={request}>
        <input type="hidden" name="email" value={email} />
        <SubmitButton variant="quiet" pendingLabel="Sending…" className="w-full">
          Send the link to combine the accounts
        </SubmitButton>
      </form>
    </Callout>
  );
}
