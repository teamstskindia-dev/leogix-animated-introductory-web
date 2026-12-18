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

/** "Log in" goes to the Leogix Sales app. */
export const LOGIN_URL = process.env.NEXT_PUBLIC_SALES_LOGIN_URL ?? "https://crm.tsktechnologies.in/";

export const SALES_API_URL = (process.env.NEXT_PUBLIC_SALES_API_URL ?? "http://localhost:4223/api").replace(/\/$/, "");
