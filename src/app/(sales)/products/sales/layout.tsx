import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import Script from "next/script";
import InstallPrompt from "@/components/sales/InstallPrompt";
import { PWA_THEME } from "@/lib/sales/pwa";
import "./sales.css";

const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-urbanist",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Leogix Sales · AI sales agent",
  description:
    "Leo manages every lead, call, WhatsApp chat, follow-up and meeting, for any industry. Run it in RI Mode, or switch to Manual and stay in control.",
  applicationName: "Leogix Sales",
  // the PWA manifest is a Route Handler next to this layout (manifest.webmanifest/route.ts)
  manifest: "/products/sales/manifest.webmanifest",
  // iOS home-screen app: full screen, named "Leogix Sales" (the icon is apple-icon.png next to this layout)
  appleWebApp: { capable: true, title: "Leogix Sales", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: PWA_THEME,
};

/**
 * Chromium can fire beforeinstallprompt before React hydrates; keep the event so InstallPrompt can use it.
 * preventDefault() stops the browser's own mini-infobar, which would ignore the popup's 5-day rule.
 */
const CAPTURE_INSTALL_PROMPT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__leogixInstallPrompt=e;});`;

/**
 * Root layout of the Sales page. It is a separate root layout from the homepage's ((site)/layout.tsx) on
 * purpose: sales.css and the homepage's globals.css share class names (.stage, .cta, .talk...) and style
 * h1/a/body differently. Moving between two root layouts is a full page load, so the two never meet.
 */
export default function SalesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={urbanist.variable}>
      <body>
        <Script id="capture-install-prompt" strategy="beforeInteractive">
          {CAPTURE_INSTALL_PROMPT}
        </Script>
        {children}
        <InstallPrompt />
      </body>
    </html>
  );
}
