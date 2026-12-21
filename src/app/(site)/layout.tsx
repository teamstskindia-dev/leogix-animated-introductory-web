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
    "Leogix is an ecosystem of RI products that think, learn and work together, starting with Sales, Ask and Support.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFDFB",
};

/*
 * Sets --k (viewport width / 1440) and --km (viewport width / 390) on <html>
 * before first paint, so the 1440px desktop artboards and the 390px mobile
 * artboards are already scaled correctly when the page appears. Only when the
 * width changes: phones fire resize whenever the address bar shows or hides,
 * and every section's size hangs on these two.
 */
const fitScript = `(function(){var d=document.documentElement,p;function f(){var w=d.clientWidth;if(w===p)return;p=w;d.style.setProperty('--k',String(w/1440));d.style.setProperty('--km',String(w/390))}f();addEventListener('resize',f);if(window.ResizeObserver)new ResizeObserver(f).observe(d)})();`;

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
