"use client";

import { createContext, type ReactNode, use } from "react";
import type { SignInState } from "@/lib/auth/profile-rules";

const SignedInContext = createContext<Promise<SignInState> | null>(null);

/**
 * Around a page whose discussions are cached for everyone: whether this visitor is signed in, and whether their
 * profile is complete enough to comment, read on the server with the rest of the request (see signInState), for
 * the reply and comment buttons inside to open the right thing at once. A promise, so the page does not wait for it.
 */
export function SignedInProvider({ state, children }: { state: Promise<SignInState>; children: ReactNode }) {
  return <SignedInContext value={state}>{children}</SignedInContext>;
}

/** The visitor's SignInState as the promise itself, to wait for without suspending; null outside a SignedInProvider. */
export function useSignInStatePromise(): Promise<SignInState> | null {
  return use(SignedInContext);
}

/** The visitor's SignInState; suspends until the page's session lookup is done, which it usually is. */
export function useSignInState(): SignInState {
  const state = use(SignedInContext);
  if (!state) throw new Error("useSignInState must be used within a SignedInProvider");
  return use(state);
}
