"use client";

import { useEffect, useRef } from "react";
import Stage from "./Stage";
import { ArrowRight, ArrowUp } from "./icons";
import { FOOTER, LOGO, PRODUCTS } from "@/lib/content";
import { onScrollResize, prefersReducedMotion } from "@/lib/utils";
import { openContact, scrollToTarget } from "@/lib/smooth";
import { createBlobField } from "@/lib/blobs";
import SplashCursor from "./SplashCursor";

export default function End() {
  const wordRef = useRef<HTMLDivElement>(null);
  const meshRef = useRef<HTMLDivElement>(null);

  // the colour blobs: corner to corner across the card, then wandering, never merged (see lib/blobs.ts)
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const els = Array.from(mesh.children) as HTMLElement[];
    const field = createBlobField();
    // the card's and the blobs' sizes, measured when the card changes size rather than every frame
    let W = 0;
    let H = 0;
    let half: { w: number; h: number }[] = [];
    // touch screens lay the blobs out smaller and scale them back up by --blob-k (globals.css), from their top left
    let k = 1;
    let scale = "";
    const measure = () => {
      W = mesh.clientWidth;
      H = mesh.clientHeight;
      k = parseFloat(getComputedStyle(mesh).getPropertyValue("--blob-k")) || 1;
      scale = k === 1 ? "" : ` scale(${k})`;
      half = els.map((el) => ({ w: (el.offsetWidth * k) / 2, h: (el.offsetHeight * k) / 2 }));
    };
    const place = () => {
      field.blobs.forEach((b, i) => {
        const x = b.p.x * W - half[i].w;
        const y = b.p.y * H - half[i].h;
        els[i].style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${scale}`;
      });
    };
    measure();
    place();
    const ro = new ResizeObserver(() => {
      measure();
      place();
    });
    ro.observe(mesh);
    if (prefersReducedMotion()) return () => ro.disconnect();

    // runs only while the card is on screen: the blobs are still in their corners when it first scrolls
    // into view, and carry on from where they were when it comes back
    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      // a dropped or background frame must not jump the blobs
      if (last) field.step(Math.min(now - last, 50) / 1000, W, H);
      last = now;
      place();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      raf = e.isIntersecting ? requestAnimationFrame(frame) : 0;
    });
    io.observe(mesh);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  // the giant LEOGIX wordmark rises into place as the page bottoms out
  useEffect(() => {
    const w = wordRef.current;
    const st = w?.closest<HTMLElement>(".stage");
    if (!w || !st) return;
    const reduce = prefersReducedMotion();
    return onScrollResize(() => {
      const r = st.getBoundingClientRect();
      w.classList.toggle("pre", !reduce && r.bottom > innerHeight + 260);
    });
  }, []);

  return (
    <Stage h={1480} mh={1315} id="endStage" artClassName="end-art">
      <div className="cta">
        {/* five colour blobs, moved by lib/blobs.ts */}
        <div ref={meshRef} className="mesh">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="veil" />
        {/* fluid ink that follows the pointer, over the colours and under the copy */}
        <SplashCursor />
        <div className="eb">THE LEOGIX ECOSYSTEM</div>
        <h2 className="mt-[22px] text-[84px] leading-none font-medium tracking-[-0.04em] max-md:mt-[23.5px] max-md:text-[46px]">
          Step into <em className="font-light italic">real</em>
          <br />
          intelligence.
        </h2>
        <p className="mt-[22px] max-w-[560px] text-[19px] leading-normal text-white/85 max-md:mt-6 max-md:max-w-[300px] max-md:text-[16px] max-md:leading-[24px]">
          Start with one product. Grow into the whole ecosystem. Every step gets smarter.
        </p>
        <div className="mt-9 flex items-center gap-2.5 max-md:mt-[21px] max-md:w-[314px] max-md:flex-col max-md:gap-[10px]">
          <a className="btn btn-white max-md:h-12 max-md:w-full max-md:justify-center max-md:gap-[11px] max-md:[&_.bi]:mr-0" href="#flowStage">
            Explore products
            <i className="bi">
              <ArrowRight />
            </i>
          </a>
          <button type="button" className="btn btn-glass max-md:h-12 max-md:w-full max-md:justify-center" onClick={() => openContact()}>
            Contact us
          </button>
        </div>
        <div className="mt-11 flex gap-2.5 max-md:mt-[22px] max-md:w-[300px] max-md:flex-wrap max-md:justify-center">
          {PRODUCTS.map((p) => (
            <button key={p.slug} type="button" className="pc text-white" onClick={() => openContact(p.slug)}>
              <img src={p.logo} alt="" />
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <footer className="relative px-10 pt-20 max-md:px-1 max-md:pt-[55px]">
        <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-10 max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-[21px]">
          <div className="max-md:col-span-2 max-md:mb-[11px]">
            <div className="flex items-center gap-2.5 text-[24px] font-bold max-md:gap-[9px]">
              <img src={LOGO.mark} alt="" className="w-[34px]" />
              Leogix
            </div>
            <p className="mt-4 max-w-[300px] text-[15px] leading-[1.55] text-grey max-md:mt-[15px] max-md:max-w-[330px] max-md:leading-[23px]">
              Real intelligence, not artificial. One ecosystem of RI products that think, learn and work together.
            </p>
          </div>
          {FOOTER.map((col) => (
            <div key={col.title} className="fcol">
              <h4>{col.title}</h4>
              {col.links.map((l) =>
                l.contact ? (
                  <button key={l.label} type="button" onClick={() => openContact()}>
                    {l.label}
                  </button>
                ) : (
                  <a key={l.label} href={l.href}>
                    {l.label}
                    {l.soon && <small>Soon</small>}
                  </a>
                ),
              )}
            </div>
          ))}
        </div>
        <div className="mt-14 flex items-center justify-between border-t border-[rgba(26,29,35,.08)] pt-6 text-[14px] text-grey max-md:mt-5 max-md:flex-col max-md:items-start max-md:gap-[14px] max-md:border-t-2 max-md:pt-[24.5px]">
          <span>© 2026 Leogix. All rights reserved.</span>
          <button type="button" className="totop" onClick={() => scrollToTarget(0)}>
            Back to top <ArrowUp />
          </button>
        </div>
      </footer>

      <div ref={wordRef} className="word pre" aria-hidden>
        LEOGIX
      </div>
    </Stage>
  );
}
