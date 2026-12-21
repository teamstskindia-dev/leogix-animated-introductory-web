import { BASE_PATH } from "@/lib/sales/site";
import { TSK_API_URL } from "@/lib/tskApi";

/**
 * The live "Talk to Leo" call: the visitor talks to Leo from the browser through the voice backend's public demo
 * (the contract is the backend's docs/visitor-voice-sample.md).
 *
 *  0. before it, the start popup (TalkStart.tsx) shows the rules and the time left (fetchDemoStatus) and takes the
 *     visitor's name, phone number and language
 *  1. the microphone (asked first, so a slow "Allow" can't use up the 30 s ticket, and a refusal costs no talk time)
 *  2. a one-time token from this site's server (POST /products/sales/api/voice-sample-token)
 *  3. POST <voice API>/api/v1/public/voice-sample/session { token, name, phone, language } → a ticket, or the server's message
 *     (for example the "come back later" one once the visitor's free time is used up)
 *  4. WS <voice API>/public/voice-sample/stream?ticket=… → PCM16 both ways, plus transcripts and the time left
 *
 * One AudioContext at the device's own rate does both directions. The mic is resampled to the server's rate inside
 * the worklet, because Firefox refuses a microphone on a context running at another rate. The browser's echo
 * cancellation is on and auto gain is off; the server turns the mic down further before Leo hears it.
 */

/** The voice backend (the TSK API's origin, without /api; lib/tskApi.ts). */
export const VOICE_API_URL = TSK_API_URL;

const TOKEN_URL = `${BASE_PATH}/api/voice-sample-token`;
/** After "End call", how long to wait for the server's goodbye before closing anyway. */
const END_GRACE_MS = 3000;

export type LiveCallPhase = "mic" | "connecting" | "live" | "ending";

/** Who is calling, from the start popup: Leo greets them by name, speaks their language, and remembers them by their number. */
export interface VisitorContact {
  name: string;
  /** With its country code, E.164 ("+919876543210"). */
  phone: string;
  /** The language Leo talks in from the first line: a Sarvam code ("ta-IN"; lib/languages.ts TALK_LANGUAGES). */
  language: string;
}

/** The demo's rules and this visitor's time left, for the start popup (GET …/public/voice-sample/status). */
export interface DemoStatus {
  /** false: the demo is switched off. */
  enabled: boolean;
  agentName: string;
  /** Free talk time per visitor, and how long it takes to come back once used up (null: unknown). */
  limitSeconds: number | null;
  lockHours: number | null;
  remainingSeconds: number | null;
  /** The free time is used up: `message` says when to come back. */
  locked: boolean;
  message: string | null;
}

export interface LiveCallInfo {
  agentName: string;
  /** Leo remembers this visitor's earlier conversation and carries on from it. */
  returning: boolean;
  remainingSeconds: number;
  limitSeconds: number;
}

export interface LiveCallEnd {
  /** time_up | hangup | visitor | error, or "refused" when the call never started. */
  reason: string;
  /** The visitor's free talk time left, when the server said. */
  remainingSeconds: number | null;
  /** The free time is used up: `message` says when to come back. */
  locked: boolean;
  /** Something to show the visitor, if anything went wrong or the time is used up. */
  message: string | null;
}

export interface LiveCallHandlers {
  onPhase(phase: LiveCallPhase): void;
  onReady(info: LiveCallInfo): void;
  /** Leo's current reply so far. */
  onAgentText(text: string): void;
  /** What the visitor just said. */
  onUserText(text: string): void;
  /** Leo's voice is (or stops being) audible. */
  onAgentSpeaking(speaking: boolean): void;
  /** Leo's voice level, about 0–0.5, every frame while he speaks. */
  onLevel(level: number): void;
  /** Free talk time left, every second while live. */
  onTimeLeft(seconds: number): void;
  /** Called exactly once, when the call is over (or could not start). */
  onEnd(end: LiveCallEnd): void;
}

export interface LiveCall {
  /** Hang up: the server saves the session, then the call ends. */
  end(): void;
}

/** A problem to show the visitor before the call is live. */
class CallError extends Error {
  constructor(
    message: string,
    readonly locked = false,
  ) {
    super(message);
  }
}

const GENERIC = "The live demo isn't available right now. Please try again in a minute.";

