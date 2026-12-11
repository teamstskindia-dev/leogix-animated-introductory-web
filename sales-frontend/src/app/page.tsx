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
      {/* sticky stack: Hero pins inside this wrapper while How slides over it, then both scroll on */}
      <div className="hero-stack">
        <Hero />
        <div style={{ height: 24 }} />
        <How />
      </div>
      {/* sticky stack: Kinetic pins inside this wrapper while WhatsApp slides over it */}
      <div className="kin-stack">
        <Kinetic />
        <WhatsApp />
      </div>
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
