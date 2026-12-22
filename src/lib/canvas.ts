/**
 * Canvas helpers for the animated backgrounds.
 *
 * The original draws every frame on a fixed 2× canvas and blurs each layer at
 * full size with `ctx.filter` — on integrated GPUs that costs ~80ms a frame and
 * makes scrolling stutter. These helpers keep the exact look but:
 *   1. size the backing store to the pixels actually on screen, and
 *   2. blur soft layers inside a small offscreen buffer, then scale them up
 *      (a blurred image upscales without visible loss).
 */

export type Ctx = CanvasRenderingContext2D;

/** Device pixels per CSS pixel the canvases are drawn at: at most 2. */
export function canvasDpr() {
  return Math.min(window.devicePixelRatio || 1, 2);
}

/** Backing-store scale (device px per logical px), capped at the logical 2× size. */
export function backingScale(cv: HTMLCanvasElement, logicalW: number) {
  const w = cv.getBoundingClientRect().width;
  return Math.min(1, Math.max(0.05, (w * canvasDpr()) / logicalW));
}

/** Small offscreen buffer pair: draw shapes into `a`, get them blurred in `b`. */
export class BlurBuffer {
  private a = document.createElement("canvas");
  private b = document.createElement("canvas");
  private ax = this.a.getContext("2d")!;
  private bx = this.b.getContext("2d")!;
  /** logical → buffer px */
  scale = 1;

  /** @param down how many times smaller than the visible canvas this buffer is */
  constructor(private down: number) {}

  resize(targetW: number, targetH: number, backing: number) {
    this.a.width = this.b.width = Math.max(1, Math.ceil(targetW / this.down));
    this.a.height = this.b.height = Math.max(1, Math.ceil(targetH / this.down));
    this.scale = backing / this.down;
  }

  /** Clear the buffer and return its context, transformed to logical coordinates. */
  begin(): Ctx {
    const x = this.ax;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, this.a.width, this.a.height);
    x.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    return x;
  }

  /** Blur what was drawn (radius in logical px) and paint it over the full target canvas, `yStretch` times taller
   *  (for a target with more rows than columns per logical px: the blur stays round, and blurred, it stretches
   *  without visible loss). */
  end(target: Ctx, blurLogical: number, yStretch = 1) {
    const x = this.bx;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, this.b.width, this.b.height);
    x.filter = `blur(${blurLogical * this.scale}px)`;
    x.drawImage(this.a, 0, 0);
    x.filter = "none";
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.imageSmoothingQuality = "high";
    target.drawImage(this.b, 0, 0, this.b.width * this.down, this.b.height * this.down * yStretch);
    target.restore();
  }
}
