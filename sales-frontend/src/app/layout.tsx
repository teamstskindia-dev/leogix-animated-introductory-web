import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import Script from "next/script";
import InstallPrompt from "@/components/InstallPrompt";
import { PWA_THEME } from "@/lib/pwa";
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
  // iOS home-screen app: full screen, named "Leogix Sales" (the icon is app/apple-icon.png)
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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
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
