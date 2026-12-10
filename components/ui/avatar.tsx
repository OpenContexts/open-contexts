"use client";

import { useEffect, useRef, useState } from "react";
import { ownAvatar } from "@/lib/avatars";
import { cn } from "@/lib/cn";

/** Up to two initials of a name, for an account without a picture. */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

/**
 * A person's profile picture in a circle, or their initials if they have none (lib/avatars.ts). Size and text size
 * come from `className`. Decorative: the name always stands next to it. A picture that no longer loads (removed
 * meanwhile, while a cached page still names it) gives way to the initials too. `initials={false}`: nothing instead
 * of the initials, for the bylines of posts and contributions, which show a picture only where there is one.
 */
export function Avatar({ name, image, initials = true, className }: { name: string; image?: string | null; initials?: boolean; className?: string }) {
  const src = ownAvatar(image);
  const [failed, setFailed] = useState<string>();
  // A picture that failed before the page was interactive fires no onError any more: it is checked once mounted.
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = img.current;
    if (src && el?.complete && !el.naturalWidth) setFailed(src);
  }, [src]);
  const ring = "flex-none rounded-full ring-1 ring-rule-strong";
  if (src && failed !== src) {
    // eslint-disable-next-line @next/next/no-img-element -- already a small square, stored at its final size
    return <img ref={img} src={src} alt="" aria-hidden loading="lazy" decoding="async" onError={() => setFailed(src)} className={cn(ring, "bg-surface object-cover", className)} />;
  }
  if (!initials) return null;
  return (
    <span aria-hidden className={cn(ring, "flex items-center justify-center bg-surface font-sans font-bold text-ink-muted", className)}>
      {initialsOf(name)}
    </span>
  );
}
