import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

/**
 * Leogix Sales is its own Next.js "zone": every page and asset lives under /products/sales, so the main
 * Leogix site (the parent folder) can serve it at leogix.com/products/sales by rewriting that path here.
 */
const BASE_PATH = "/products/sales"; // must match src/lib/site.ts

const nextConfig: NextConfig = {
  reactStrictMode: true,
  basePath: BASE_PATH,
  // this app sits inside the main site's folder: keep Next.js from treating that folder as the project root
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
};

export default nextConfig;
