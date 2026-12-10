import { FEATURES } from "./content";
import { Glyph } from "./tiles";

// What the database records (Box II of the companion paper): the six features in rows of three, each with its line
// of explanation, all shown from the start. The static counterpart of FeatureExplorer, which opens one at a time.

export function FeatureGrid() {
  return (
    <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
      {FEATURES.map((f, i) => (
        <li key={i} className="flex gap-3 px-2">
          <Glyph>{f.icon}</Glyph>
          <p className="min-w-0 pt-1.5 text-[0.98rem]/snug">
            <strong className="block text-ink">{f.title}</strong>
            <span className="block pt-0.5 text-[0.93rem] text-ink-muted">{f.text}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}
