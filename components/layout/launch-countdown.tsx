"use client";

import { useSyncExternalStore } from "react";
import { formatDate } from "@/lib/format";
import { SITE } from "@/lib/site";

/**
 * The end of the curation period: the start of SITE.launch, at midnight in Germany (CET). Visual only: nothing on the
 * site checks it. Once it has passed, the countdown disappears by itself; then this file and its use on the home
 * page can go.
 */
const LAUNCH_AT = Date.parse(`${SITE.launch}T02:00:00+01:00`);
/** "Wednesday, 9 Dec 2026". */
const LAUNCH_DAY = `${new Date(`${SITE.launch}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}, ${formatDate(SITE.launch)}`;

/** The current second, ticking once a second; null while rendering on the server, so the markup matches. */
function subscribe(onTick: () => void) {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
}
const nowInSeconds = () => Math.floor(Date.now() / 1000);
const onServer = () => null;

export function LaunchCountdown() {
  const now = useSyncExternalStore(subscribe, nowInSeconds, onServer);
  const left = now === null ? null : Math.max(0, Math.floor(LAUNCH_AT / 1000) - now);
  if (left === 0) return null;

  const units = [
    { label: "days", value: left === null ? null : Math.floor(left / 86400) },
    { label: "hours", value: left === null ? null : Math.floor(left / 3600) % 24 },
    { label: "minutes", value: left === null ? null : Math.floor(left / 60) % 60 },
    { label: "seconds", value: left === null ? null : left % 60 },
  ];

  return (
    <div className="mx-auto mt-7 max-w-140 border-y border-rule-strong py-4">
      <p className="mb-1 text-[0.8rem] font-bold tracking-[0.12em] text-gold-dark uppercase">Curation period</p>
      <p className="mb-3 text-[0.98rem] text-ink-muted">
        We are currently curating the problem set. Until the accompanying paper appears on arXiv, contributions should be limited to improving existing problems and their background pages. Contributions open on {LAUNCH_DAY} (02:00 CET).
      </p>
      <p className="flex justify-center gap-6 max-sm:gap-4" aria-hidden={left === null || undefined}>
        {units.map((u) => (
          <span key={u.label} className="inline-flex min-w-14 flex-col items-center">
            <strong className="text-[1.7rem] leading-none tabular-nums">
              {u.value === null ? "–" : String(u.value).padStart(2, "0")}
            </strong>
            <span className="mt-1 text-[0.85rem] tracking-wide text-ink-muted [font-variant:small-caps]">{u.label}</span>
          </span>
        ))}
      </p>
    </div>
  );
}
