"use client";

import { useEffect, useRef } from "react";
import { isTouchDevice, prefersReducedMotion } from "@/lib/utils";

/**
 * Splash cursor for the CTA card: a small GPU fluid simulation (stable fluids: advection, vorticity,
 * pressure projection) drawn on a transparent canvas over the colour blobs and under the copy. Moving the
 * pointer over the card pushes ink in the Leogix colours, which swirls and fades out; a click bursts.
 * The canvas ignores the pointer (events are read from the card), so links and buttons work as before.
 * Not on touch screens (no cursor there): the card shows just its colours.
 */

const PALETTE = ["#ffb547", "#ff6a5b", "#e9408f", "#8b5cf6", "#3b82f6"];
const CFG = {
  SIM_RES: 128,
  DYE_RES: 720,
  DENSITY_DISSIPATION: 2.6, // how fast the ink fades
  VELOCITY_DISSIPATION: 2,
  PRESSURE: 0.1,
  PRESSURE_ITERATIONS: 20,
  CURL: 3, // swirliness
  SPLAT_RADIUS: 0.2,
  SPLAT_FORCE: 6000,
  INK: 0.22, // brightness of one splat (they add up)
  COLOR_SPEED: 8, // colour changes per second while moving
  IDLE_SECONDS: 4, // stop simulating this long after the last splat (the ink has faded by then)
};

const VERT = `
precision highp float;
attribute vec2 aPosition;
varying vec2 vUv, vL, vR, vT, vB;
uniform vec2 texelSize;
void main () {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAG = {
  clear: `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv;
uniform sampler2D uTexture;
uniform float value;
void main () { gl_FragColor = value * texture2D(uTexture, vUv); }`,

  // premultiplied: alpha follows the brightest channel, so dark ink is see-through
  display: `
precision highp float;
precision highp sampler2D;
varying vec2 vUv;
uniform sampler2D uTexture;
void main () {
  vec3 c = clamp(texture2D(uTexture, vUv).rgb, 0.0, 1.0);
  gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
}`,

  splat: `
precision highp float;
precision highp sampler2D;
varying vec2 vUv;
uniform sampler2D uTarget;
uniform float aspectRatio;
uniform vec3 color;
uniform vec2 point;
uniform float radius;
void main () {
  vec2 p = vUv - point.xy;
  p.x *= aspectRatio;
  vec3 splat = exp(-dot(p, p) / radius) * color;
  gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + splat, 1.0);
}`,

  advection: `
precision highp float;
precision highp sampler2D;
varying vec2 vUv;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 texelSize;
uniform vec2 dyeTexelSize;
uniform float dt;
uniform float dissipation;
vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
  vec2 st = uv / tsize - 0.5;
  vec2 iuv = floor(st);
  vec2 fuv = fract(st);
  vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
  vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
  vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
  vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
  return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
}
void main () {
#ifdef MANUAL_FILTERING
  vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
  vec4 result = bilerp(uSource, coord, dyeTexelSize);
#else
  vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
  vec4 result = texture2D(uSource, coord);
#endif
  gl_FragColor = result / (1.0 + dissipation * dt);
}`,

  divergence: `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uVelocity, vL).x;
  float R = texture2D(uVelocity, vR).x;
  float T = texture2D(uVelocity, vT).y;
  float B = texture2D(uVelocity, vB).y;
  vec2 C = texture2D(uVelocity, vUv).xy;
  if (vL.x < 0.0) { L = -C.x; }
  if (vR.x > 1.0) { R = -C.x; }
  if (vT.y > 1.0) { T = -C.y; }
  if (vB.y < 0.0) { B = -C.y; }
  gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,

  curl: `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uVelocity, vL).y;
  float R = texture2D(uVelocity, vR).y;
  float T = texture2D(uVelocity, vT).x;
  float B = texture2D(uVelocity, vB).x;
  gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,

  vorticity: `
