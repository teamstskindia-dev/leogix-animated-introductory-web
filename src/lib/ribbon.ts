import { GRADIENT } from "./palette";
import { BlurBuffer, backingScale, type Ctx } from "./canvas";

/* Five layered sine "silk" ribbons — logical canvas 2880×1120 (2× the 1440×560 box). */
export const RIBBON_W = 2880;
export const RIBBON_H = 1120;
const W = RIBBON_W;
const H = RIBBON_H;
const OMEGA = (2 * Math.PI) / 12; // 12s loop

type Layer = { base: number; amp: number; f: number; k1: number; k2: number; ph: number; a: number; blur: number; down: number };
const LAYERS: Layer[] = [
  // `down`: how much smaller the blur buffer is — softer layers can be blurred at lower resolution
  { base: 0.4, amp: 150, f: 1.2, k1: 1, k2: 1, ph: 0, a: 0.3, blur: 28, down: 4 },
  { base: 0.47, amp: 120, f: 1.7, k1: -1, k2: -1, ph: 2, a: 0.4, blur: 14, down: 4 },
  { base: 0.55, amp: 100, f: 1.1, k1: 2, k2: 1, ph: 4, a: 0.55, blur: 6, down: 2 },
  { base: 0.62, amp: 80, f: 2.1, k1: -1, k2: -2, ph: 1, a: 0.75, blur: 2, down: 2 },
  { base: 0.7, amp: 55, f: 1.5, k1: 1, k2: 1, ph: 3, a: 0.95, blur: 0, down: 1 },
];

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

export function createRibbon(cv: HTMLCanvasElement) {
  const c = cv.getContext("2d")!;
  const bufs = LAYERS.map((L) => (L.blur ? new BlurBuffer(L.down) : null));
  let s = 1;

  /** Match the backing store to on-screen pixels (call on mount and resize). */
  const resize = (scale = backingScale(cv, W)) => {
    s = scale;
    cv.width = Math.round(W * s);
    cv.height = Math.round(H * s);
    bufs.forEach((b) => b?.resize(cv.width, cv.height, s));
  };

  const draw = (t: number) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    LAYERS.forEach((L, i) => {
      const buf = bufs[i];
      if (buf) {
        fillLayer(buf.begin(), L, t);
        buf.end(c, L.blur);
      } else {
        c.setTransform(s, 0, 0, s, 0, 0);
        fillLayer(c, L, t);
      }
      c.setTransform(s, 0, 0, s, 0, 0);
      strokeLayer(c, L, i, t);
    });
    c.setTransform(s, 0, 0, s, 0, 0);
    const fg = c.createLinearGradient(0, H * 0.78, 0, H);
    fg.addColorStop(0, "rgba(255,255,255,0)");
    fg.addColorStop(1, "rgba(255,255,255,.45)");
    c.fillStyle = fg;
    c.fillRect(0, H * 0.78, W, H * 0.22 + 40);
  };

  return { resize, draw };
}
