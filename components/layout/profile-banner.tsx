"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Container } from "@/components/ui";
import { completeProfileHref } from "@/lib/auth/profile-rules";

/** See ProfileNotice. Not on /account itself, which says the same at the top. */
export function ProfileBanner() {
  const pathname = usePathname();
  if (pathname === "/account" || pathname.startsWith("/account/")) return null;
  return (
    <div className="border-b border-gold bg-gold-tint">
      <Container className="py-2 text-[0.95rem]">
        Your account is not complete yet: add your full name and a confirmed institutional email address to contribute.{" "}
        <Link href={completeProfileHref(pathname)} className="font-bold whitespace-nowrap text-brand hover:underline">
          Complete your account
        </Link>
      </Container>
    </div>
  );
}
