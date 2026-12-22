/** Once the whole tree is drawn, Flow stays pinned for this much more scrolling (in screens) before the next section
 *  (Stats) starts sliding over it: two screens on desktop (Flow), one on phones (FlowMobile). */
export const FLOW_HOLD = { desktop: 2, phone: 1 };

/**
 * The home page pins the Flow stage (sticky in `.stack-pin`, page.tsx) while Stats slides over it, and Flow (desktop)
 * and FlowMobile (phones) draw their line as the page scrolls. The drawing must not stop when the stage pins:
 * - `unpinnedTop()` is where the stage's top would be on screen had it kept scrolling (its wrapper's top), so the
 *   drawing reads that instead of where the pinned stage is;
 * - `setHold(endAt, tip, reduce, hold)` lengthens the wrapper's spacer (--pin-hold, globals.css) by the pinned
 *   scrolling the drawing still needs, plus `hold` screens (FLOW_HOLD), so Stats only comes once the line is complete.
 *   `endAt` is how far below the stage's top (px, on screen) the drawing ends, and `tip` the screen height (fraction)
 *   its tip rides at.
 */
export function flowPin(stage: HTMLElement) {
  const wrap = stage.parentElement?.classList.contains("stack-pin") ? stage.parentElement : null;
  let margin = parseFloat(getComputedStyle(stage).marginTop) || 0;
  return {
    unpinnedTop: () => (wrap ? wrap.getBoundingClientRect().top + margin : stage.getBoundingClientRect().top),
    setHold: (endAt: number, tip: number, reduce: boolean, hold: number) => {
      if (!wrap) return;
      const cs = getComputedStyle(stage);
      margin = parseFloat(cs.marginTop) || 0;
      const pinTop = parseFloat(cs.top) || 0; // where it pins: its sticky top, in px
      const need = reduce ? 0 : Math.max(0, pinTop + endAt - innerHeight * tip) + innerHeight * hold;
      wrap.style.setProperty("--pin-hold", `${Math.round(need)}px`);
    },
  };
}
