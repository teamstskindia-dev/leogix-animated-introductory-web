import Dock from "@/components/Dock";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Flow from "@/components/Flow";
import Stats from "@/components/Stats";
import Beliefs from "@/components/Beliefs";
import Trust from "@/components/Trust";
import End from "@/components/End";
import SmoothScroll from "@/components/SmoothScroll";
import HeroPin from "@/components/HeroPin";
import ContactModal from "@/components/ContactModal";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Dock variant="home" />
      <main>
        {/* the hero pins; its waves rise, dissolve, and About appears in their place */}
        <HeroPin>
          <Hero />
          <About />
        </HeroPin>
        {/* Flow slides over the pinned About, then pins itself while Stats slides over it */}
        <div className="stack-next stack-pin">
          <Flow />
          <div aria-hidden className="pin-spacer" />
        </div>
        <Stats />
        {/* Beliefs pins after its last point while Trust slides over it */}
        <div className="stack-pin">
          <Beliefs />
          <div aria-hidden className="pin-spacer" />
        </div>
        <Trust />
        <End />
      </main>
      <ContactModal />
    </>
  );
}
