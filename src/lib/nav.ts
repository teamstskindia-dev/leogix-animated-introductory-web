import type { ProductSlug } from "@/lib/content";
import { LOGIN_URL, SALES_CONTACT_URL } from "@/lib/sales/site";

/**
 * The floating Dock navbar (components/Dock.tsx) is the same on every page; only its links and the screen edge it
 * floats on change. Each page passes its variant: <Dock variant="home" /> or <Dock variant="sales" />.
 */
export type DockVariant = "home" | "sales";

/**
 * The screen edge the Dock floats on. Switching it is all it takes: the products menu then opens away from that
 * edge, the Dock hides off that edge over the footer, and the Sales install popup makes room for a bottom Dock.
 * The distance from the edge is --edge / --edge-solid in Dock.module.css.
 */
export type DockPosition = "top" | "bottom";

/** Screens that use phonePosition. Keep in step with the phone @media in Dock.module.css. */
export const PHONE_QUERY = "(max-width: 767px)";

export type DockLink = {
  label: string;
  href: string;
  /** id of the section that lights the link up while it is on screen */
  section?: string;
  /** hidden on phones, where the Dock has room for Home, Products, one more link and its button */
  hideSm?: boolean;
};

export type DockNav = {
  /** the edge it floats on */
  position: DockPosition;
  /**
   * Wider screens only: the edge it floats on while the hero is on screen. Once the visitor scrolls past the hero
   * it slides off this edge and back in at `position` (and back again on the way up). Left out: always `position`.
   */
  heroPosition?: DockPosition;
  /** the edge it floats on on phones (PHONE_QUERY), hero or not; the same as position when left out */
  phonePosition?: DockPosition;
  /** "small": less padding, smaller text and button (48px tall instead of 56px); sizes in Dock.module.css */
  size?: "small";
  /** the "Home" link; the logo goes to the same place */
  home: DockLink;
  /** section that lights "Products" up */
  productsSection?: string;
  /** the product this page is about: its menu item scrolls back to the top instead of reloading */
  current?: ProductSlug;
  /** where products that are not out yet link to: their node in the homepage's product flow */
  soonHref: string;
  /** links after "Products", in page order */
  links: DockLink[];
  /** a second dark button, before cta, shown over the hero too: opens the product's app in a new tab. Left out: no button */
  signIn?: { label: string; href: string };
  /** the dark button at the end (Sales: the page's Book a demo popup) */
  cta: { label: string; href: string };
};

export const DOCK: Record<DockVariant, DockNav> = {
  // at the bottom: the hero's waves fill the top of the screen
  home: {
    position: "bottom",
    home: { label: "Home", href: "#home", section: "home" },
    productsSection: "flowStage",
    soonHref: "#flowStage",
    links: [
      { label: "How it works", href: "#ecoStage", section: "ecoStage", hideSm: true },
      { label: "Company", href: "#beliefStage", section: "beliefStage", hideSm: true },
      { label: "Trust", href: "#trustStage", section: "trustStage" },
    ],
    cta: { label: "Contact us", href: "#endStage" },
  },
  // Wider screens: at the top over the hero, where the bottom of the screen is the phone and its call animation;
  // at the bottom once past it. Phones: always at the bottom, small, with only Products next to the logo and
  // the two buttons once past the hero, Home, Products and "Sign in" over it (sales.css keeps the hero's top margin short there so the phone animation clears it).
  sales: {
    position: "bottom",
    heroPosition: "top",
    size: "small",
    home: { label: "Home", href: "/" },
    current: "sales",
    soonHref: "/#flowStage",
    links: [
      { label: "How it works", href: "#how", section: "how", hideSm: true },
      { label: "Features", href: "#features", section: "features", hideSm: true },
      { label: "Pricing", href: "#pricing", section: "pricing", hideSm: true },
      { label: "FAQ", href: "#faq", section: "faq", hideSm: true },
    ],
    signIn: { label: "Sign in", href: LOGIN_URL },
    cta: { label: "Book a demo", href: SALES_CONTACT_URL },
  },
};
