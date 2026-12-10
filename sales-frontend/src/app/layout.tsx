import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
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
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={urbanist.variable}>
      <body>{children}</body>
    </html>
  );
}
