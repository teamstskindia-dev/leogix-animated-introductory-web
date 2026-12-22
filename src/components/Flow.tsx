"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Stage from "./Stage";
import FlowMobile from "./FlowMobile";
import { FLOW_STOPS } from "@/lib/content";
import { clamp, cn, onScrollResize, prefersReducedMotion } from "@/lib/utils";
import { Icons } from "./icons";
import { FLOW_HOLD, flowPin } from "@/lib/flowPin";

const HIDDEN = 1e5; // dash length that hides a path until it is measured

/** Screen height (fraction) where the pipe tips ride while you scroll. */
const TIP = 0.62;

/** From the header down into the core. */
const TRUNK = "M720 300 L720 430";
const CORE_Y = 430;

/**
 * One pipe per product: out of the core, a curl and a loop, then down to the
 * hook its card hangs from (hx, hy). `sway` is the swing period in seconds.
 */
const BRANCHES = [
  {
    d: "M720 430 C720 560 640 640 560 680 C480 720 410 700 420 650 C430 600 510 610 500 680 C485 790 210 800 210 900 L210 1000",
    hx: 210,
    hy: 1000,
    sway: 5.4,
    delay: 0,
  },
  {
    d: "M720 430 L720 560 C720 650 660 700 610 730 C560 760 545 820 590 830 C635 840 650 790 610 770 C570 750 550 850 550 950 L550 1100",
    hx: 550,
    hy: 1100,
    sway: 6.2,
    delay: -2.1,
  },
  {
    d: "M720 430 L720 560 C720 650 780 700 830 730 C880 760 895 820 850 830 C805 840 790 790 830 770 C870 750 890 850 890 950 L890 1070",
    hx: 890,
    hy: 1070,
    sway: 5.8,
    delay: -3.7,
  },
  {
    d: "M720 430 C720 560 800 640 880 680 C960 720 1030 700 1020 650 C1010 600 930 610 940 680 C955 790 1230 800 1230 900 L1230 1030",
    hx: 1230,
    hy: 1030,
    sway: 6.6,
    delay: -1.2,
  },
] as const;

/** The far-right pipe ends in a "more coming" card rather than a product. */
const MORE_C = "var(--g5)";

const CORE = FLOW_STOPS[0];
const PRODUCTS = FLOW_STOPS.slice(1);
/** The lowest hook: the tree is fully drawn once the tips reach it. */
const END_Y = Math.max(...BRANCHES.map((b) => b.hy));

