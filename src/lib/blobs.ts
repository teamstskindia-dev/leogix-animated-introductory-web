/**
 * Motion for the CTA colour blobs (End.tsx). Each blob steers toward a target, like a boid:
 *   1. crossing: the four warm blobs start in the corners and each heads for the opposite corner, so they
 *      cross diagonally through the middle (the pairs set off a moment apart so they don't all meet at once)
 *   2. once a blob has reached its opposite corner, it wanders from there: it picks a random spot far from
 *      where it is and steers for it, choosing the next spot before it arrives, so it never stops
 *   always: warm blobs push each other away when they get close, so they never travel merged together
 * Positions are fractions of the card (0..1); distances are measured in pixels so the card's shape is
 * respected. Order matches the CSS: yellow, coral, pink, purple, blue.
 */

type Vec = { x: number; y: number };
type Blob = { p: Vec; v: Vec; target: Vec; warm: boolean; delay: number; crossing: boolean };

/** Starting corners; each warm blob first heads for the opposite one. Blue starts in the middle. */
const START: Vec[] = [
  { x: 0.12, y: 0.2 }, // yellow: top left → bottom right
  { x: 0.88, y: 0.8 }, // coral: bottom right → top left
  { x: 0.88, y: 0.2 }, // pink: top right → bottom left
  { x: 0.12, y: 0.8 }, // purple: bottom left → top right
  { x: 0.5, y: 0.5 }, // blue
];
/** Seconds each blob waits before setting off (the two diagonals cross at different moments). */
const DELAY = [0, 0.2, 1.6, 1.8, 0];

const BOUNDS = { x0: 0.06, x1: 0.94, y0: 0.1, y1: 0.9 };
const SPEED = 0.17; // cruising speed, × the card's diagonal per second
const MIN_SPEED = 0.45; // never slower than this × SPEED
const TURN = 1.6; // how quickly a blob turns toward its target
const ARRIVED = 0.04; // a crossing blob has reached its corner within this (× diagonal)
const CROSS_MAX_SECONDS = 14; // safety net: wander anyway if a crossing takes longer than this
const SEP_INTRO = 0.12; // warm blobs keep this far apart (× diagonal) while crossing: they pass side by side
const SEP = 0.32; // …and this far apart afterwards
const SEP_FORCE = 7;
/** The push apart is turned this far (radians) so blobs meeting head-on swerve past each other. */
const SWERVE = 0.6;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function createBlobField() {
  const blobs: Blob[] = START.map((s, i) => ({
    p: { ...s },
    v: { x: 0, y: 0 },
    target: { x: 1 - s.x, y: 1 - s.y }, // blue (in the middle) just picks its own spot on the first frame
    warm: i < 4,
    delay: DELAY[i],
    crossing: i < 4,
  }));
  let t = 0;

  /**
   * A random spot inside the bounds, far from where the blob is and from where the other warm blobs are
   * and are heading (fractions; W/H give the card's shape).
   */
  function randomSpot(from: Vec, W: number, H: number, self?: Blob): Vec {
    const dist = (a: Vec, b: Vec) => Math.hypot((a.x - b.x) * W, (a.y - b.y) * H);
    const others = self?.warm ? blobs.filter((o) => o !== self && o.warm) : [];
    let best = from;
    let bestScore = -Infinity;
    for (let k = 0; k < 12; k++) {
      const c = { x: rand(BOUNDS.x0, BOUNDS.x1), y: rand(BOUNDS.y0, BOUNDS.y1) };
      const away = others.length ? Math.min(...others.flatMap((o) => [dist(c, o.p), dist(c, o.target)])) : 0;
      const score = Math.min(dist(c, from), 0.5 * Math.hypot(W, H)) + 1.5 * away;
      if (score > bestScore) [best, bestScore] = [c, score];
    }
    return best;
  }

  /** Advance the simulation by dt seconds on a W×H pixel card. */
  function step(dt: number, W: number, H: number) {
    t += dt;
    const D = Math.hypot(W, H);
    const speed = SPEED * D;
    const anyCrossing = blobs.some((b) => b.crossing);

    for (const b of blobs) {
      if (t < b.delay) continue;
      // in pixels
      const px = b.p.x * W;
      const py = b.p.y * H;
      const tx = b.target.x * W - px;
      const ty = b.target.y * H - py;
      const td = Math.hypot(tx, ty) || 1;

      if (b.crossing) {
        // reached the opposite corner: start wandering from here
        if (td < ARRIVED * D || t > CROSS_MAX_SECONDS) {
          b.crossing = false;
          b.target = randomSpot(b.p, W, H, b);
        }
      } else if (td < 0.12 * D) {
        b.target = randomSpot(b.p, W, H, b); // picked before arriving, so it never stops
      }

      // steer toward the target
      let ax = ((tx / td) * speed - b.v.x) * TURN;
      let ay = ((ty / td) * speed - b.v.y) * TURN;

      // keep the warm colours apart (closer while crossing, so they can pass side by side)
      const sep = (anyCrossing ? SEP_INTRO : SEP) * D;
      if (b.warm) {
        for (const o of blobs) {
          if (o === b || !o.warm) continue;
          const dx = px - o.p.x * W;
          const dy = py - o.p.y * H;
          const d = Math.hypot(dx, dy) || 0.001;
          if (d < sep) {
            // gentler while crossing, so the paths stay close to the diagonals
            const f = ((sep - d) / sep) * speed * SEP_FORCE * (anyCrossing ? 0.5 : 1);
            const ux = dx / d;
            const uy = dy / d;
            ax += (ux * Math.cos(SWERVE) - uy * Math.sin(SWERVE)) * f;
            ay += (ux * Math.sin(SWERVE) + uy * Math.cos(SWERVE)) * f;
          }
        }
      }

      // soft walls
      const wall = speed * 4;
      if (b.p.x < BOUNDS.x0) ax += wall * (BOUNDS.x0 - b.p.x) * 10;
      if (b.p.x > BOUNDS.x1) ax -= wall * (b.p.x - BOUNDS.x1) * 10;
      if (b.p.y < BOUNDS.y0) ay += wall * (BOUNDS.y0 - b.p.y) * 10;
      if (b.p.y > BOUNDS.y1) ay -= wall * (b.p.y - BOUNDS.y1) * 10;

      b.v.x += ax * dt;
      b.v.y += ay * dt;
      // never faster than a bit over cruising speed, never (almost) still
      const s = Math.hypot(b.v.x, b.v.y);
      const max = speed * 1.25;
      const min = speed * MIN_SPEED;
      if (s > max) {
        b.v.x *= max / s;
        b.v.y *= max / s;
      } else if (s < min && t > b.delay + 0.8 && !(b.crossing && td < 0.2 * D)) {
        const k = min / (s || 1);
        b.v.x = s ? b.v.x * k : (tx / td) * min;
        b.v.y = s ? b.v.y * k : (ty / td) * min;
      }
      b.p.x += (b.v.x * dt) / W;
      b.p.y += (b.v.y * dt) / H;
    }

  }

  return { blobs, step };
}
