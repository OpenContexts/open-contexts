import { ownAvatar } from "@/lib/avatars";
import { cn } from "@/lib/cn";

/** A person's profile picture (lib/avatars.ts), or their initials in a grey circle. */
export function Avatar({ name, image, className }: { name: string; image?: string | null; className?: string }) {
  const src = ownAvatar(image);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- already a small square, stored at its final size
    return <img src={src} alt="" aria-hidden loading="lazy" className={cn("size-8 flex-none rounded-full object-cover ring-1 ring-zinc-200", className)} />;
  }
  const letters = name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
  return (
    <span aria-hidden className={cn("flex size-8 flex-none items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-600 ring-1 ring-zinc-200", className)}>
      {letters}
    </span>
  );
}
