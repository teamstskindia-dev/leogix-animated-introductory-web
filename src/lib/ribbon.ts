import { GRADIENT } from "./palette";
import { BlurBuffer, backingScale, type Ctx } from "./canvas";
import { clamp, isTouchDevice } from "./utils";

/* Five layered sine "silk" ribbons — logical canvas 2880×1120 (2× the 1440×560 box). */
export const RIBBON_W = 2880;
export const RIBBON_H = 1120;
const W = RIBBON_W;
const H = RIBBON_H;
const OMEGA = (2 * Math.PI) / 12; // 12s loop

type Layer = { base: number; amp: number; f: number; k1: number; k2: number; ph: number; a: number; blur: number; down: number };
/** The ribbons, back to front (lib/ribbonGL.ts draws the same ones on the GPU). k1 and k2 are whole numbers, so
 *  every ribbon repeats every 12 s. */
export const LAYERS: Layer[] = [
  // `down`: how much smaller the blur buffer is — softer layers can be blurred at lower resolution
  { base: 0.4, amp: 185, f: 1.65, k1: 1, k2: 1, ph: 0, a: 0.3, blur: 28, down: 4 },
  { base: 0.47, amp: 150, f: 2.35, k1: -1, k2: -1, ph: 2, a: 0.4, blur: 14, down: 4 },
  { base: 0.55, amp: 125, f: 1.55, k1: 2, k2: 1, ph: 4, a: 0.55, blur: 6, down: 2 },
  { base: 0.62, amp: 100, f: 2.9, k1: -1, k2: -2, ph: 1, a: 0.75, blur: 2, down: 2 },
  { base: 0.7, amp: 70, f: 2.05, k1: 1, k2: 1, ph: 3, a: 0.95, blur: 0, down: 1 },
];

/** The highest any ribbon (with its blur) ever reaches, in logical px from the top: above it there's nothing. */
export const CREST_TOP = Math.min(...LAYERS.map((L) => H * L.base - 1.35 * L.amp - 4 * L.blur)) - 8;

/** Of HeroPin's rise, the share each ribbon takes to come up: they don't go all at once but one after another, back
 *  to front, each well into its way before the next sets off, like the cars of a train pulling out (the front one,
 *  which covers the rest, last). */
const RISE_EACH = 0.6;
/** Each ribbon's own curve: off without a jolt, quickly up to speed, then a long ease-out as it settles (smoothstep
 *  of an ease-out). */
const glide = (p: number) => {
  const g = 1 - (1 - p) * (1 - p);
  return g * g * (3 - 2 * g);
};
/** How far ribbon `i` (of LAYERS, back to front) has come up, 0 → 1, at the hand-off's `rise`. */
export const layerRise = (i: number, rise: number) =>
  glide(clamp((rise - (i * (1 - RISE_EACH)) / (LAYERS.length - 1)) / RISE_EACH));

/** How tall (artboard px) the waves are at rest, worked out by their user (HeroRibbon); else their CSS height. */
export type WaveHeight = (cv: HTMLCanvasElement) => number;

const yAt = (L: Layer, x: number, t: number) => {
  const u = (x / W) * Math.PI * 2;
  return (
    H * L.base +
    Math.sin(u * L.f + t * OMEGA * L.k1 + L.ph) * L.amp +
    Math.sin(u * L.f * 2.3 - t * OMEGA * L.k2 + L.ph * 1.7) * L.amp * 0.35
  );
};

/** Gradient-filled ribbon body plus its soft white sheen (logical coordinates). */
function fillLayer(c: Ctx, L: Layer, t: number) {
  c.save();
  c.beginPath();
  c.moveTo(0, H + 40);
  for (let x = -24; x <= W + 24; x += 16) c.lineTo(x, yAt(L, x, t));
  c.lineTo(W + 24, H + 40);
  c.closePath();
  const g = c.createLinearGradient(0, 0, W, 0);
  GRADIENT.forEach((col, i) => g.addColorStop(i / 4, col));
  c.globalAlpha = L.a;
  c.fillStyle = g;
  c.fill();
  const sg = c.createLinearGradient(0, H * L.base - L.amp, 0, H);
  sg.addColorStop(0, "rgba(255,255,255,.55)");
  sg.addColorStop(0.18, "rgba(255,255,255,0)");
  sg.addColorStop(1, "rgba(255,255,255,.18)");
  c.globalAlpha = L.a * 0.9;
  c.fillStyle = sg;
  c.fill();
  c.restore();
}

