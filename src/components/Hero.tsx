import Stage from "./Stage";
import HeroRibbon from "./HeroRibbon";
import { ArrowRight } from "./icons";
import { LOGO } from "@/lib/content";

export default function Hero() {
  return (
    <Stage h={900} id="home" className="rounded-b-[32px]" artClassName="hero-art">
      <div className="hero-glow" />
      <HeroRibbon />

      {/* top bar */}
      <div className="absolute inset-x-0 top-0 z-[5] flex h-24 items-center justify-between px-16">
        <div className="flex items-center gap-2.5 text-[22px] font-bold">
          <img src={LOGO.mark} alt="" className="w-[34px]" />
          Leogix
        </div>
        <a className="btn btn-dark" href="#endStage">
          Talk to us
        </a>
      </div>

      {/* copy */}
      <div className="absolute inset-x-0 top-[168px] z-[3] text-center">
        <div className="mb-[26px] inline-flex h-[34px] items-center gap-2 rounded-full border border-[rgba(26,29,35,.07)] bg-white/80 pr-3.5 pl-1.5 text-[13px] font-semibold text-grey">
          <span className="flex">
            {[LOGO.sales, LOGO.ask, LOGO.support].map((src) => (
              <img
                key={src}
                src={src}
                alt=""
                className="-ml-1.5 h-6 w-6 rounded-full border-[1.5px] border-white bg-white p-[3px] first:ml-0"
              />
            ))}
          </span>
          One family of AI products
        </div>
        <h1 className="text-[76px] leading-[1.02] font-medium tracking-[-0.035em]">
          Real intelligence.
          <br />
          <em className="font-light tracking-[-0.02em] italic">Not artificial.</em>
        </h1>
        <p className="sub">
          Leogix is an ecosystem of AI products that think, learn and work together, starting with Sales, Ask and
          Support.
        </p>
        <div className="mt-8 flex justify-center gap-1.5">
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
