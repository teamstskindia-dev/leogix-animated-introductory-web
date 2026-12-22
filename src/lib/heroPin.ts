import type { WavePose } from "./ribbon";
import { clamp } from "./utils";

/**
 * Progress through the pinned hero → About hand-off (`.hero-pin` in page.tsx), each value 0 → 1:
 *   rise: the waves surge up until they cover the hero   } played by HeroPin on its own, in place, when the page
 *   fade: the waves dissolve and About appears there     } is scrolled off the top (setHandoff), not by scrolling
 *   read: About's statement lights up word by word        } then scrolling on, over the `[data-phase]` spacers,
 *   stack: About stays pinned while Flow slides over it   } from the top of the page
 */
export type PinPhases = { rise: number; fade: number; read: number; stack: number };

/** The rise's share of the hand-off (the rest is the fade): the waves come up one after another, unhurried, so it
 *  takes a while (with HeroPin's 2.6 s: 1.8 s up, 0.8 s fading). */
const RISE_SHARE = 9 / 13;

/** Every hand-off's progress, 0 (the hero) → 1 (About in its place), as HeroPin plays it. */
const handoffs = new WeakMap<Element, number>();
/** Fired on the window whenever a hand-off moves, for whatever follows it (the Dock) without any scrolling. */
export const HANDOFF_EVENT = "leogix:handoff";
export function setHandoff(wrap: Element, p: number) {
  handoffs.set(wrap, p);
  window.dispatchEvent(new Event(HANDOFF_EVENT));
}

const phaseLen = (wrap: Element, n: string) => wrap.querySelector<HTMLElement>(`[data-phase="${n}"]`)?.offsetHeight ?? 0;

export function heroPinPhases(wrap: Element): PinPhases {
  const p = handoffs.get(wrap) ?? 0;
  const [r3, r4] = [phaseLen(wrap, "read"), phaseLen(wrap, "stack")];
  // scroll since the hero pinned: it pins at once (globals.css), so since the top of the page
  const s = -wrap.getBoundingClientRect().top;
  const at = (from: number, n: number) => (n ? clamp((s - from) / n) : s >= from ? 1 : 0);
  return { rise: clamp(p / RISE_SHARE), fade: clamp((p - RISE_SHARE) / (1 - RISE_SHARE)), read: at(0, r3), stack: at(r3, r4) };
}

/** 0→1 eased in and out. */
export const smooth = (p: number) => p * p * (3 - 2 * p);

/** How each hero canvas applies the waves' pose, as its drawing does it (HeroRibbon hands it over). */
const poses = new WeakMap<HTMLCanvasElement, WavePose>();
export const setWavePose = (cv: HTMLCanvasElement, pose: WavePose) => poses.set(cv, pose);
/** Pose the hero's waves as the hand-off plays (HeroPin): see WavePose. */
export const poseWaves = (cv: HTMLCanvasElement, rise: number, alpha: number) => poses.get(cv)?.(rise, alpha);
