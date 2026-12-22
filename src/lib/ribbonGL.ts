import { GRADIENT } from "./palette";
import { LAYERS, RIBBON_H, RIBBON_W, layerRise, type WaveHeight, type WavePose } from "./ribbon";
import { isTouchDevice, prefersReducedMotion } from "./utils";

/*
 * The hero's ribbons (lib/ribbon.ts) drawn on the GPU: one fragment shader works out every pixel from the same
 * five sine waves, so a frame costs the main thread almost nothing and it runs at full frame rate and full pixel
 * density, also on phones (the 2D canvas, done on the CPU in Safari, couldn't keep up there). Each ribbon, as in
 * the 2D drawing: its body (the gradient across), a white sheen down from its crest, blurred (a soft edge as wide
 * as the 2D blur) except the front one, then a white line along its crest; last, a white fade at the bottom.
 *
 * HeroPin's rise (the waves surge up until they cover the whole hero) and fade are drawn into the frame too, rather than
 * done with a CSS transform and opacity on the canvas: iOS Safari doesn't keep a WebGL canvas's CSS changes in step
 * with its new frames (https://bugs.webkit.org/show_bug.cgi?id=172969), and the waves jittered and flickered as the
 * page scrolled. So the canvas spans the whole hero, and the waves fill its bottom part until they rise.
 */

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uX;      // across: the logical x at the buffer's left edge, and logical px per buffer px
uniform vec2 uL[5];   // down, per ribbon (each rises in its turn): the logical y at the buffer's bottom edge and
                      // logical px per buffer row
uniform vec2 uM[5];   // per ribbon: its height and how many waves it has, as times their usual (HeroPin's hand-off
                      // played back: each bounces as it comes down)
uniform float uRest;  // logical px per buffer row at rest (the white fade stays there)
uniform float uTop;   // above this buffer row no ribbon reaches: nothing at all
uniform float uAlpha; // the waves' opacity (HeroPin fades them out)
uniform float uT;     // seconds into the 12 s loop
uniform vec3 uG[5];   // the gradient's colours, left to right
uniform vec4 uA[5];   // per ribbon: base, amp, f, k1
uniform vec4 uB[5];   // per ribbon: k2, ph, alpha, blur
const float W = ${RIBBON_W}.0;
const float H = ${RIBBON_H}.0;
const float PI = 3.14159265;
const float TAU = 6.28318531;
const float OMEGA = TAU / 12.0;

vec3 grad(float x) {
  float p = clamp(x / W, 0.0, 1.0) * 4.0;
  if (p < 1.0) return mix(uG[0], uG[1], p);
  if (p < 2.0) return mix(uG[1], uG[2], p - 1.0);
  if (p < 3.0) return mix(uG[2], uG[3], p - 2.0);
  return mix(uG[3], uG[4], p - 3.0);
}

