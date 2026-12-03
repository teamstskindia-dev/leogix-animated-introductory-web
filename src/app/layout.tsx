import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import "./globals.css";

const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-urbanist",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Leogix · Real intelligence",
  description:
    "Leogix is an ecosystem of AI products that think, learn and work together, starting with Sales, Ask and Support.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFDFB",
};

/*
 * Sets --k (viewport width / 1440) on <html> before first paint, so every
 * 1440px artboard is already scaled correctly when the page appears.
 */
const fitScript = `(function(){var d=document.documentElement;function f(){d.style.setProperty('--k',String(d.clientWidth/1440))}f();addEventListener('resize',f);if(window.ResizeObserver)new ResizeObserver(f).observe(d)})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={urbanist.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: fitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
