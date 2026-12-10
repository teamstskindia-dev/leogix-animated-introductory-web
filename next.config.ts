import type { NextConfig } from "next";

/**
 * Leogix Sales is a separate Next.js app (./sales-frontend, a "zone" with basePath /products/sales).
 * These rewrites serve it from this site, so it opens at leogix.com/products/sales. Point SALES_APP_URL at
 * wherever the Sales app runs (http://localhost:4222 in development).
 */
const SALES_APP_URL = (process.env.SALES_APP_URL ?? "http://localhost:4222").replace(/\/$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: "/products/sales", destination: `${SALES_APP_URL}/products/sales` },
      { source: "/products/sales/:path+", destination: `${SALES_APP_URL}/products/sales/:path+` },
    ];
  },
};

export default nextConfig;
