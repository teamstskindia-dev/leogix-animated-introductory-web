/**
 * Where this app lives and where it links to. BASE_PATH must match `basePath` in next.config.ts: plain
 * <img> tags and fetches are not prefixed by Next.js, so they go through asset().
 */
export const BASE_PATH = "/products/sales";

/** A file in public/, as served under the base path. */
export const asset = (path: string) => `${BASE_PATH}${path}`;

/** The Leogix homepage: the root of the same domain (leogix.com). */
export const LEOGIX_HOME = "/";

export const ASK_URL = "https://ask.leogix.com";

/** "Log in" goes to the Leogix Sales app. */
export const LOGIN_URL = process.env.NEXT_PUBLIC_SALES_LOGIN_URL ?? "https://crm.tsktechnologies.in/";

export const SALES_API_URL = (process.env.NEXT_PUBLIC_SALES_API_URL ?? "http://localhost:4223/api").replace(/\/$/, "");
