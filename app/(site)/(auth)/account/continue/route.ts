// Where ORCID and GitHub sign-ins, and the links that confirm an email address, lead back to: on to `next` for an
// account that may contribute, otherwise to /account to add a full name and a confirmed institutional email first.
import { type NextRequest, NextResponse } from "next/server";
import { completeProfileHref } from "@/lib/auth/profile-rules";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNext } from "../../shared";

export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const user = await getCurrentUser();
  const target = user && !user.complete ? completeProfileHref(next) : next;
  return NextResponse.redirect(new URL(target, request.url));
}
