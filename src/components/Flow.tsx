"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Stage from "./Stage";
import FlowMobile from "./FlowMobile";
import { FLOW_PATH, FLOW_STOPS } from "@/lib/content";
import { clamp, cn, onScrollResize, prefersReducedMotion } from "@/lib/utils";

const HIDDEN = 1e5; // dash length that hides the path until it is measured

/** Screen height (fraction) where the rope tip rides while you scroll. */
const TIP = 0.62;

export default function Flow() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const headRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const line = lineRef.current;
    const glow = glowRef.current;
    const head = headRef.current;
    const stage = root?.closest<HTMLElement>(".stage");
    if (!root || !line || !glow || !head || !stage) return;

    const len = line.getTotalLength();
    [line, glow].forEach((p) => {
      p.style.strokeDasharray = String(len);
      p.style.strokeDashoffset = String(len);
    });

    const stops = Array.from(root.querySelectorAll<HTMLElement>(".stop"));
    const descs = Array.from(root.querySelectorAll<HTMLElement>(".desc"));
    const more = root.querySelector<HTMLElement>(".more")!;

    // keep each node exactly on its path point: shift the row by half the word-width difference
    const centre = () =>
      stops.forEach((st) => {
        const [l, r] = Array.from(st.querySelectorAll<HTMLElement>(".w"));
        const dx = (r.offsetWidth - l.offsetWidth) / 2;
        st.style.transform = `translate(calc(-50% + ${dx}px),-50%)`;
      });

    // distance along the path where each stop sits
    const at = FLOW_STOPS.map(({ x, y }) => {
      let best = 0;
      let bd = Infinity;
      for (let s = 0; s <= len; s += 4) {
        const p = line.getPointAtLength(s);
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bd) {
          bd = d;
          best = s;
        }
      }
      return best;
    });

    // scroll → rope length. Anchors pin the tip to each product node exactly when that
    // node reaches the TIP line on screen; in between (loops included) it grows linearly.
    const start = line.getPointAtLength(0).y;
    const finish = line.getPointAtLength(len).y;
    const anchors: Array<[number, number]> = [[start, 0], ...FLOW_STOPS.map((s, i): [number, number] => [s.y, at[i]]), [finish, len]];
    const lengthAt = (y: number) => {
      if (y <= anchors[0][0]) return 0;
      for (let i = 1; i < anchors.length; i++) {
        const [y1, l1] = anchors[i];
        if (y <= y1) {
          const [y0, l0] = anchors[i - 1];
          return l0 + ((y - y0) / (y1 - y0)) * (l1 - l0);
        }
      }
      return len;
    };

    const reduce = prefersReducedMotion();
    let target = 0;
    let cur = -1;
    let raf = 0;

    const render = (L: number) => {
      [line, glow].forEach((e) => (e.style.strokeDashoffset = String(len - L)));
      // small ring riding the tip of the rope
      const pt = line.getPointAtLength(Math.max(0.1, L));
      head.setAttribute("cx", String(pt.x));
      head.setAttribute("cy", String(pt.y));
      head.style.opacity = L > 0.5 && L < len - 0.5 ? "1" : "0";
      stops.forEach((st, i) => st.classList.toggle("off", L < at[i] - 6));
      descs.forEach((d, i) => d.classList.toggle("off", L < at[i] - 6));
      more.classList.toggle("off", L < len - 2);
    };

    // ease the rope toward the scroll target every frame
    const tick = () => {
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.4) cur = target;
      render(cur);
      raf = cur === target ? 0 : requestAnimationFrame(tick);
    };

    let wasHidden = false;
    const upd = () => {
      // phones use FlowMobile; this desktop rope is display:none there
      if (!root.offsetParent) return void (wasHidden = true);
      if (wasHidden) {
        wasHidden = false;
        centre(); // fonts/widths were unmeasurable while hidden
      }
      const r = stage.getBoundingClientRect();
      const k = r.width / 1440;
      target = reduce ? len : clamp(lengthAt((innerHeight * TIP - r.top) / k), 0, len);
      if (cur < 0 || reduce) {
        cur = target;
        render(cur);
      } else if (!raf) raf = requestAnimationFrame(tick);
    };

    centre();
    let alive = true;
    document.fonts?.ready.then(() => {
      if (!alive) return;
      centre();
      upd();
    });
    const off = onScrollResize(upd);
    return () => {
      alive = false;
      off();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <Stage h={2160} mh={1287} id="flowStage" artClassName="flow-art">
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

        <svg viewBox="0 0 1440 2160" aria-hidden className="absolute top-0 left-0 h-[2160px] w-[1440px] overflow-visible">
          <defs>
            <linearGradient id="fg" gradientUnits="userSpaceOnUse" x1="0" y1="380" x2="0" y2="2000">
              <stop offset="0" style={{ stopColor: "var(--g1)" }} />
              <stop offset=".25" style={{ stopColor: "var(--g2)" }} />
              <stop offset=".5" style={{ stopColor: "var(--g3)" }} />
              <stop offset=".75" style={{ stopColor: "var(--g4)" }} />
              <stop offset="1" style={{ stopColor: "var(--g5)" }} />
            </linearGradient>
            <filter id="fglow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
          </defs>
          <path d={FLOW_PATH} fill="none" style={{ stroke: "var(--g3)" }} strokeOpacity=".12" strokeWidth="2.5" strokeDasharray="2 10" strokeLinecap="round" />
          <path
            ref={glowRef}
            d={FLOW_PATH}
            fill="none"
            stroke="url(#fg)"
            strokeOpacity=".35"
            strokeWidth="12"
            strokeLinecap="round"
            filter="url(#fglow)"
            style={{ strokeDasharray: HIDDEN, strokeDashoffset: HIDDEN }}
          />
          <path
            ref={lineRef}
            d={FLOW_PATH}
            fill="none"
            stroke="url(#fg)"
            strokeWidth="3.5"
            strokeLinecap="round"
            style={{ strokeDasharray: HIDDEN, strokeDashoffset: HIDDEN }}
          />
          <circle ref={headRef} r="7" cx="720" cy="300" fill="#fff" stroke="url(#fg)" strokeWidth="3" style={{ opacity: 0 }} />
        </svg>

        {FLOW_STOPS.map((s) => (
          <div key={s.right} className="stop off" style={{ left: s.x, top: s.y, "--c": s.c } as CSSProperties}>
            <span className="w l">{s.left}</span>
            {s.href ? (
              <a className="node" href={s.href} aria-label={`Open Leogix ${s.right.charAt(0)}${s.right.slice(1).toLowerCase()}`}>
                <img src={s.logo} alt="" />
              </a>
            ) : (
              <span className="node">
                <img src={s.logo} alt="" />
              </span>
            )}
            <span className="w">{s.right}</span>
          </div>
        ))}
        {FLOW_STOPS.map(({ desc, right }) => (
          <div key={right} className={cn("desc off", desc.align === "right" && "r")} style={{ left: desc.x, top: desc.y }}>
            <p>{desc.text}</p>
            {desc.tag && <span className={cn("tag", desc.tag === "soon" && "soon")}>{desc.tag === "live" ? "Live" : "Coming soon"}</span>}
          </div>
        ))}
        <div className="more off" style={{ left: 930, top: 2010 }}>
          More coming…
        </div>
      </div>
    </Stage>
  );
}
