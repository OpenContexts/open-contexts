"use server";

import { eq } from "drizzle-orm";
import { isAPIError } from "better-auth/api";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import MergeAccounts from "@/emails/merge-accounts";
import { auth } from "@/lib/auth";
import { INSTITUTIONAL_EMAIL_MESSAGE } from "@/lib/auth/institutional-messages";
import { checkMerge, createMergeToken, mergeAccounts, readMergeToken } from "@/lib/auth/merge";
import { isPlaceholderEmail } from "@/lib/auth/orcid";
import { isUsableEmail } from "@/lib/auth/profile";
import { FULL_NAME_MESSAGE, isFullName, normalizeName } from "@/lib/auth/profile-rules";
import { getCurrentUser } from "@/lib/auth/session";
import { authorChanged } from "@/lib/data/avatars";
import { db } from "@/lib/db";
import { user as userTable } from "@/lib/db/schema";
import { sendEmail } from "@/lib/email/send";
import { authErrorMessage, safeNext } from "../shared";

export type ProfileState = {
  /** saved: the name; sent: a confirmation link to `email`; merge: `email` belongs to another account, which may be combined. */
  status: "idle" | "error" | "saved" | "sent" | "merge";
  message?: string;
  errors?: { name?: string; email?: string };
  values?: { name: string; email: string };
  email?: string;
};

const SIGNED_OUT: ProfileState = { status: "error", message: "Your session has ended. Please sign in again." };

/** Where a confirmation link leads once opened: on to `next` if the account is complete, else back to /account. */
const continueURL = (next: string) => `/account/continue?next=${encodeURIComponent(next)}`;

function failure(error: unknown, values?: ProfileState["values"]): ProfileState {
  const message = isAPIError(error) ? authErrorMessage({ code: error.body?.code, message: error.message }) : null;
  return { status: "error", message: message ?? "Something went wrong. Please try again.", values };
}

/**
 * Saves the full name, and asks to change the email address: a link goes to the new address, which replaces the old
 * one once it is opened. If the address belongs to another account, offers to combine the two (requestMerge).
 */
export async function saveProfile(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const name = normalizeName(String(formData.get("name") ?? ""));
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const next = safeNext(String(formData.get("next") ?? ""));
  const values = { name, email };

  const errors: ProfileState["errors"] = {};
  if (!isFullName(name)) errors.name = FULL_NAME_MESSAGE;
  if (!z.email().safeParse(email).success || isPlaceholderEmail(email)) errors.email = "Please enter your email address.";
  else if (!(await isUsableEmail(user.id, email))) errors.email = INSTITUTIONAL_EMAIL_MESSAGE;
  if (errors.name || errors.email) return { status: "error", errors, values };

  const requestHeaders = await headers();
  try {
    if (name !== user.name) {
      await auth.api.updateUser({ body: { name }, headers: requestHeaders });
      // Comments show the name, and posts and contributions show the picture only where the name is credited.
      await authorChanged(user.id);
    }
    if (email !== user.email.toLowerCase()) {
      const owner = await db.query.user.findFirst({ where: eq(userTable.email, email), columns: { id: true } });
      if (owner) {
        const check = await checkMerge(user.id, { email });
        refresh();
        if ("refusal" in check) return { status: "error", errors: { email: check.refusal }, values };
        return { status: "merge", email, values };
      }
      await auth.api.changeEmail({ body: { newEmail: email, callbackURL: continueURL(next) }, headers: requestHeaders });
      refresh();
      return { status: "sent", email, values };
    }
  } catch (error) {
    return failure(error, values);
  }
  refresh();
  return { status: "saved", values };
}

/** Sends the confirmation link for the account's current address again. */
export async function resendConfirmation(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  if (!user.gaps.includes("confirmation")) return { status: "error", message: "There is nothing to confirm." };
  const next = safeNext(String(formData.get("next") ?? ""));
  try {
    await auth.api.sendVerificationEmail({ body: { email: user.email, callbackURL: continueURL(next) }, headers: await headers() });
  } catch (error) {
    return failure(error);
  }
  return { status: "sent", email: user.email };
}

/** Sends the link that combines this account with the existing account at `email` (lib/auth/merge.ts). */
export async function requestMerge(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return SIGNED_OUT;
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const check = await checkMerge(user.id, { email });
  if ("refusal" in check) return { status: "error", message: check.refusal };
  const token = await createMergeToken(check.request.from.id, check.request.to.id);
  if (!token) return { status: "merge", email, message: "We have just sent a link. Please check your inbox, or wait a minute and try again." };

  // The site's own address, as in Better Auth's links; the request's origin (checked by Next.js) otherwise.
  const origin = process.env.BETTER_AUTH_URL ?? (await headers()).get("origin") ?? "";
  const url = `${origin.replace(/\/$/, "")}/account/merge?token=${token}`;
  await sendEmail({
    to: check.request.to.email,
    subject: "Combine your OpenContexts accounts",
    template: <MergeAccounts name={check.request.to.name} signIn={check.request.from.providers.join(" and ")} url={url} />,
  });
  return { status: "sent", email };
}

/**
 * Combines the accounts of a merge link: only in the browser signed in to the account that asked for it. Signs out,
 * since that account is removed; signing in again with ORCID (or GitHub) then opens the combined account.
 */
export async function confirmMerge(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  const user = await getCurrentUser();
  const ids = token ? await readMergeToken(token) : undefined;
  if (!user || !ids || user.id !== ids.from) redirect(`/account/merge?token=${encodeURIComponent(token)}`);
  const check = await checkMerge(ids.from, { id: ids.to });
  if ("refusal" in check) redirect(`/account/merge?token=${encodeURIComponent(token)}`);

  await auth.api.signOut({ headers: await headers() });
  await mergeAccounts(token, ids.from, ids.to);
  redirect("/sign-in?merged=1");
}