precision highp float;
precision highp sampler2D;
varying vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float curl;
uniform float dt;
void main () {
  float L = texture2D(uCurl, vL).x;
  float R = texture2D(uCurl, vR).x;
  float T = texture2D(uCurl, vT).x;
  float B = texture2D(uCurl, vB).x;
  float C = texture2D(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C;
  force.y *= -1.0;
  vec2 velocity = texture2D(uVelocity, vUv).xy + force * dt;
  velocity = min(max(velocity, -1000.0), 1000.0);
  gl_FragColor = vec4(velocity, 0.0, 1.0);
}`,

  pressure: `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main () {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  float divergence = texture2D(uDivergence, vUv).x;
  gl_FragColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
}`,

  gradientSubtract: `
precision mediump float;
precision mediump sampler2D;
varying highp vec2 vUv, vL, vR, vT, vB;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main () {
  float L = texture2D(uPressure, vL).x;
  float R = texture2D(uPressure, vR).x;
  float T = texture2D(uPressure, vT).x;
  float B = texture2D(uPressure, vB).x;
  vec2 velocity = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);
  gl_FragColor = vec4(velocity, 0.0, 1.0);
}`,
};

type GL = WebGLRenderingContext | WebGL2RenderingContext;
type Format = { internal: number; format: number };
type FBO = {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelX: number;
  texelY: number;
  attach: (id: number) => number;
};
type DoubleFBO = { width: number; height: number; texelX: number; texelY: number; read: FBO; write: FBO; swap: () => void };

const hexToInk = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Starts the simulation on `canvas`, driven by pointer movement over `host`. Returns a cleanup, or null. */
function startSplash(canvas: HTMLCanvasElement, host: HTMLElement): (() => void) | null {
  const params: WebGLContextAttributes = {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
  };
  let gl: GL | null = canvas.getContext("webgl2", params);
  const isGL2 = !!gl;
  if (!gl) gl = (canvas.getContext("webgl", params) || canvas.getContext("experimental-webgl", params)) as GL | null;
  if (!gl || gl.isContextLost()) return null;
  const g = gl;

  // half-float render targets (and whether they can be filtered linearly)
  let halfFloat: number;
  let linear: boolean;
  if (isGL2) {
    g.getExtension("EXT_color_buffer_float");
    halfFloat = (g as WebGL2RenderingContext).HALF_FLOAT;
    linear = !!g.getExtension("OES_texture_float_linear");
  } else {
    const ext = g.getExtension("OES_texture_half_float");
    if (!ext) return null;
    halfFloat = ext.HALF_FLOAT_OES;
    linear = !!g.getExtension("OES_texture_half_float_linear");
  }
  g.clearColor(0, 0, 0, 0);

  const canRender = (internal: number, format: number) => {
    const tex = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, tex);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texImage2D(g.TEXTURE_2D, 0, internal, 4, 4, 0, format, halfFloat, null);
    const fb = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
    const ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE;
    g.deleteFramebuffer(fb);
    g.deleteTexture(tex);
    return ok;
  };
  const pick = (options: Format[]): Format | null => options.find((f) => canRender(f.internal, f.format)) ?? null;

  let rgba: Format | null;
  let rg: Format | null;
  let r: Format | null;
  if (isGL2) {
    const g2 = g as WebGL2RenderingContext;
    const RGBA: Format = { internal: g2.RGBA16F, format: g2.RGBA };
    const RG: Format = { internal: g2.RG16F, format: g2.RG };
    const R: Format = { internal: g2.R16F, format: g2.RED };
    rgba = pick([RGBA]);
    rg = pick([RG, RGBA]);
    r = pick([R, RG, RGBA]);
  } else {
    rgba = rg = r = pick([{ internal: g.RGBA, format: g.RGBA }]);
  }
  if (!rgba || !rg || !r) return null;
  const fmt = { rgba, rg, r };

  // --- programs ---
  const compile = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const vert = compile(g.VERTEX_SHADER, VERT);
  const program = (frag: string) => {
    const p = g.createProgram()!;
    g.attachShader(p, vert);
    g.attachShader(p, compile(g.FRAGMENT_SHADER, frag));
    g.bindAttribLocation(p, 0, "aPosition");
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) ?? "link");
    const u: Record<string, WebGLUniformLocation> = {};
    const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const name = g.getActiveUniform(p, i)!.name;
      u[name] = g.getUniformLocation(p, name)!;
    }
    return { use: () => g.useProgram(p), u };
  };
  let progs: Record<keyof typeof FRAG, ReturnType<typeof program>>;
  try {
    progs = {
      clear: program(FRAG.clear),
      display: program(FRAG.display),
      splat: program(FRAG.splat),
      advection: program((linear ? "" : "#define MANUAL_FILTERING\n") + FRAG.advection),
      divergence: program(FRAG.divergence),
      curl: program(FRAG.curl),
      vorticity: program(FRAG.vorticity),
      pressure: program(FRAG.pressure),
      gradientSubtract: program(FRAG.gradientSubtract),
    };
  } catch {
    return null;
  }

  // full-screen quad
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), g.STATIC_DRAW);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), g.STATIC_DRAW);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.enableVertexAttribArray(0);
  const blit = (target: FBO | null) => {
    if (target) {
      g.viewport(0, 0, target.width, target.height);
      g.bindFramebuffer(g.FRAMEBUFFER, target.fbo);
    } else {
      g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
    }
    g.drawElements(g.TRIANGLES, 6, g.UNSIGNED_SHORT, 0);
  };

  // --- render targets ---
  const fbo = (w: number, h: number, f: Format, filter: number): FBO => {
    g.activeTexture(g.TEXTURE0);
    const texture = g.createTexture()!;
    g.bindTexture(g.TEXTURE_2D, texture);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filter);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filter);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texImage2D(g.TEXTURE_2D, 0, f.internal, w, h, 0, f.format, halfFloat, null);
    const fb = g.createFramebuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, texture, 0);
    g.viewport(0, 0, w, h);
    g.clear(g.COLOR_BUFFER_BIT);
    return {
      texture,
      fbo: fb,
      width: w,
      height: h,
      texelX: 1 / w,
      texelY: 1 / h,
      attach: (id) => {
        g.activeTexture(g.TEXTURE0 + id);
        g.bindTexture(g.TEXTURE_2D, texture);
        return id;
      },
    };
  };
  const double = (w: number, h: number, f: Format, filter: number): DoubleFBO => {
    let a = fbo(w, h, f, filter);
    let b = fbo(w, h, f, filter);
    return {
      width: w,
      height: h,
      texelX: 1 / w,
      texelY: 1 / h,
      get read() {
        return a;
      },
      get write() {
        return b;
      },
      swap() {
        [a, b] = [b, a];
      },
    };
  };
  const resolution = (res: number) => {
    let aspect = g.drawingBufferWidth / g.drawingBufferHeight;
    if (aspect < 1) aspect = 1 / aspect;
    const min = Math.round(res);
    const max = Math.round(res * aspect);
    return g.drawingBufferWidth > g.drawingBufferHeight ? { w: max, h: min } : { w: min, h: max };
  };

  let dye: DoubleFBO, velocity: DoubleFBO, pressure: DoubleFBO, divergence: FBO, curl: FBO;
  const initTargets = () => {
    const sim = resolution(CFG.SIM_RES);
    const dyeRes = resolution(CFG.DYE_RES);
    const filter = linear ? g.LINEAR : g.NEAREST;
    g.disable(g.BLEND);
    dye = double(dyeRes.w, dyeRes.h, fmt.rgba, filter);
    velocity = double(sim.w, sim.h, fmt.rg, filter);
    divergence = fbo(sim.w, sim.h, fmt.r, g.NEAREST);
    curl = fbo(sim.w, sim.h, fmt.r, g.NEAREST);
    pressure = double(sim.w, sim.h, fmt.r, g.NEAREST);
  };

  const sizeCanvas = () => {
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w;
    canvas.height = h;
    return true;
  };
  sizeCanvas();
  initTargets();

  // --- simulation ---
  const step = (dt: number) => {
    g.disable(g.BLEND);
    const P = progs;

    P.curl.use();
    g.uniform2f(P.curl.u.texelSize, velocity.texelX, velocity.texelY);
    g.uniform1i(P.curl.u.uVelocity, velocity.read.attach(0));
    blit(curl);

    P.vorticity.use();
    g.uniform2f(P.vorticity.u.texelSize, velocity.texelX, velocity.texelY);
    g.uniform1i(P.vorticity.u.uVelocity, velocity.read.attach(0));
    g.uniform1i(P.vorticity.u.uCurl, curl.attach(1));
    g.uniform1f(P.vorticity.u.curl, CFG.CURL);
    g.uniform1f(P.vorticity.u.dt, dt);
    blit(velocity.write);
    velocity.swap();

    P.divergence.use();
    g.uniform2f(P.divergence.u.texelSize, velocity.texelX, velocity.texelY);
    g.uniform1i(P.divergence.u.uVelocity, velocity.read.attach(0));
    blit(divergence);

    P.clear.use();
    g.uniform1i(P.clear.u.uTexture, pressure.read.attach(0));
    g.uniform1f(P.clear.u.value, CFG.PRESSURE);
    blit(pressure.write);
    pressure.swap();

    P.pressure.use();
    g.uniform2f(P.pressure.u.texelSize, velocity.texelX, velocity.texelY);
    g.uniform1i(P.pressure.u.uDivergence, divergence.attach(0));
    for (let i = 0; i < CFG.PRESSURE_ITERATIONS; i++) {
      g.uniform1i(P.pressure.u.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    P.gradientSubtract.use();
    g.uniform2f(P.gradientSubtract.u.texelSize, velocity.texelX, velocity.texelY);
    g.uniform1i(P.gradientSubtract.u.uPressure, pressure.read.attach(0));
    g.uniform1i(P.gradientSubtract.u.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    const A = P.advection;
    A.use();
    g.uniform2f(A.u.texelSize, velocity.texelX, velocity.texelY);
    if (!linear) g.uniform2f(A.u.dyeTexelSize, velocity.texelX, velocity.texelY);
    const vId = velocity.read.attach(0);
    g.uniform1i(A.u.uVelocity, vId);
    g.uniform1i(A.u.uSource, vId);
    g.uniform1f(A.u.dt, dt);
    g.uniform1f(A.u.dissipation, CFG.VELOCITY_DISSIPATION);
    blit(velocity.write);
    velocity.swap();

    if (!linear) g.uniform2f(A.u.dyeTexelSize, dye.texelX, dye.texelY);
    g.uniform1i(A.u.uVelocity, velocity.read.attach(0));
    g.uniform1i(A.u.uSource, dye.read.attach(1));
    g.uniform1f(A.u.dissipation, CFG.DENSITY_DISSIPATION);
    blit(dye.write);
    dye.swap();
  };

  const render = () => {
    g.disable(g.BLEND);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight);
    g.clear(g.COLOR_BUFFER_BIT);
    progs.display.use();
    g.uniform1i(progs.display.u.uTexture, dye.read.attach(0));
    blit(null);
  };

  const splat = (x: number, y: number, dx: number, dy: number, color: [number, number, number]) => {
    const S = progs.splat;
    const aspect = canvas.width / canvas.height;
    S.use();
    g.uniform1i(S.u.uTarget, velocity.read.attach(0));
    g.uniform1f(S.u.aspectRatio, aspect);
    g.uniform2f(S.u.point, x, y);
    g.uniform3f(S.u.color, dx, dy, 0);
    g.uniform1f(S.u.radius, (CFG.SPLAT_RADIUS / 100) * (aspect > 1 ? aspect : 1));
    blit(velocity.write);
    velocity.swap();
    g.uniform1i(S.u.uTarget, dye.read.attach(0));
    g.uniform3f(S.u.color, color[0], color[1], color[2]);
    blit(dye.write);
    dye.swap();
  };

  // --- pointer (read from the card; the canvas itself ignores the pointer) ---
  const inks = PALETTE.map(hexToInk);
  let colorIndex = 0;
  let colorTimer = 0;
  const ink = (k = CFG.INK) => inks[colorIndex].map((c) => c * k) as [number, number, number];
  const ptr = { x: 0, y: 0, dx: 0, dy: 0, moved: false, inside: false };
  let lastSplat = -Infinity;

  const toUv = (e: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width, y: 1 - (e.clientY - rect.top) / rect.height };
  };
  const onMove = (e: PointerEvent) => {
    const p = toUv(e);
    if (!ptr.inside) {
      ptr.inside = true;
      ptr.x = p.x;
      ptr.y = p.y;
      return;
    }
    const aspect = canvas.width / canvas.height;
    ptr.dx += (p.x - ptr.x) * (aspect < 1 ? aspect : 1);
    ptr.dy += (p.y - ptr.y) / (aspect > 1 ? aspect : 1);
    ptr.x = p.x;
    ptr.y = p.y;
    ptr.moved = Math.abs(ptr.dx) + Math.abs(ptr.dy) > 0;
    wake();
  };
  const onLeave = () => {
    ptr.inside = false;
  };
  const onDown = (e: PointerEvent) => {
    const p = toUv(e);
    colorIndex = (colorIndex + 1) % inks.length;
    splat(p.x, p.y, 1000 * (Math.random() - 0.5), 1000 * (Math.random() - 0.5), ink(CFG.INK * 8));
    lastSplat = performance.now();
    wake();
  };
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerleave", onLeave);
  host.addEventListener("pointerdown", onDown);

  // --- loop: only while the card is on screen and something is still moving ---
  let raf = 0;
  let last = 0;
  let visible = false;
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min((now - (last || now)) / 1000, 0.016666);
    last = now;
    if (sizeCanvas()) initTargets();
    if (ptr.moved) {
      ptr.moved = false;
      colorTimer += dt * CFG.COLOR_SPEED;
      if (colorTimer >= 1) {
        colorTimer %= 1;
        colorIndex = (colorIndex + 1) % inks.length;
      }
      splat(ptr.x, ptr.y, ptr.dx * CFG.SPLAT_FORCE, ptr.dy * CFG.SPLAT_FORCE, ink());
      ptr.dx = ptr.dy = 0;
      lastSplat = now;
    }
    step(dt);
    render();
    if (visible && now - lastSplat < CFG.IDLE_SECONDS * 1000) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  function wake() {
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
  });
  io.observe(host);

  // a lost context (GPU reset) would paint the canvas as a blank box: hide it instead
  const onLost = (e: Event) => {
    e.preventDefault();
    visible = false;
    cancelAnimationFrame(raf);
    canvas.style.display = "none";
  };
  canvas.addEventListener("webglcontextlost", onLost);

  // the context is not force-lost here: in development React runs this effect twice, and the second run
  // gets the same canvas (and context) back
  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
    host.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("webglcontextlost", onLost);
  };
}

export default function SplashCursor() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || prefersReducedMotion()) return;
    // touch screens have no cursor to follow: a tap, or a swipe that starts on the card, would only set off seconds
    // of fluid simulation while the page scrolls
    if (isTouchDevice()) {
      canvas.style.display = "none";
      return;
    }
    const stop = startSplash(canvas, host);
    if (!stop) canvas.style.display = "none"; // no WebGL: just the colours, no blank box
    return stop ?? undefined;
  }, []);
  return <canvas ref={ref} className="splash" aria-hidden />;
}
