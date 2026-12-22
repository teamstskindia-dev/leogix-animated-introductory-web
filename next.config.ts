import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // dev server only: accept requests from any host (LAN IPs, phones, tunnels).
  // Next refuses a bare "*" / "**", so "**.*" = any hostname with a dot (every IPv4 and domain).
  allowedDevOrigins: ["**.*"],
  async headers() {
    return [
      {
        // the Leogix Sales service worker (public/products/sales/sw.js, registered by components/sales/InstallPrompt.tsx)
        source: "/products/sales/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          // always fetch the latest worker, never a cached copy
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          // the worker sits in /products/sales/ but controls /products/sales itself (no trailing slash)
          { key: "Service-Worker-Allowed", value: "/products/sales" },
        ],
      },
    ];
  },
};

export default nextConfig;