export default function Flow() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const stage = root?.closest<HTMLElement>(".stage");
    if (!root || !stage) return;

    // every drawn path: [line, glow] pairs, trunk first, then one per branch
    const pairs = Array.from(root.querySelectorAll<SVGGElement>("g[data-pipe]")).map((g) => {
      const [glow, line] = Array.from(g.querySelectorAll<SVGPathElement>("path.draw"));
      const len = line.getTotalLength();
      [glow, line].forEach((p) => {
        p.style.strokeDasharray = String(len);
        p.style.strokeDashoffset = String(len);
      });
      return { glow, line, len, head: g.querySelector<SVGCircleElement>("circle")! };
    });
    const [trunk, ...pipes] = pairs;

    const core = root.querySelector<HTMLElement>(".stop")!;
    const coreDesc = root.querySelector<HTMLElement>(".desc")!;
    const pends = Array.from(root.querySelectorAll<HTMLElement>(".pend"));

    // keep the core node exactly on the trunk: shift the row by half the word-width difference
    const centre = () => {
      const [l, r] = Array.from(core.querySelectorAll<HTMLElement>(".w"));
      core.style.transform = `translate(calc(-50% + ${(r.offsetWidth - l.offsetWidth) / 2}px),-50%)`;
    };

    const reduce = prefersReducedMotion();
    let target = 0;
    let cur = -1;
    let raf = 0;

    // the stage pins while Stats slides over it: the drawing reads where its top would be had it kept scrolling, and
    // the pin lasts until the tips have reached the lowest hook, then a little more (lib/flowPin.ts)
    const pin = flowPin(stage);
    let sizedW = 0;
    const size = () => {
      if (!root.offsetParent) return; // phones: FlowMobile sets it
      sizedW = innerWidth;
      pin.setHold(END_Y * (stage.getBoundingClientRect().width / 1440), TIP, reduce, FLOW_HOLD.desktop);
    };

    // y = artboard height the tip line has reached. Trunk fills 300→430, each
    // pipe fills 430→its hook, all four together (loops included, linearly).
    const draw = (p: (typeof pairs)[number], f: number) => {
      const L = f * p.len;
      [p.line, p.glow].forEach((e) => (e.style.strokeDashoffset = String(p.len - L)));
      const pt = p.line.getPointAtLength(Math.max(0.1, L));
      p.head.setAttribute("cx", String(pt.x));
      p.head.setAttribute("cy", String(pt.y));
      p.head.style.opacity = f > 0.004 && f < 0.996 ? "1" : "0";
    };
    const render = (y: number) => {
      draw(trunk, clamp((y - 300) / (CORE_Y - 300)));
      const coreOn = y >= CORE_Y - 2;
      core.classList.toggle("off", !coreOn);
      coreDesc.classList.toggle("off", !coreOn);
      pipes.forEach((p, i) => {
        const f = clamp((y - CORE_Y) / (BRANCHES[i].hy - CORE_Y));
        draw(p, f);
        pends[i].classList.toggle("off", f < 0.995);
      });
    };

    const tick = () => {
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.3) cur = target;
      render(cur);
      raf = cur === target ? 0 : requestAnimationFrame(tick);
    };

    let wasHidden = false;
    const upd = () => {
      // phones use FlowMobile; this desktop layout is display:none there
      if (!root.offsetParent) return void (wasHidden = true);
      if (wasHidden) {
        wasHidden = false;
        centre(); // widths were unmeasurable while hidden
        size();
      } else if (innerWidth !== sizedW) size(); // not for height alone (a phone's address bar), so it doesn't jump
      const k = stage.getBoundingClientRect().width / 1440;
      target = reduce ? 2000 : (innerHeight * TIP - pin.unpinnedTop()) / k;
      if (cur < 0 || reduce) {
        cur = target;
        render(cur);
      } else if (!raf) raf = requestAnimationFrame(tick);
    };

    centre();
    size();
    let alive = true;
    document.fonts?.ready.then(() => {
      if (!alive) return;
      centre();
      size();
      upd();
    });
    const off = onScrollResize(upd);
    return () => {
      alive = false;
      off();
      cancelAnimationFrame(raf);
    };
  }, []);

  const pipe = (d: string, grad: string) => (
    <>
      <path d={d} fill="none" style={{ stroke: "var(--g3)" }} strokeOpacity=".12" strokeWidth="2.5" strokeDasharray="2 10" strokeLinecap="round" />
      <path
        className="draw"
        d={d}
        fill="none"
        stroke={`url(#${grad})`}
        strokeOpacity=".35"
        strokeWidth="12"
        strokeLinecap="round"
        filter="url(#fglow)"
        style={{ strokeDasharray: HIDDEN, strokeDashoffset: HIDDEN }}
      />
      <path
        className="draw"
        d={d}
        fill="none"
        stroke={`url(#${grad})`}
        strokeWidth="3.5"
        strokeLinecap="round"
        style={{ strokeDasharray: HIDDEN, strokeDashoffset: HIDDEN }}
      />
      <circle r="7" cx="720" cy="300" fill="#fff" stroke={`url(#${grad})`} strokeWidth="3" style={{ opacity: 0 }} />
    </>
  );

  return (
    <Stage h={1520} mh={1287} id="flowStage" className="stack-card" artClassName="flow-art">
      <FlowMobile />
      <div ref={rootRef} className="d-only absolute inset-0">
        <div className="absolute inset-x-0 top-[120px] flex flex-col items-center gap-[18px] text-center">
          <div className="eb">THE LEOGIX FAMILY</div>
          <h2 className="text-[56px] leading-[1.05] font-medium tracking-[-0.03em]">
            One core. <em className="font-light italic">A family of products.</em>
          </h2>
          <p className="sub m-0">
            Each product does one job brilliantly, and they all think with the same Leogix brain.
          </p>
        </div>

        <svg viewBox="0 0 1440 1520" aria-hidden className="absolute top-0 left-0 h-[1520px] w-[1440px] overflow-visible">
          <defs>
            <linearGradient id="fg-trunk" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="430">
              <stop offset="0" style={{ stopColor: "var(--g1)" }} />
              <stop offset="1" style={{ stopColor: "var(--g1)" }} />
            </linearGradient>
            {BRANCHES.map((b, i) => (
              <linearGradient key={i} id={`fg-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1={CORE_Y} x2="0" y2={b.hy}>
                {/* product pipes fade from the core's colour; the "more coming" pipe is one solid colour */}
                <stop offset="0" style={{ stopColor: PRODUCTS[i] ? "var(--g1)" : MORE_C }} />
                <stop offset="1" style={{ stopColor: PRODUCTS[i]?.c ?? MORE_C }} />
              </linearGradient>
            ))}
            <filter id="fglow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
          </defs>
          <g data-pipe="">{pipe(TRUNK, "fg-trunk")}</g>
          {BRANCHES.map((b, i) => (
            <g key={i} data-pipe="">
              {pipe(b.d, `fg-${i}`)}
            </g>
          ))}
        </svg>

        {/* the core: the hub every pipe leaves from */}
        <div className="stop off" style={{ left: CORE.x, top: CORE.y, "--c": CORE.c } as CSSProperties}>
          <span className="w l">{CORE.left}</span>
          <span className="node">
            <img src={CORE.logo} alt="" />
          </span>
          <span className="w">{CORE.right}</span>
        </div>
        <div className={cn("desc off", CORE.desc.align === "right" && "r")} style={{ left: CORE.desc.x, top: CORE.desc.y }}>
          <p>{CORE.desc.text}</p>
        </div>

        {/* each product hangs from the end of its pipe and sways gently */}
        {PRODUCTS.map((s, i) => {
          const b = BRANCHES[i];
          const Node = s.href ? "a" : "span";
          return (
            <div
              key={s.right}
              className="pend off"
              style={{ left: b.hx, top: b.hy, "--c": s.c, "--sw": `${b.sway}s`, "--dl": `${b.delay}s` } as CSSProperties}
            >
              <div className="pend-swing">
                <span className="pend-string" />
                <div className="pend-card">
                  <Node
                    className="node"
                    {...(s.href
                    ? {
                        href: s.href,
                        "aria-label": `Open Leogix ${s.right.charAt(0)}${s.right.slice(1).toLowerCase()}`,
                        ...(s.newTab ? { target: "_blank", rel: "noopener" } : {}),
                      }
                    : {})}
                  >
                    <img src={s.logo} alt="" />
                  </Node>
                  <div className="pend-eb">{s.left}</div>
                  <div className="pend-name">{s.right}</div>
                  <p>{s.desc.text}</p>
                  {s.desc.tag && <span className={cn("tag", s.desc.tag === "soon" && "soon")}>{s.desc.tag === "live" ? "Live" : "Coming soon"}</span>}
                </div>
              </div>
            </div>
          );
        })}
        {(() => {
          const b = BRANCHES[PRODUCTS.length];
          return (
            <div
              className="pend pend-more off"
              style={{ left: b.hx, top: b.hy, "--c": MORE_C, "--sw": `${b.sway}s`, "--dl": `${b.delay}s` } as CSSProperties}
            >
              <div className="pend-swing">
                <span className="pend-string" />
                <div className="pend-card">
                  <span className="node">
                    <Icons.spark />
                  </span>
                  <div className="pend-eb">LEOGIX</div>
                  <div className="more">More coming…</div>
                  <p>New products are on the way, all running on the same core.</p>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </Stage>
  );
}
