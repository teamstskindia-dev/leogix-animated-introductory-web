import type { MetadataRoute } from "next";
import { asset, BASE_PATH } from "@/lib/site";
import { PWA_BACKGROUND, PWA_THEME } from "@/lib/pwa";

/**
 * Web App Manifest, served at /products/sales/manifest.webmanifest (Next.js adds the <link rel="manifest">).
 * Icon paths are not prefixed by Next.js, so they go through asset(). The app is scoped to the Sales zone
 * only: installing it never captures the rest of leogix.com.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: BASE_PATH,
    name: "Leogix Sales",
    short_name: "Leogix Sales",
    description: "Leo, the AI sales agent: every lead, call, WhatsApp chat, follow-up and meeting in one place.",
    start_url: BASE_PATH,
    scope: BASE_PATH,
    display: "standalone",
    orientation: "any",
    background_color: PWA_BACKGROUND,
    theme_color: PWA_THEME,
    categories: ["business", "productivity"],
    icons: [
      { src: asset("/pwa/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: asset("/pwa/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: asset("/pwa/icon-maskable-192.png"), sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: asset("/pwa/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