/** Captures the mic, resamples it to `targetRate` and posts ~40 ms of PCM16 at a time. */
const CAPTURE_WORKLET = `
class LeoPcmCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const target = options.processorOptions.targetRate;
    this.step = sampleRate / target;
    this.size = Math.round(target * 0.04);
    this.buf = new Int16Array(this.size);
    this.n = 0;
    this.pos = 0;
    this.acc = 0;
    this.count = 0;
    this.last = 0;
  }
  push(v) {
    const s = Math.max(-1, Math.min(1, v));
    this.buf[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff;
    if (this.n === this.size) {
      this.port.postMessage(this.buf.buffer, [this.buf.buffer]);
      this.buf = new Int16Array(this.size);
      this.n = 0;
    }
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      // Each output sample is the average of the input samples since the previous one (a simple low-pass).
      this.acc += ch[i];
      this.count++;
      this.pos += 1;
      while (this.pos >= this.step) {
        this.pos -= this.step;
        if (this.count) {
          this.last = this.acc / this.count;
          this.acc = 0;
          this.count = 0;
        }
        this.push(this.last);
      }
    }
    return true;
  }
}
registerProcessor("leo-pcm-capture", LeoPcmCapture);
`;

type Json = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** The rules and this visitor's time left, or null when the voice backend can't be reached. */
export async function fetchDemoStatus(signal?: AbortSignal): Promise<DemoStatus | null> {
  try {
    const res = await fetch(`${VOICE_API_URL}/api/v1/public/voice-sample/status`, { cache: "no-store", signal });
    if (!res.ok) return null;
    const body = (await res.json()) as Json;
    const d = (body.data ?? {}) as Json;
    if (typeof d.enabled !== "boolean") return null;
    return {
      enabled: d.enabled,
      agentName: str(d.agentName) ?? "Leo",
      limitSeconds: num(d.limitSeconds),
      lockHours: num(d.lockHours),
      remainingSeconds: num(d.remainingSeconds),
      locked: d.locked === true,
      message: str(d.message),
    };
  } catch {
    return null;
  }
}

async function fetchToken(): Promise<string> {
  const res = await fetch(TOKEN_URL, { method: "POST", cache: "no-store" });
  const body = (await res.json().catch(() => ({}))) as Json;
  const token = str(body.token);
  if (!res.ok || !token) throw new CallError(str(body.error) ?? GENERIC);
  return token;
}

interface Ticket {
  ticket: string;
  wsPath: string;
}

