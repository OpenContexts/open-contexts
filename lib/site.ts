// Site-wide settings. Plain values only, safe to import anywhere.
export const SITE = {
  name: "OpenContexts",
  /** Where the site lives, for search engines (app/sitemap.ts, app/robots.ts). */
  url: "https://www.open-contexts.com",
  subtitle: "Open problems in generalized contextuality",
  description:
    "A community-curated, moderated database of precisely stated open problems in generalized contextuality, with recorded progress, discussion and fine-grained credit.",
  repo: "https://github.com/OpenContexts/open-contexts",
  contact: "rafael.wagner@uni-ulm.de",
  /**
   * The day the site goes live ("YYYY-MM-DD"), at midnight in Germany (CET). The progress page counts from it: problems
   * listed before count from this day. Until then, the home page counts down to it (LaunchCountdown).
   */
  launch: "2026-12-09",
  /** The companion paper that sets out the methodology. Pages link to it once `url` is set. */
  paper: {
    title: "Accelerating research through human-AI collaboration: A case study in quantum foundations",
    authors: "Wagner et al.",
    year: "2026",
    url: "https://arxiv.org/abs/2612.XXXXX",
    /** For its BibTeX entry on /about (paperBibtex). An arXiv preprint until `journal` is set; empty fields are left out. */
    bibtex: {
      key: "wagner2026accelerating",
      /** In the paper's order, each as BibTeX reads a name: "Last, First" (and "Last, Jr., First"). */
      author: [
        "Wagner, Rafael",
        "Girardi, Elisabetta",
        "Pietsch, Rudi B. P.",
        "Selby, John H.",
        "Bulling, Jan",
        "Catani, Lorenzo",
        "Roch i Carceller, Carles",
        "Haas, Tobias",
        "Schmid, David",
        "Wójtowicz, Gabriela",
        "Yīng, Yìlè",
        "Baldijão, Roberto D.",
        "Rossi, Vinicius Pretti",
        "Dieguez, Pedro R.",
        "Braasch, Jr., William F.",
        "Walleghem, Laurens",
        "Zhang, Yujie",
        "Bharti, Kishor",
        "Budroni, Costantino",
        "Doosti, Mina",
        "Zambrini Cruzeiro, Emmanuel",
        "Shahandeh, Farid",
        "Arvidsson-Shukur, David R. M.",
        "Amaral, Bárbara",
        "Huelga, Susana F.",
        "Chabaud, Ulysse",
        "Sainz, Ana Belén",
        "Yunger Halpern, Nicole",
        "Plenio, Martin B.",
      ],
      journal: "",
      volume: "",
      pages: "",
      /** The journal's DOI once published; until then the arXiv's own (10.48550/arXiv.<eprint>) is used. */
      doi: "",
      /** The arXiv number, e.g. "2601.01234", and its primary category. */
      eprint: "2612.XXXXX",
      primaryClass: "quant-ph??????",
    },
  },
} as const;

export const NAV = [
  { href: "/problems", label: "Problems" },
  { href: "/agenda", label: "Agenda" },
  { href: "/progress", label: "Progress" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contribute", label: "Contribute" },
] as const;
