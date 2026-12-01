"use client";

import { useSyncExternalStore } from "react";

/**
 * The end of the curation period: Friday, 4 December 2026, at midnight in Germany (CET), i.e. the start of Saturday.
 * Visual only: nothing on the site checks it. Once it has passed, the countdown disappears by itself; then delete
 * this file and its use on the home page.
 */
const LAUNCH_AT = Date.parse("2026-12-05T00:00:00+01:00");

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
        Until the accompanying paper is on arXiv, we are curating the problems ourselves. Contributions and changes
        open on Friday at midnight (CET).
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
