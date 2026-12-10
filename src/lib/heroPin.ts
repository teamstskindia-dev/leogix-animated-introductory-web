import { clamp } from "./utils";

/**
 * Scroll progress through the pinned hero → About hand-off (`.hero-pin` in
 * page.tsx). Once the hero is pinned, three stretches of scrolling follow, each
 * as long as its `[data-phase]` spacer:
 *   rise: the waves grow up until they fill the hero
 *   fade: the waves dissolve and About materialises in their place
 *   read: About's statement lights up word by word
 *   stack: About stays pinned while the next section (Flow) slides up over it
 * Each value runs 0 → 1.
 */
export type PinPhases = { rise: number; fade: number; read: number; stack: number };

export function heroPinPhases(wrap: Element): PinPhases {
  const hero = wrap.firstElementChild as HTMLElement;
  const len = (n: string) => wrap.querySelector<HTMLElement>(`[data-phase="${n}"]`)?.offsetHeight ?? 0;
  const [r1, r2, r3, r4] = [len("rise"), len("fade"), len("read"), len("stack")];
  // scroll since the hero's bottom met the screen's bottom (that's when it pins)
  const s = -wrap.getBoundingClientRect().top - Math.max(0, hero.getBoundingClientRect().height - innerHeight);
  const at = (from: number, n: number) => (n ? clamp((s - from) / n) : s >= from ? 1 : 0);
  return { rise: at(0, r1), fade: at(r1, r2), read: at(r1 + r2, r3), stack: at(r1 + r2 + r3, r4) };
}

/** 0→1 eased in and out. */
export const smooth = (p: number) => p * p * (3 - 2 * p);
