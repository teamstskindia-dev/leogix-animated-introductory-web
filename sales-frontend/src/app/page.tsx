import Hero from "@/components/Hero";
import How from "@/components/How";
import Kinetic from "@/components/Kinetic";
import WhatsApp from "@/components/WhatsApp";
import Modes from "@/components/Modes";
import Features from "@/components/Features";
import Talk from "@/components/Talk";
import Industries from "@/components/Industries";
import Pricing from "@/components/Pricing";
import Faq from "@/components/Faq";
import Cta from "@/components/Cta";
import Footer from "@/components/Footer";

/** Leogix Sales: served at leogix.com/products/sales (see next.config.ts). Sections in the original order. */
export default function SalesPage() {
  return (
    <>
      <Hero />
      <div style={{ height: 24, background: "var(--bg)" }} />
      <How />
      <Kinetic />
      <WhatsApp />
      <Modes />
      <Features />
      <Talk />
      <Industries />
      <Pricing />
      <Faq />
      <Cta />
      <Footer />
    </>
  );
}
