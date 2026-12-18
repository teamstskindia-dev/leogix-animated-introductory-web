import type { MetadataRoute } from "next";
import { asset, BASE_PATH } from "@/lib/sales/site";
import { PWA_BACKGROUND, PWA_THEME } from "@/lib/sales/pwa";

/**
 * Web App Manifest of Leogix Sales, served at /products/sales/manifest.webmanifest and linked from the Sales
 * layout's metadata. It is a Route Handler, not the manifest.ts file convention, because that convention only
 * works at the root of app/, where it would make the whole site install as "Leogix Sales". The app is scoped
 * to /products/sales only: installing it never captures the rest of leogix.com.
 */
const manifest: MetadataRoute.Manifest = {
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

export const dynamic = "force-static";

export function GET() {
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json" } });
}
