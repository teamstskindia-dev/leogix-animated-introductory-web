"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { FLOW_STOPS } from "@/lib/content";
import { GRADIENT } from "@/lib/palette";
import { clamp, cn, onScrollResize, prefersReducedMotion } from "@/lib/utils";
import { FLOW_HOLD, flowPin } from "@/lib/flowPin";

/** Screen height (fraction) where the line's tip rides while you scroll. */
const TIP = 0.62;
/** Distance from an item's top to its node's centre (68px node). */
const NODE_C = 34;

/** Colour of the line's gradient at fraction f (0 = top, 1 = bottom). */
function lineColor(f: number) {
  const t = clamp(f) * (GRADIENT.length - 1);
  const i = Math.min(GRADIENT.length - 2, Math.floor(t));
  const k = t - i;
  const a = parseInt(GRADIENT[i].slice(1), 16);
  const b = parseInt(GRADIENT[i + 1].slice(1), 16);
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/**
 * The product family on phones: a vertical gradient line on the left that
 * draws itself as you scroll, a ring riding its tip, and each product
 * waking up as the line reaches its node.
 */
export default function FlowMobile() {
  const listRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const track = trackRef.current;
    if (!list || !track) return;
    const win = track.querySelector<HTMLElement>(".mline-win")!;
    const inner = track.querySelector<HTMLElement>(".mline-in")!;
    const head = track.querySelector<HTMLElement>(".mhead-ring")!;
    const items = Array.from(list.querySelectorAll<HTMLElement>(".mitem"));
    const more = list.querySelector<HTMLElement>(".mmore")!;
    const reduce = prefersReducedMotion();
    // the stage pins while Stats slides over it: the line goes on drawing as if it had kept scrolling, and the pin
    // lasts until the line has reached its end ("More coming…"), then a little more (lib/flowPin.ts)
    const stage = track.closest<HTMLElement>(".stage")!;
    const pin = flowPin(stage);
    let toTrack = 0; // the track's top below the stage's top, on screen (px)

    // The layout, measured only when it changes: reading it every frame, right after the writes in render(), would
    // force a layout each frame. len 0: this layout is hidden (desktop).
    let len = 0;
    let trackTop = 0;
    let nodeAt: number[] = []; // where the tip lights each item up, in list coordinates
    const measure = () => {
      len = track.offsetHeight;
      trackTop = track.offsetTop;
      nodeAt = items.map((it) => it.offsetTop + NODE_C - 6);
      if (!len) return;
      const t = track.getBoundingClientRect();
      toTrack = t.top - stage.getBoundingClientRect().top;
      pin.setHold(toTrack + t.height, TIP, reduce, FLOW_HOLD.phone);
    };

    let target = 0;
    let cur = -1;
    let raf = 0;

    const render = (f: number) => {
      // the line shows through a window that slides down over it: the window moves up by the hidden length and the
      // line inside moves back down by as much, so it stays put (transforms only: nothing is repainted)
      const hidden = (1 - f) * len;
      win.style.transform = `translateY(${-hidden}px)`;
      inner.style.transform = `translateY(${hidden}px)`;
      head.style.transform = `translateY(${f * len - 8.5}px)`;
      head.style.setProperty("--c", lineColor(f));
      head.style.opacity = f > 0.002 && f < 0.998 ? "1" : "0";
      const tip = trackTop + f * len;
      items.forEach((it, i) => it.classList.toggle("off", tip < nodeAt[i]));
      more.classList.toggle("off", f < 0.995);
    };

    const tick = () => {
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0008) cur = target;
      render(cur);
      raf = cur === target ? 0 : requestAnimationFrame(tick);
    };

    const upd = () => {
      if (!len) return; // desktop: this layout is hidden
      const r = track.getBoundingClientRect();
      target = reduce ? 1 : clamp((innerHeight * TIP - (pin.unpinnedTop() + toTrack)) / Math.max(1, r.height));
      if (cur < 0 || reduce) {
        cur = target;
        render(cur);
      } else if (!raf) raf = requestAnimationFrame(tick);
    };

    measure();
    // re-measure when the list changes size (fonts loading, rotating, switching between the phone and desktop layouts)
    const ro = new ResizeObserver(() => {
      measure();
      if (cur >= 0) render(cur);
      upd();
    });
    ro.observe(list);
    const off = onScrollResize(upd);
    return () => {
      off();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="m-only absolute inset-0 px-5">
      <div className="flex flex-col items-center pt-[84px] text-center">
        <div className="eb">THE LEOGIX FAMILY</div>
        <h2 className="mt-[14px] text-[36px] leading-[39px] font-medium tracking-[-0.03em]">
          One core. <em className="font-light italic">A family of</em>
          <br />
          <em className="font-light italic">products.</em>
        </h2>
        <p className="mt-[15px] max-w-[345px] text-[16px] leading-[25px] text-grey">
          Each product does one job brilliantly, and they all think with the same Leogix brain.
        </p>
      </div>

      <div ref={listRef} className="relative mt-[57px]">
        {/* the line: faint dotted path, glow and gradient line drawn by scroll, ring at the tip */}
        <div ref={trackRef} className="absolute top-[34px] bottom-[8px] left-0 w-[68px]" aria-hidden>
          <div className="mline-ghost inset-y-0" />
          <div className="mline-win">
            <div className="mline-in">
              <div className="mline-glow inset-y-0" />
              <div className="mline inset-y-0" />
            </div>
          </div>
          <div className="mhead-ring" />
        </div>

        <div className="flex flex-col gap-[58px]">
          {FLOW_STOPS.map((s) => {
            const Node = s.href ? "a" : "span";
            return (
              <div key={s.right} className="mitem off relative flex gap-4" style={{ "--c": s.c } as CSSProperties}>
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
                <div className="min-w-0 flex-1">
                  <div className="mhead">
                    <div className="pt-[7px] text-[13px] leading-[16px] font-semibold tracking-[0.14em] text-mute">{s.left}</div>
                    <div className="text-[44px] leading-[44px] font-extrabold tracking-[-0.02em] text-ink">{s.right}</div>
                  </div>
                  <div className="mdesc">
                    <p className="mt-4 text-[16px] leading-[24px] text-grey">{s.desc.text}</p>
                    {s.desc.tag && (
                      <span className={cn("tag mt-[7px]", s.desc.tag === "soon" && "soon")}>
                        {s.desc.tag === "live" ? "Live" : "Coming soon"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mmore off mt-[57px] pl-[84px] text-[24px] leading-[28.8px] font-light text-mute italic">More coming…</div>
      </div>
    </div>
  );
}
