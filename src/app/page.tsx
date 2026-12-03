import Dock from "@/components/Dock";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Flow from "@/components/Flow";
import Stats from "@/components/Stats";
import Beliefs from "@/components/Beliefs";
import Trust from "@/components/Trust";
import End from "@/components/End";
import SmoothScroll from "@/components/SmoothScroll";
import ContactModal from "@/components/ContactModal";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Dock />
      <main>
        <Hero />
        <About />
        <Flow />
        <Stats />
        <Beliefs />
        <Trust />
        <End />
      </main>
      <ContactModal />
    </>
  );
}
