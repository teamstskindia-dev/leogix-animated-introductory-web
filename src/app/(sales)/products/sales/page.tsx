import Dock from "@/components/Dock";
import Hero from "@/components/sales/Hero";
import How from "@/components/sales/How";
import Kinetic from "@/components/sales/Kinetic";
import WhatsApp from "@/components/sales/WhatsApp";
import Modes from "@/components/sales/Modes";
import Features from "@/components/sales/Features";
import Talk from "@/components/sales/Talk";
import Industries from "@/components/sales/Industries";
import Pricing from "@/components/sales/Pricing";
import Faq from "@/components/sales/Faq";
import Cta from "@/components/sales/Cta";
import Footer from "@/components/sales/Footer";
import SalesContactHost from "@/components/sales/SalesContactHost";

/** Leogix Sales at leogix.com/products/sales, with the same Dock navbar as the homepage. Sections in the original order. */
export default function SalesPage() {
  return (
    <>
      <Dock variant="sales" />
      {/* sticky stack: Hero pins inside this wrapper while How slides over it, then both scroll on */}
      <div className="hero-stack">
        <Hero />
        <div style={{ height: 24 }} />
        <How />
      </div>
      {/* sticky stack: Kinetic stops mid-screen inside this wrapper, plays its rows one per step of scrolling, like
          WhatsApp (over a run it renders after itself), then stays pinned while WhatsApp slides over it */}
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
      {/* the Book a demo popup: every demo button opens it here */}
      <SalesContactHost />
    </>
  );
}