/** Crisp bright edge line along the top of a ribbon. */
function strokeLayer(c: Ctx, L: Layer, i: number, t: number) {
  c.save();
  c.globalAlpha = 0.7 - i * 0.06;
  c.strokeStyle = "rgba(255,255,255,.85)";
  c.lineWidth = 2.4;
  c.beginPath();
  for (let x = -24; x <= W + 24; x += 16) {
    const yy = yAt(L, x, t);
    if (x > -24) c.lineTo(x, yy);
    else c.moveTo(x, yy);
  }
  c.stroke();
  c.restore();
}

/**
 * How many times taller the waves get once they have risen to fill the hero (HeroPin's hand-off), with a
 * little to spare so their top edge is out of sight: the hero's height over the waves' own, both in artboard px.
 */
export function fillScale(cv: HTMLCanvasElement) {
  const art = cv.offsetParent as HTMLElement | null; // the hero's artboard
  return art && cv.offsetHeight ? (art.offsetHeight / cv.offsetHeight) * 1.04 : 1;
}

/** The waves' pose as HeroPin's hand-off plays: `rise` 0 → 1 (steady in time: each drawing eases it its own way)
 *  brings them up from the bottom until they cover the hero (the WebGL drawing lifts them one by one, past its top,
 *  layerRise; this 2D one only stretches them all to its height), `alpha` fades them out. */
export type WavePose = (rise: number, alpha: number) => void;

/**
 * The ribbons on `cv` drawn with the 2D canvas: the fallback where there's no WebGL (lib/ribbonGL.ts). Done on the
 * CPU, so on phones it is redrawn only while the page rests (lib/useCanvasLoop.ts); HeroPin's rise stretches the
 * canvas with CSS.
 */
export function createRibbon(cv: HTMLCanvasElement, waveHeight?: WaveHeight) {
  const c = cv.getContext("2d")!;
  const bufs = LAYERS.map((L) => (L.blur ? new BlurBuffer(L.down) : null));
  let sx = 1; // backing px per logical px across…
  let sy = 1; // …and down: on touch screens as many more times as HeroPin stretches it, so it stays sharp then

  /** Match the backing store to on-screen pixels (call on mount and resize). */
  const resize = () => {
    if (waveHeight) cv.style.height = `${waveHeight(cv)}px`;
    sx = backingScale(cv, W);
    sy = sx * (isTouchDevice() ? clamp(fillScale(cv), 1, 2.5) : 1);
    cv.width = Math.round(W * sx);
    cv.height = Math.round(H * sy);
    // the blurred layers are drawn at the across scale both ways (so the blur stays round), then stretched down
    bufs.forEach((b) => b?.resize(cv.width, Math.round(H * sx), sx));
  };

  let hidden = false; // faded out by HeroPin: nothing to redraw

  const draw = (t: number) => {
    if (hidden) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    LAYERS.forEach((L, i) => {
      const buf = bufs[i];
      if (buf) {
        fillLayer(buf.begin(), L, t);
        buf.end(c, L.blur, sy / sx);
      } else {
        c.setTransform(sx, 0, 0, sy, 0, 0);
        fillLayer(c, L, t);
      }
      c.setTransform(sx, 0, 0, sy, 0, 0);
      strokeLayer(c, L, i, t);
    });
    c.setTransform(sx, 0, 0, sy, 0, 0);
    const fg = c.createLinearGradient(0, H * 0.78, 0, H);
    fg.addColorStop(0, "rgba(255,255,255,0)");
    fg.addColorStop(1, "rgba(255,255,255,.45)");
    c.fillStyle = fg;
    c.fillRect(0, H * 0.78, W, H * 0.22 + 40);
  };

  const pose: WavePose = (rise, alpha) => {
    cv.style.transform = rise ? `scaleY(${1 + glide(rise) * (fillScale(cv) - 1)})` : "";
    cv.style.opacity = alpha < 1 ? String(alpha) : "";
    hidden = alpha <= 0;
  };

  return { resize, draw, pose };
}
