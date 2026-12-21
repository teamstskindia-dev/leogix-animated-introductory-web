import { ASK_URL, SALES_PATH } from "@/lib/content";

/**
 * Where the Leogix Sales page lives and where it links to. Its own images, PWA icons and service worker are in
 * public/products/sales/, so they are served under the page's own path: asset() builds those URLs.
 */
export const BASE_PATH = SALES_PATH;

/** A file in public/products/sales/. */
export const asset = (path: string) => `${BASE_PATH}${path}`;

/** The Leogix homepage. */
export const LEOGIX_HOME = "/";

export { ASK_URL };

/** "Log in" goes to the Leogix Sales app (opened in a new tab). */
export const LOGIN_URL = process.env.NEXT_PUBLIC_SALES_LOGIN_URL ?? "https://sales.leogix.com/";

/**
 * Every demo button (Book a demo, Get started, the pricing plans, the Dock): opens the Book a demo popup on this page
 * (components/sales/SalesContactHost.tsx catches the click). Opened in a new tab, the page opens with the popup.
 */
export const SALES_CONTACT_URL = `${BASE_PATH}?contact=sales`;

export const SALES_API_URL = (process.env.NEXT_PUBLIC_SALES_API_URL ?? "http://localhost:4223/api").replace(/\/$/, "");
