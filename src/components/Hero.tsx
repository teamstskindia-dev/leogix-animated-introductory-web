import Stage from "./Stage";
import HeroRibbon from "./HeroRibbon";
import { ArrowRight } from "./icons";
import { LOGO } from "@/lib/content";

export default function Hero() {
  return (
    <Stage
      h={900}
      mh={780}
      id="home"
      className="rounded-b-[32px] max-md:rounded-b-[calc(24px*var(--km))]"
      artClassName="hero-art"
    >
      <div className="hero-glow" />
      <HeroRibbon />
      {/* light wash the waves dissolve into (opacity driven by HeroPin) */}
      <div data-hero-veil className="hero-veil" />

      {/* top bar */}
      <div data-hero-bar className="absolute inset-x-0 top-0 z-[5] flex h-24 items-center justify-between px-16 max-md:h-20 max-md:px-[19px]">
        <div className="flex items-center gap-2.5 text-[22px] font-bold max-md:gap-2 max-md:text-[20px]">
          <img src={LOGO.mark} alt="" className="w-[34px] max-md:w-8" />
          Leogix
        </div>
      </div>

      {/* copy */}
      <div data-hero-copy className="hero-copy absolute inset-x-0 z-[3] text-center will-change-[transform,opacity] max-md:top-[116px]">
        <div className="mb-[26px] inline-flex h-[34px] items-center gap-2 rounded-full border border-[rgba(26,29,35,.07)] bg-white/80 pr-3.5 pl-1.5 text-[13px] font-semibold text-grey max-md:mb-[21px] max-md:text-[12px]">
          <span className="flex">
            {[LOGO.sales, LOGO.ask, LOGO.support].map((src) => (
              <img
                key={src}
                src={src}
                alt=""
                className="-ml-1.5 h-6 w-6 rounded-full border-[1.5px] border-white bg-white p-[3px] first:ml-0 max-md:h-[22px] max-md:w-[22px] max-md:-ml-[6px] max-md:first:ml-0"
              />
            ))}
          </span>
          One family of RI products
        </div>
        <h1 className="text-[76px] leading-[1.02] font-medium tracking-[-0.035em] max-md:text-[42px] max-md:leading-[44px]">
          Real Intelligence.
          <br />
          <em className="font-light tracking-[-0.02em] italic">Not artificial.</em>
        </h1>
        <p className="sub max-md:mt-[19px] max-md:max-w-[345px]">
          Leogix is an ecosystem of RI products that think, learn and work together, starting with Sales, Ask and
          Support.
        </p>
        <div className="mt-8 flex justify-center gap-1.5 max-md:mt-[20.5px] max-md:flex-col max-md:items-center max-md:gap-0.5">
          <a className="btn btn-dark" href="#flowStage">
            Explore products
            <i className="bi">
              <ArrowRight />
            </i>
          </a>
          <a className="btn" href="#ecoStage">
            How it works
          </a>
        </div>
      </div>
    </Stage>
  );
}
