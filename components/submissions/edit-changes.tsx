"use client";

import { diffWordsWithSpace } from "diff";
import { type RefObject, useEffect, useState } from "react";

type Texts = { title: string; statement: string; body: string };

const FIELDS: { name: keyof Texts; label: string }[] = [
  { name: "title", label: "Title" },
  { name: "statement", label: "Statement" },
  { name: "body", label: "Background, relevance and significance" },
];

/** The title, statement and text as the form now has them. */
function read(form: HTMLFormElement): Texts {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim();
  return { title: text("title"), statement: text("statement"), body: text("body") };
}

/** Word-level diff of two texts: removals struck through in red, additions in green, as the moderators see it. */
function Diff({ before, after }: { before: string; after: string }) {
  return (
    <pre className="font-sans text-[0.85rem]/relaxed wrap-break-word whitespace-pre-wrap text-ink">
      {diffWordsWithSpace(before, after).map((part, i) =>
        part.added ? (
          <ins key={i} className="rounded-sm bg-success/15 text-success no-underline">
            {part.value}
          </ins>
        ) : part.removed ? (
          <del key={i} className="rounded-sm bg-brand/12 text-brand">
            {part.value}
          </del>
        ) : (
          <span key={i}>{part.value}</span>
        ),
      )}
    </pre>
  );
}

/**
 * "Show my changes", for the edit form: what the edit changes in the title, statement and text compared with the
 * current version, as the moderators will see it. Worked out from the form when opened, and again as one types while
 * it is open.
 */
export function EditChanges({ original, form }: { original: Texts; form: RefObject<HTMLFormElement | null> }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<Texts>();

  useEffect(() => {
    const el = form.current;
    if (!open || !el) return;
    const update = () => setCurrent(read(el));
    update();
    el.addEventListener("input", update);
    return () => el.removeEventListener("input", update);
  }, [open, form]);

  const changed = current ? FIELDS.filter((f) => current[f.name] !== original[f.name].trim()) : [];

  return (
    <details className="group mt-7" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-sans text-sm font-bold text-brand select-none hover:underline [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="inline-block transition group-open:rotate-90">
          ›
        </span>
        Show my changes
      </summary>
      {current && (
        <div className="mt-3 space-y-4 border-l-2 border-rule pl-4">
          {changed.length === 0 ? (
            <p className="text-sm text-ink-subtle italic">No changes yet: the text is the same as the current version.</p>
          ) : (
            <>
              <p className="font-sans text-sm text-ink-subtle">
                Compared with the current version: <del className="rounded-sm bg-brand/12 text-brand">removed</del> and{" "}
                <ins className="rounded-sm bg-success/15 text-success no-underline">added</ins>.
              </p>
              {changed.map((f) => (
                <div key={f.name}>
                  <p className="mb-1 font-sans text-xs font-bold text-ink-muted">{f.label}</p>
                  <div className="rounded-sm border border-rule bg-surface px-3 py-2">
                    <Diff before={original[f.name].trim()} after={current[f.name]} />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </details>
  );
}