void main() {
  if (gl_FragCoord.y > uTop) {
    gl_FragColor = vec4(0.0);
    return;
  }
  float x = uX.x + gl_FragCoord.x * uX.y;
  float u = x / W * TAU;
  float v = u - PI; // more waves squeeze in about the middle (where phones look), the rest staying in place
  vec3 body = grad(x);
  vec4 c = vec4(0.0); // premultiplied
  for (int i = 0; i < 5; i++) {
    vec4 A = uA[i];
    vec4 B = uB[i];
    // at rest the ribbon stands on the canvas's bottom edge; rising, it lifts and stretches (past its bottom edge,
    // y > H, its body goes on down)
    vec2 L = uL[i];
    float y = L.x - gl_FragCoord.y * L.y;
    float amp = A.y * uM[i].x;
    float f = A.z * uM[i].y;
    if (y < H * A.x - 1.35 * amp - 4.0 * B.w - 8.0) continue; // above this ribbon: it adds nothing here
    float p1 = v * f + PI * A.z + uT * OMEGA * A.w + B.y;
    float p2 = (v * f + PI * A.z) * 2.3 - uT * OMEGA * B.x + B.y * 1.7;
    float yc = H * A.x + sin(p1) * amp + sin(p2) * amp * 0.35;
    float dydx = (cos(p1) + cos(p2) * 0.805) * amp * f * TAU / W;
    float ny = inversesqrt(1.0 + dydx * dydx);
    float d = (y - yc) * ny; // distance below the crest, across it
    float aa = abs(dydx) * ny * uX.y + ny * L.y; // one pixel, across the crest
    // a blur of standard deviation B.w softens the edge into the normal curve's CDF (a logistic fits it)
    float cov = B.w > 0.0 ? 1.0 / (1.0 + exp(-1.702 * d / B.w)) : clamp(d / aa + 0.5, 0.0, 1.0);
    float top = H * A.x - amp;
    float g = clamp((y - top) / (H - top), 0.0, 1.0);
    float sh = g < 0.18 ? 0.55 * (1.0 - g / 0.18) : 0.18 * (g - 0.18) / 0.82;
    float s = B.z * 0.9 * sh;
    vec4 lay = vec4(body * B.z * (1.0 - s) + vec3(s), s + B.z * (1.0 - s)) * cov;
    c = lay + c * (1.0 - lay.a);
    float crest = 0.85 * (0.7 - 0.06 * float(i)) * clamp((1.2 - abs(d)) / aa + 0.5, 0.0, 1.0);
    c = vec4(crest) + c * (1.0 - crest);
  }
  // the white fade stays at the bottom of the hero, where it is at rest
  float yRest = H - gl_FragCoord.y * uRest;
  float fade = 0.45 * clamp((yRest - H * 0.78) / (H * 0.22), 0.0, 1.0);
  gl_FragColor = (vec4(fade) + c * (1.0 - fade)) * uAlpha;
}`;

/** Risen all the way, the waves are this much taller than at rest (3×), besides lifted: they grow as they rise. */
const RISE_STRETCH = 2;
/** Where the waves cover everything above their bottom edge, as a share of their height: below the front
 *  ribbon's lowest trough (every other ribbon is above it). Risen, this clears the top of the hero. */
const FRONT = LAYERS[LAYERS.length - 1];
const COVER = (RIBBON_H - (RIBBON_H * FRONT.base + 1.35 * FRONT.amp)) / RIBBON_H;
/** Coming back down (HeroPin's hand-off played back), each wave bounces on its own, the moment it is down (they come
 *  down one after another), unhurried: up until its crest is BOUNCE_TO of the way up the hero, then about half as
 *  high, then half again, then it settles. Each bounce: its height (`up`, a share of the first) and how long it takes
 *  (`s`, seconds), eased in and out at both ends, so it never jolts. Up there a wave also has a few more waves, and
 *  taller ones: SWELL more than its usual at the top of the first bounce. */
const BOUNCE = [
  { up: 1, s: 1.3 },
  { up: 0.45, s: 1 },
  { up: 0.2, s: 0.8 },
];
const BOUNCE_TO = 0.4;
const SWELL = 0.35;
const BOUNCE_S = BOUNCE.reduce((n, b) => n + b.s, 0);
/** How high a wave is `dt` s after it came down, as a share of its first bounce (0: down, at rest). */
const bounce = (dt: number) => {
  for (const { up, s } of BOUNCE) {
    if (dt < s) return up * Math.sin((Math.PI * Math.max(0, dt)) / s) ** 2;
    dt -= s;
  }
  return 0;
};
/** Each ribbon's crest at rest (its waves' tops, on average), as a share of the waves' height from the bottom. */
const CRESTS = LAYERS.map((L) => (RIBBON_H - (RIBBON_H * L.base - L.amp)) / RIBBON_H);

/** Drawing-buffer pixels at most (the shader's cost per frame; the part above the waves is nearly free): phones get
 *  their full density on the part shown. */
const MAX_PX = { touch: 3.4e6, other: 5e6 };

function build(gl: WebGLRenderingContext) {
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = shader(gl.VERTEX_SHADER, VERT);
  const fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

/** Whether this browser can draw the ribbons on the GPU, tried once on a spare canvas (a canvas that got a WebGL
 *  context can't fall back to 2D any more). */
let supported: boolean | undefined;
function canUseGL() {
  if (supported === undefined) {
    const gl = document.createElement("canvas").getContext("webgl");
    supported = !!gl && !!build(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return supported;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** The ribbons on `cv` with WebGL, or null where it isn't available (use lib/ribbon.ts's 2D drawing then). */
export function createRibbonGL(cv: HTMLCanvasElement, waveHeight?: WaveHeight) {
  if (!canUseGL()) return null;
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const reduce = prefersReducedMotion();

  let uX: WebGLUniformLocation | null = null;
  let uL: WebGLUniformLocation | null = null;
  let uM: WebGLUniformLocation | null = null;
  let uRest: WebGLUniformLocation | null = null;
  let uTop: WebGLUniformLocation | null = null;
  let uAlpha: WebGLUniformLocation | null = null;
  let uT: WebGLUniformLocation | null = null;
  const setup = () => {
    const prog = build(gl);
    if (!prog) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one triangle covers it
    const p = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    gl.uniform3fv(u("uG"), new Float32Array(GRADIENT.flatMap(rgb)));
    gl.uniform4fv(u("uA"), new Float32Array(LAYERS.flatMap((L) => [L.base, L.amp, L.f, L.k1])));
    gl.uniform4fv(u("uB"), new Float32Array(LAYERS.flatMap((L) => [L.k2, L.ph, L.a, L.blur])));
    uX = u("uX");
    uL = u("uL");
    uM = u("uM");
    uRest = u("uRest");
    uTop = u("uTop");
    uAlpha = u("uAlpha");
    uT = u("uT");
  };
  setup();

  let x0 = 0; // logical x at the buffer's left edge
  let pxX = 1; // logical px per buffer px, across
  let restPy = 1; // logical px per buffer row while the waves haven't risen
  let waveH = 1; // their height at rest (artboard px)
  let lift = 0; // how far up (artboard px) they go once they have risen all the way
  let hop = LAYERS.map(() => 0); // how far up (artboard px) each one's first bounce takes it
  let rise = 0;
  let alpha = 1;
  let lastT = 0;
  let shownAlpha = -1; // the opacity of the frame on the canvas
  const ys = new Float32Array(LAYERS.length * 2); // uL
  const ms = new Float32Array(LAYERS.length * 2); // uM
  // each wave's bounce: when it came down (a draw's time, s; -1: not bouncing), and whether it just has (pose saw
  // it, the next draw starts its bounce)
  const downAt = LAYERS.map(() => -1);
  const justDown = LAYERS.map(() => false);

  /** Size the element and its drawing buffer (call on mount and resize). */
  const resize = () => {
    // down: the waves' own height (the CSS one, at the bottom of the hero), but the element spans the whole hero,
    // all of which they cover once risen
    cv.style.left = "";
    cv.style.width = "";
    cv.style.height = "";
    waveH = cv.offsetHeight || 1;
    cv.style.height = "100%";
    if (waveHeight) waveH = waveHeight(cv) || waveH;
    // lifted this far, and stretched, their covering part reaches a little past the hero's top
    lift = Math.max(0, cv.offsetHeight * 1.04 - COVER * waveH * (1 + RISE_STRETCH));
    hop = CRESTS.map((c) => Math.max(0, cv.offsetHeight * BOUNCE_TO - c * waveH));
    // across: phones show only 390px of its 920, so the element shrinks to that strip and the shader draws just it
    const box = cv.getBoundingClientRect();
    const k = cv.offsetWidth ? box.width / cv.offsetWidth : 1; // the artboard's scale
    const x1 = Math.min(box.right, document.documentElement.clientWidth);
    const xa = Math.max(box.left, 0);
    let from = 0;
    let to = 1;
    if (x1 - xa > 1 && x1 - xa < box.width - 1) {
      cv.style.left = `${cv.offsetLeft + (xa - box.left) / k}px`;
      cv.style.width = `${(x1 - xa) / k}px`;
      from = (xa - box.left) / box.width;
      to = (x1 - box.left) / box.width;
    }
    const touch = isTouchDevice();
    const dpr = Math.min(window.devicePixelRatio || 1, touch ? 3 : 2);
    const bw = box.width * (to - from) * dpr;
    const bh = cv.offsetHeight * k * dpr;
    const f = Math.min(1, Math.sqrt((touch ? MAX_PX.touch : MAX_PX.other) / (bw * bh)));
    cv.width = Math.max(1, Math.round(bw * f));
    cv.height = Math.max(1, Math.round(bh * f));
    gl.viewport(0, 0, cv.width, cv.height);
    x0 = from * RIBBON_W;
    pxX = ((to - from) * RIBBON_W) / cv.width;
    restPy = (RIBBON_H * cv.offsetHeight) / (waveH * cv.height);
  };

  const draw = (t: number) => {
    lastT = t;
    if (gl.isContextLost() || (alpha <= 0 && shownAlpha <= 0)) return; // faded out: nothing to redraw
    shownAlpha = alpha;
    gl.uniform2f(uX, x0, pxX);
    // each ribbon in its turn: lifted and stretched as far as it has come up, and bouncing once it is down again (if
    // it goes up again meanwhile, its bounce fades as it does: one up, covering the hero, doesn't)
    let top = 0;
    for (let i = 0; i < LAYERS.length; i++) {
      const L = LAYERS[i];
      const e = layerRise(i, rise);
      const s = 1 + e * RISE_STRETCH;
      if (justDown[i]) {
        justDown[i] = false;
        downAt[i] = t;
      }
      let b = 0; // how high it is bouncing (a share of its first bounce)
      if (downAt[i] >= 0) {
        const dt = t - downAt[i];
        if (dt >= BOUNCE_S) downAt[i] = -1; // settled
        else b = bounce(dt) * (1 - e);
      }
      const y0 = RIBBON_H + ((e * lift + b * hop[i]) * RIBBON_H) / (waveH * s);
      const am = 1 + SWELL * b;
      ys[2 * i] = y0;
      ys[2 * i + 1] = restPy / s;
      ms[2 * i] = am;
      ms[2 * i + 1] = am;
      // its highest reach (with its blur), in logical px from the top: no ribbon above the highest
      const reach = RIBBON_H * L.base - 1.35 * L.amp * am - 4 * L.blur - 8;
      top = Math.max(top, ((y0 - reach) * s) / restPy);
    }
    gl.uniform2fv(uL, ys);
    gl.uniform2fv(uM, ms);
    gl.uniform1f(uRest, restPy);
    gl.uniform1f(uTop, top + 1);
    gl.uniform1f(uAlpha, alpha);
    gl.uniform1f(uT, t % 12);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // HeroPin's rise and fade: the next frame draws them (with reduced motion there's no loop: draw it now, and no
  // bounce). Played back, a wave whose way down ends here bounces.
  const pose: WavePose = (r, a) => {
    if (!reduce && r < rise)
      for (let i = 0; i < LAYERS.length; i++) if (layerRise(i, rise) > 0 && layerRise(i, r) <= 0) justDown[i] = true;
    rise = r;
    alpha = a;
    if (reduce) draw(lastT);
  };

  // the browser may drop the GPU context (memory pressure, a backgrounded tab): rebuild it when it comes back
  cv.addEventListener("webglcontextlost", (e) => e.preventDefault());
  cv.addEventListener("webglcontextrestored", () => {
    setup();
    resize();
    draw(lastT);
  });

  return { resize, draw, pose, light: true };
}
