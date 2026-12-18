/** All copy for the Leogix homepage, in page order. */

export const LOGO = {
  mark: "/assets/leogix-mark.png",
  sales: "/assets/leogix-sales-logo-sm.png",
  ask: "/assets/leogix-ask-logo-sm.png",
  support: "/assets/leogix-support-logo-sm.png",
} as const;

/** Leogix Sales is a page of this site: src/app/(sales)/products/sales. */
export const SALES_PATH = "/products/sales";

export const ASK_URL = "https://ask.leogix.com/";

export type ProductSlug = "sales" | "ask" | "support";

export const PRODUCTS: Array<{
  slug: ProductSlug;
  name: string;
  short: string;
  status: "live" | "soon";
  logo: string;
  /** the product's own page; none while it is coming soon */
  href?: string;
}> = [
  { slug: "sales", name: "Leogix Sales", short: "Calls every lead, books the visit", status: "live", logo: LOGO.sales, href: SALES_PATH },
  { slug: "ask", name: "Leogix Ask", short: "Answers any question", status: "live", logo: LOGO.ask, href: ASK_URL },
  { slug: "support", name: "Leogix Support", short: "Help after the sale", status: "soon", logo: LOGO.support },
];

/* ---------- 02 about: the word-by-word statement ---------- */
export type StmtToken =
  | { t: "w"; s: string }
  | { t: "ic"; icon: "brain" | "network" | "spark"; c: string }
  | { t: "b"; words: string[] }
  | { t: "hl"; words: string[] };

/** Desktop lines → groups. On desktop a line's groups flow as one line; on phones each group is its own line. */
export const STATEMENT: StmtToken[][][] = [
  [
    [{ t: "w", s: "Leogix" }, { t: "w", s: "is" }, { t: "ic", icon: "brain", c: "var(--g2)" }],
    [{ t: "hl", words: ["real", "intelligence,"] }],
  ],
  [[{ t: "w", s: "not" }, { t: "w", s: "artificial." }, { t: "b", words: ["One", "ecosystem"] }]],
  [
    [{ t: "w", s: "where" }, { t: "w", s: "every" }, { t: "w", s: "product" }, { t: "ic", icon: "network", c: "var(--g4)" }],
    [{ t: "w", s: "thinks" }, { t: "w", s: "together" }],
  ],
  [
    [{ t: "w", s: "and" }, { t: "w", s: "grows" }, { t: "ic", icon: "spark", c: "var(--g3)" }],
    [{ t: "hl", words: ["smarter", "every", "day."] }],
  ],
];

/* ---------- 03 product flow ---------- */
export const FLOW_PATH =
  "M720 300 L720 430 C720 540 900 540 870 625 C845 690 755 670 770 615 C785 560 870 590 815 680 C740 790 430 720 430 840 C430 990 1010 1060 1010 1240 C1010 1350 870 1390 830 1460 C800 1515 715 1500 730 1450 C745 1400 830 1430 775 1515 C705 1610 500 1520 500 1640 C500 1790 930 1820 930 1990";

export const FLOW_STOPS: Array<{
  left: string;
  right: string;
  logo: string;
  x: number;
  y: number;
  c: string;
  /** where clicking the node's icon takes you */
  href?: string;
  /** open href in a new tab */
  newTab?: boolean;
  desc: { text: string; x: number; y: number; align: "left" | "right"; tag?: "live" | "soon" };
}> = [
  { left: "ONE", right: "CORE", logo: LOGO.mark, x: 720, y: 430, c: "var(--g1)", desc: { text: "One brain that learns from every conversation and shares it with every product.", x: 278, y: 490, align: "right" } },
  { left: "LEOGIX", right: "SALES", logo: LOGO.sales, x: 430, y: 840, c: "var(--g2)", href: SALES_PATH, newTab: true, desc: { text: "Calls every lead, follows up and books the site visit.", x: 44, y: 900, align: "right", tag: "live" } },
  { left: "LEOGIX", right: "ASK", logo: LOGO.ask, x: 1010, y: 1240, c: "var(--g3)", href: ASK_URL, desc: { text: "Answers any question in plain, simple words.", x: 1066, y: 1300, align: "left", tag: "live" } },
  { left: "LEOGIX", right: "SUPPORT", logo: LOGO.support, x: 500, y: 1640, c: "var(--g4)", desc: { text: "Picks up when your customers need help after the sale.", x: 114, y: 1700, align: "right", tag: "soon" } },
];

/* ---------- 05 beliefs ---------- */
export const BELIEFS = [
  { no: "01", title: "It understands, not just responds.", text: "Real intelligence grasps context and intent, not only keywords." },
  { no: "02", title: "It learns from every moment.", text: "Each interaction makes the whole ecosystem a little wiser." },
  { no: "03", title: "It works as one.", text: "No product is an island. Knowledge flows between all of them." },
  { no: "04", title: "It stays human.", text: "Intelligence should feel natural, honest and easy for anyone to use." },
];

/* ---------- 06 trust ---------- */
export const TRUST = [
  { icon: "key", c: "var(--g2)", title: "Your data stays yours", text: "Leogix never sells your data, and you decide what’s kept." },
  { icon: "shield", c: "var(--g3)", title: "Private by design", text: "Each business’s information is kept separate and protected." },
  { icon: "userCheck", c: "var(--g4)", title: "Honest RI", text: "Always says it’s RI, and hands over to a person when needed." },
  { icon: "refresh", c: "var(--g5)", title: "Always improving safely", text: "Every update is tested before it reaches you." },
] as const;

/* ---------- footer ---------- */
export type FooterLink = { label: string; href?: string; soon?: boolean; contact?: boolean };

export const FOOTER: Array<{ title: string; links: FooterLink[] }> = [
  { title: "PRODUCTS", links: [{ label: "Leogix Sales", href: "#flowStage" }, { label: "Leogix Ask", href: "#flowStage" }, { label: "Leogix Support", href: "#flowStage", soon: true }] },
  { title: "COMPANY", links: [{ label: "About", href: "#beliefStage" }, { label: "Careers", href: "#" }, { label: "Contact", contact: true }] },
  { title: "TRUST", links: [{ label: "Security", href: "#trustStage" }, { label: "Privacy", href: "#trustStage" }, { label: "Responsible RI", href: "#trustStage" }] },
  { title: "LEGAL", links: [{ label: "Terms", href: "#" }, { label: "Privacy policy", href: "#" }, { label: "Cookies", href: "#" }] },
];