/** Token → ticket. A refused token (expired or already used) is retried once with a fresh one. */
async function openSession(contact: VisitorContact): Promise<Ticket> {
  for (let attempt = 0; ; attempt++) {
    const token = await fetchToken();
    const res = await fetch(`${VOICE_API_URL}/api/v1/public/voice-sample/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, name: contact.name, phone: contact.phone, language: contact.language }),
    });
    const body = (await res.json().catch(() => ({}))) as Json;
    const data = (body.data ?? {}) as Json;
    const ticket = str(data.ticket);
    if (res.ok && ticket) return { ticket, wsPath: str(data.wsPath) ?? "/public/voice-sample/stream" };

    const code = str(body.code);
    if (code === "INVALID_TOKEN" && attempt === 0) continue;
    const raw = body.message;
    const message = Array.isArray(raw) ? str(raw[0]) : str(raw);
    if (code === "SAMPLE_LIMIT_REACHED") throw new CallError(message ?? "Your free demo time is used up. Please come back later.", true);
    if (code) throw new CallError(message ?? GENERIC);
    if (res.status === 429) throw new CallError("Too many tries. Please wait a minute and try again.");
    if (res.status === 400) throw new CallError("Please check your name and phone number, then try again.");
    throw new CallError(GENERIC);
  }
}

function micError(err: unknown): string {
  const name = (err as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Microphone access is blocked. Allow it for this site to talk to Leo.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No microphone was found. Connect one and try again.";
  if (name === "NotReadableError") return "The microphone is busy in another app. Close it and try again.";
  return "The microphone could not be started. Please try again.";
}

class LiveCallSession implements LiveCall {
  private readonly ctx: AudioContext;
  private readonly out: GainNode;
  private readonly analyser: AnalyserNode;
  private stream: MediaStream | null = null;
  private capture: AudioWorkletNode | null = null;
  private ws: WebSocket | null = null;

  private outRate = 24000;
  private playAt = 0;
  private readonly sources = new Set<AudioBufferSourceNode>();
  private speaking = false;
  private raf = 0;

  private deadline = 0;
  private clock = 0;
  private endTimer = 0;

  private agentText = "";
  private agentOpen = false;

  private live = false;
  /** The visitor hung up (or the page left): ignore everything but the server's goodbye. */
  private hangingUp = false;
  private finished = false;
  private ended: LiveCallEnd | null = null;
  private serverError: { message: string; locked: boolean } | null = null;
  /** Why this side ended a live call, when it was a problem (shown unless the time is used up). */
  private failMessage: string | null = null;

  constructor(
    private readonly contact: VisitorContact,
    private readonly h: LiveCallHandlers,
  ) {
    const Ctx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    // Created and resumed inside the visitor's click, so autoplay rules let Leo be heard.
    void this.ctx.resume().catch(() => {});
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.out = this.ctx.createGain();
    this.out.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    void this.run();
  }

  end(): void {
    if (this.finished) return;
    this.hangingUp = true;
    this.stopPlayback();
    this.stopMic();
    const ws = this.ws;
    if (this.live && ws?.readyState === WebSocket.OPEN) {
      // The server saves the session and answers with session.ended, then closes.
      this.h.onPhase("ending");
      ws.send(JSON.stringify({ type: "end" }));
      this.endTimer = window.setTimeout(() => this.finish({ reason: "visitor" }), END_GRACE_MS);
      return;
    }
    this.finish({ reason: "visitor" });
  }

  // ── Start ────────────────────────────────────────────────────────────────────

  private async run(): Promise<void> {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new CallError("The live demo needs a secure (https) page and a browser with microphone support.");
      }
      if (!this.ctx.audioWorklet) {
        throw new CallError("This browser can't run the live demo. Try the latest Chrome, Edge, Safari or Firefox.");
      }
      this.h.onPhase("mic");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: false },
        });
      } catch (err) {
        throw new CallError(micError(err));
      }
      if (this.finished) {
        // Hung up while the browser was asking: let the mic go again.
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;

      this.h.onPhase("connecting");
      const { ticket, wsPath } = await openSession(this.contact);
      if (this.finished) return;

      const ws = new WebSocket(`${VOICE_API_URL.replace(/^http/, "ws")}${wsPath}?ticket=${encodeURIComponent(ticket)}`);
      ws.binaryType = "arraybuffer";
      ws.onmessage = (e) => this.onMessage(e);
      ws.onclose = (e) => this.onClose(e);
      this.ws = ws;
    } catch (err) {
      const e =
        err instanceof CallError ? err : new CallError("Couldn't reach Leo. Check your connection and try again.");
      this.finish({ reason: "refused", message: e.message, locked: e.locked });
    }
  }

  private async startMic(inRate: number): Promise<void> {
    if (!this.stream || this.hangingUp) return;
    const url = URL.createObjectURL(new Blob([CAPTURE_WORKLET], { type: "application/javascript" }));
    try {
      await this.ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    if (!this.stream || this.hangingUp) return;
    const node = new AudioWorkletNode(this.ctx, "leo-pcm-capture", {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      outputChannelCount: [1],
      processorOptions: { targetRate: inRate },
    });
    node.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
      if (this.live && !this.hangingUp && this.ws?.readyState === WebSocket.OPEN) this.ws.send(e.data);
    };
    // Some browsers only run nodes that reach the output: route it there silently.
    const silent = this.ctx.createGain();
    silent.gain.value = 0;
    this.ctx.createMediaStreamSource(this.stream).connect(node);
    node.connect(silent);
    silent.connect(this.ctx.destination);
    this.capture = node;
  }

  // ── The stream ───────────────────────────────────────────────────────────────

  private onMessage(e: MessageEvent): void {
    if (this.finished) return;
    if (e.data instanceof ArrayBuffer) {
      if (!this.hangingUp && !this.ended) this.playPcm(e.data);
      return;
    }
    let msg: Json;
    try {
      msg = JSON.parse(String(e.data)) as Json;
    } catch {
      return;
    }
    if (msg.type === "session.ended") {
      this.onServerEnd(msg);
      return;
    }
    if (msg.type === "error") {
      this.serverError = {
        message: str(msg.message) ?? GENERIC,
        locked: msg.code === "SAMPLE_LIMIT_REACHED",
      };
      return;
    }
    if (this.hangingUp) return;

    switch (msg.type) {
      case "session.ready": {
        const audio = (msg.audio ?? {}) as Json;
        const inRate = num(audio.inRate) ?? 16000;
        this.outRate = num(audio.outRate) ?? 24000;
        const remaining = num(msg.remainingSeconds) ?? 0;
        this.live = true;
        this.startClock(remaining);
        this.h.onPhase("live");
        this.h.onReady({
          agentName: str(msg.agentName) ?? "Leo",
          returning: msg.returning === true,
          remainingSeconds: remaining,
          limitSeconds: num(msg.limitSeconds) ?? remaining,
        });
        this.startMic(inRate).catch(() => {
          this.failMessage = "The microphone could not be started. Please try again.";
          this.end();
        });
        break;
      }
      case "transcript.agent": {
        const delta = typeof msg.delta === "string" ? msg.delta : "";
        if (!delta) break;
        if (!this.agentOpen) {
          this.agentText = "";
          this.agentOpen = true;
        }
        this.agentText += delta;
        this.h.onAgentText(this.agentText.trim());
        break;
      }
      case "transcript.user": {
        const text = str(msg.text);
        if (!text) break;
        this.agentOpen = false;
        this.h.onUserText(text.trim());
        break;
      }
      case "agent.done":
        this.agentOpen = false;
        break;
      case "agent.interrupted":
        // The visitor talked over Leo: stop him at once.
        this.agentOpen = false;
        this.stopPlayback();
        break;
      case "time.left": {
        const s = num(msg.seconds);
        if (s !== null) this.startClock(s);
        break;
      }
    }
  }

  /** The server's goodbye: let Leo finish what is queued (his closing line), then end. */
  private onServerEnd(msg: Json): void {
    if (this.ended) return;
    this.stopMic();
    window.clearInterval(this.clock);
    window.clearTimeout(this.endTimer);
    const locked = msg.locked === true;
    this.ended = {
      reason: str(msg.reason) ?? "visitor",
      remainingSeconds: num(msg.remainingSeconds),
      locked,
      message: locked ? (str(msg.message) ?? "Your free demo time is used up. Please come back later.") : null,
    };
    const left = this.hangingUp ? 0 : Math.max(0, this.playAt - this.ctx.currentTime);
    const ended = this.ended;
    this.endTimer = window.setTimeout(() => this.finish(ended), left * 1000 + 250);
  }

  private onClose(e: CloseEvent): void {
    if (this.finished || this.ended) return;
    if (this.hangingUp) return this.finish({ reason: "visitor" });
    const fromServer = this.serverError;
    let message = fromServer?.message ?? null;
    if (!message) {
      if (e.code === 4001) message = "The demo link expired. Tap Talk to Leo to try again.";
      else if (e.code === 4003) message = "This page isn't allowed to start the live demo.";
      else message = "The call dropped. Tap Talk to Leo to try again.";
    }
    this.finish({ reason: "error", message, locked: fromServer?.locked ?? e.code === 4029 });
  }

  // ── Leo's voice ──────────────────────────────────────────────────────────────

  private playPcm(data: ArrayBuffer): void {
    const n = data.byteLength >> 1;
    if (!n) return;
    const pcm = new Int16Array(data, 0, n);
    const buffer = this.ctx.createBuffer(1, n, this.outRate);
    const f32 = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) f32[i] = pcm[i] / 32768;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.out);
    const at = Math.max(this.ctx.currentTime + 0.03, this.playAt);
    src.start(at);
    this.playAt = at + buffer.duration;
    this.sources.add(src);
    src.onended = () => {
      this.sources.delete(src);
      if (this.sources.size === 0) this.setSpeaking(false);
    };
    this.setSpeaking(true);
  }

  private stopPlayback(): void {
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    }
    this.sources.clear();
    this.playAt = 0;
    this.setSpeaking(false);
  }

  private setSpeaking(on: boolean): void {
    if (on === this.speaking) return;
    this.speaking = on;
    this.h.onAgentSpeaking(on);
    if (on) this.meter();
    else {
      cancelAnimationFrame(this.raf);
      this.h.onLevel(0);
    }
  }

  /** Leo's voice level for the orb, once a frame while he speaks. */
  private meter(): void {
    const samples = new Float32Array(this.analyser.fftSize);
    const tick = () => {
      if (!this.speaking || this.finished) return;
      this.analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
      this.h.onLevel(Math.sqrt(sum / samples.length));
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  // ── Time and the end ─────────────────────────────────────────────────────────

  private startClock(seconds: number): void {
    this.deadline = Date.now() + seconds * 1000;
    window.clearInterval(this.clock);
    const tick = () => this.h.onTimeLeft(Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000)));
    tick();
    this.clock = window.setInterval(tick, 1000);
  }

  private stopMic(): void {
    this.capture?.port.close();
    this.capture?.disconnect();
    this.capture = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  private finish(end: Partial<LiveCallEnd> & { reason: string }): void {
    if (this.finished) return;
    this.finished = true;
    this.live = false;
    window.clearInterval(this.clock);
    window.clearTimeout(this.endTimer);
    cancelAnimationFrame(this.raf);
    this.stopMic();
    this.stopPlayback();
    const ws = this.ws;
    if (ws) {
      ws.onmessage = null;
      ws.onclose = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) ws.close(1000);
    }
    void this.ctx.close().catch(() => {});
    this.h.onEnd({
      reason: end.reason,
      remainingSeconds: end.remainingSeconds ?? null,
      locked: end.locked ?? false,
      message: end.message ?? this.failMessage,
    });
  }
}

/** Starts a live call. Call it straight from the visitor's click (the audio must start inside it). */
export function startLiveCall(contact: VisitorContact, handlers: LiveCallHandlers): LiveCall {
  return new LiveCallSession(contact, handlers);
}
