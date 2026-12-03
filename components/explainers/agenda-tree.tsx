import Link from "next/link";
import { AGENDA } from "@/lib/agenda";
import { cn } from "@/lib/cn";

// The research agenda as an apple tree, after the companion paper's figure: a drawing (public/figures/agenda-tree.webp,
// and a version with lighter wood for dark mode) with three golden branches, one per long-term goal, each marked with
// its goal's numeral. The red apples, the near-term problems, are a picture of the idea, not the actual problems.
// Coordinates are those of the original drawing (1310 × 1200), of which the images are the part from (130, 15) on.

type Point = [number, number];

const IMAGE = { x: 130, y: 15, width: 1090, height: 1135 };

/**
 * Each goal's golden branch, as lines along it (wide enough to click), where its numeral sits, and the classes that
 * light the branch and its entry in the list up while either is hovered or focused (Tailwind needs them written out).
 */
const GOALS: { key: string; branch: Point[][]; badge: Point; lit: string; listed: string }[] = [
  {
    key: "g0",
    branch: [
      [[630, 640], [590, 615], [540, 585], [470, 566], [400, 558], [360, 545], [320, 505], [290, 470], [215, 448]],
      [[410, 565], [340, 590], [280, 632]],
    ],
    badge: [330, 515],
    lit: "group-has-[[data-goal=g0]:hover]/agenda:opacity-100 group-has-[[data-goal=g0]:focus-visible]/agenda:opacity-100",
    listed: "group-has-[[data-goal=g0]:hover]/agenda:bg-gold-tint group-has-[[data-goal=g0]:focus-visible]/agenda:bg-gold-tint",
  },
  {
    key: "g1",
    branch: [
      [[690, 700], [652, 640], [640, 590], [662, 530], [694, 462], [700, 412], [662, 362], [612, 302], [597, 240], [590, 170], [560, 136], [545, 128]],
      [[708, 412], [760, 374], [800, 326], [840, 302]],
    ],
    badge: [598, 240],
    lit: "group-has-[[data-goal=g1]:hover]/agenda:opacity-100 group-has-[[data-goal=g1]:focus-visible]/agenda:opacity-100",
    listed: "group-has-[[data-goal=g1]:hover]/agenda:bg-gold-tint group-has-[[data-goal=g1]:focus-visible]/agenda:bg-gold-tint",
  },
  {
    key: "g2",
    branch: [
      [[712, 712], [770, 662], [840, 616], [930, 598], [990, 560], [1050, 500], [1090, 452], [1122, 432]],
      [[930, 598], [1000, 620], [1062, 662]],
    ],
    badge: [1010, 548],
    lit: "group-has-[[data-goal=g2]:hover]/agenda:opacity-100 group-has-[[data-goal=g2]:focus-visible]/agenda:opacity-100",
    listed: "group-has-[[data-goal=g2]:hover]/agenda:bg-gold-tint group-has-[[data-goal=g2]:focus-visible]/agenda:bg-gold-tint",
  },
];

const path = (lines: Point[][]) => lines.map((l) => `M${l.map(([x, y]) => `${x} ${y}`).join("L")}`).join("");

/** The drawing, the light or the dark version as the page's theme. */
function Drawing() {
  return (
    <>
      <image href="/figures/agenda-tree.webp" {...IMAGE} className="dark:hidden" />
      <image href="/figures/agenda-tree-dark.webp" {...IMAGE} className="hidden dark:inline" />
    </>
  );
}

/** A goal's numeral on a gold disc, as on its branch. */
function Badge({ numeral, className }: { numeral: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-gold font-serif text-[0.8rem] font-bold text-[#3a2508]", className)}
    >
      {numeral}
    </span>
  );
}

/** The tree, each golden branch a link to its goal on the agenda page. Inside AgendaTreeWithPeople (group/agenda). */
function AgendaTree({ className }: { className?: string }) {
  return (
    <svg viewBox={`${IMAGE.x} ${IMAGE.y} ${IMAGE.width} ${IMAGE.height}`} className={className} role="group" aria-label="The research agenda as an apple tree: three long-term goals and their near-term problems">
      <defs>
        {GOALS.map((g) => (
          <mask key={g.key} id={`agenda-branch-${g.key}`} maskUnits="userSpaceOnUse">
            <path d={path(g.branch)} className="fill-none stroke-white" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" />
          </mask>
        ))}
      </defs>
      <Drawing />
      {GOALS.map((g, i) => {
        const goal = AGENDA[i];
        return (
          <a key={g.key} href={`/agenda#${goal.id}`} data-goal={g.key} className="outline-none">
            <title>{`Goal ${goal.numeral}: ${goal.title}`}</title>
            {/* The branch lit up: the drawing again, brighter, only where the branch is. */}
            <g mask={`url(#agenda-branch-${g.key})`} className={cn("opacity-0 brightness-115 transition", g.lit)}>
              <Drawing />
            </g>
            <path d={path(g.branch)} className="fill-none stroke-transparent" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" pointerEvents="stroke" />
            <circle cx={g.badge[0]} cy={g.badge[1]} r={54} className="fill-gold stroke-paper" strokeWidth={8} />
            <text x={g.badge[0]} y={g.badge[1]} textAnchor="middle" dominantBaseline="central" fontSize={goal.numeral.length > 2 ? 42 : 50} className="fill-[#3a2508] font-serif font-bold">
              {goal.numeral}
            </text>
          </a>
        );
      })}
    </svg>
  );
}

/**
 * The tree, the goals it stands for, and the researchers who think about it and work on it, as in the paper's figure
 * (their illustrations are one image, public/figures/agenda-people.webp). For the agenda page; the people only show
 * on wide screens.
 */
export function AgendaTreeWithPeople() {
  return (
    <div className="group/agenda mx-auto my-6 grid max-w-240 items-center gap-x-8 gap-y-5 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] lg:grid-cols-[minmax(0,4fr)_minmax(0,4fr)_minmax(0,3fr)]">
      <AgendaTree className="mx-auto w-full max-w-72 md:max-w-80" />
      <ol className="space-y-1 max-md:mx-auto max-md:max-w-110">
        {AGENDA.map((goal, i) => (
          <li key={goal.id}>
            <Link
              href={`/agenda#${goal.id}`}
              data-goal={GOALS[i].key}
              className={cn("flex items-center gap-3 rounded-md px-2.5 py-2 transition outline-none", GOALS[i].listed)}
            >
              <Badge numeral={goal.numeral} />
              <span className="font-serif font-bold text-gold-dark">{goal.title}</span>
            </Link>
          </li>
        ))}
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed illustration, already sized and compressed */}
      <img src="/figures/agenda-people.webp" alt="" width={990} height={1055} loading="lazy" className="h-auto w-full max-lg:hidden" />
    </div>
  );
}
