import { GRADIENT } from "./palette";
import { BlurBuffer, backingScale, type Ctx } from "./canvas";

/* Seven bending silk bands sweeping up the dark "1 mind" card — logical canvas 840×1248. */
export const SILK_W = 840;
export const SILK_H = 1248;
const W = SILK_W;
const H = SILK_H;
const BANDS = 7;
const blurOf = (i: number) => (i < 3 ? 10 - i * 3 : 0);

function band(c: Ctx, i: number, t: number) {
  const off = i * 30 - 60;
  const bend = Math.sin(t * 0.35 + i * 0.6) * 40;
  return { off, bend, top: () => c.bezierCurveTo(W * 0.25 + off + bend, H * 0.55, W * 0.95, H * 0.6 - off * 0.6, W + 40, H * 0.08 + off * 0.4) };
}

function fillBand(c: Ctx, i: number, t: number) {
  const { off, bend, top } = band(c, i, t);
  const g = c.createLinearGradient(0, H, W, 0);
  GRADIENT.forEach((col, j) => g.addColorStop(j / 4, col));
  c.save();
  c.globalAlpha = 0.16 + i * 0.09;
  c.beginPath();
  c.moveTo(W * 0.15 + off, H + 20);
  top();
  c.lineTo(W + 40, H * 0.08 + off * 0.4 + 260);
  c.bezierCurveTo(W * 0.9, H * 0.78 - off * 0.6, W * 0.5 + off + bend, H * 0.7, W * 0.55 + off, H + 20);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  c.restore();
}

function strokeBand(c: Ctx, i: number, t: number) {
  const { off, top } = band(c, i, t);
  c.save();
  c.globalAlpha = 0.5;
  c.strokeStyle = "rgba(255,255,255,.6)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(W * 0.15 + off, H + 20);
  top();
  c.stroke();
  c.restore();
}

export function createSilk(cv: HTMLCanvasElement) {
  const c = cv.getContext("2d")!;
  const bufs = Array.from({ length: BANDS }, (_, i) => (blurOf(i) ? new BlurBuffer(2) : null));
  let sx = 1;
  let sy = 1;

  const resize = () => {
    sx = backingScale(cv, W);
    const h = cv.getBoundingClientRect().height * Math.min(window.devicePixelRatio || 1, 2);
    sy = Math.min(1, Math.max(0.05, h / H));
    cv.width = Math.round(W * sx);
    cv.height = Math.round(H * sy);
    // buffers use the x scale; the card's aspect is within 1% of the logical one
    bufs.forEach((b) => b?.resize(cv.width, cv.height, sx));
  };

  const draw = (t: number) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < BANDS; i++) {
      const buf = bufs[i];
      if (buf) {
        const bx = buf.begin();
        bx.scale(1, sy / sx);
        fillBand(bx, i, t);
        buf.end(c, blurOf(i));
      } else {
        c.setTransform(sx, 0, 0, sy, 0, 0);
        fillBand(c, i, t);
      }
      c.setTransform(sx, 0, 0, sy, 0, 0);
      strokeBand(c, i, t);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const v = c.createLinearGradient(0, 0, 0, cv.height);
    v.addColorStop(0, "rgba(20,17,28,.85)");
    v.addColorStop(0.35, "rgba(20,17,28,.1)");
    v.addColorStop(1, "rgba(20,17,28,.35)");
    c.fillStyle = v;
    c.fillRect(0, 0, cv.width, cv.height);
  };

  return { resize, draw };
}
