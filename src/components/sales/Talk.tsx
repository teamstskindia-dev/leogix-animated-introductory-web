"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { SAMPLE_CALLS } from "@/lib/sales/content";
import { prefersReducedMotion } from "@/lib/sales/leoDemo";
import { startLiveCall, type LiveCall, type VisitorContact } from "@/lib/sales/liveCall";
import { playAlone } from "@/lib/sales/useClip";

/** The start popup (name, phone, the rules) with its flags and phone data: loaded the first time it is needed. */
const loadTalkStart = () => import("./TalkStart");
const TalkStart = dynamic(loadTalkStart, { ssr: false });

/** 245 → "4:05". */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** A live transcript line can run long: show only its last ~160 characters, from a word start. */
const tail = (text: string, max = 160) =>
  text.length <= max ? text : `…${text.slice(-max).replace(/^\S*\s+/, "")}`;

/** The sample buttons' play and pause icons (CSS shows one or the other by aria-pressed). */
const PLAY_ICON = <svg className="pl2" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z" /></svg>;
const PAUSE_ICON = <svg className="ps" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><rect x="3.5" y="3" width="2.4" height="8" rx="1" /><rect x="8.1" y="3" width="2.4" height="8" rx="1" /></svg>;

/**
 * Talk to Leo: sample calls (about 30 seconds of real calls with Leo, captioned line by line as they play), and a
 * live call with Leo himself through the voice backend's public demo (src/lib/sales/liveCall.ts). The Talk to Leo
 * button first opens the start popup (TalkStart.tsx); the call starts only from its Start button.
 */
export default function Talk() {
  /** The start popup: open now, and loaded at all (it stays mounted once it has been opened). */
  const [ask, setAsk] = useState(false);
  const [asked, setAsked] = useState(false);
  /** Starts the live call: set by the effect below, called from the popup's Start tap. */
  const startRef = useRef<((contact: VisitorContact) => void) | null>(null);

  const closeAsk = useCallback(() => {
    setAsk(false);
    document.getElementById("tLive")?.focus({ preventScroll: true });
  }, []);
  const startFromAsk = useCallback((contact: VisitorContact) => {
    setAsk(false);
    startRef.current?.(contact);
  }, []);
  /** Opens the start popup unless a call is on: set by the effect below. */
  const openRef = useRef<(() => void) | null>(null);

  /** The floating Try now button: scrolls to the stage, then opens the start popup once the page has got there. */
  const tryNow = useCallback(() => {
    const stage = document.querySelector<HTMLElement>("#talk .stagec");
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= innerHeight) return openRef.current?.();
    let done = false;
    const open = () => {
      if (done) return;
      done = true;
      window.removeEventListener("scrollend", open);
      openRef.current?.();
    };
    window.addEventListener("scrollend", open);
    window.setTimeout(open, 1200); // no scrollend (Safari)
    stage.scrollIntoView({ block: "center" });
  }, []);

  useEffect(() => {
    const $ = (id: string) => document.getElementById(id)!;
    const sec = $("talk");
    const orb = $("orb");
    const who = $("tWho");
    const line = $("tLine");
    const note = $("tNote");
    const btns = Array.from(sec.querySelectorAll<HTMLButtonElement>(".dm"));
    const bar = (b: HTMLElement) => b.querySelector<HTMLElement>(".pr")!;
    const still = prefersReducedMotion();

    const say = (text: string) => {
      const em = document.createElement("em");
      em.textContent = text;
      line.replaceChildren(em);
    };
    /** Back to the resting stage, with a hint. */
    const idle = (text: string) => {
      say(text);
      who.textContent = "Leo · Real Intelligence";
    };

    // ── Sample calls ───────────────────────────────────────────────────────────
    const audio = new Audio();
    audio.preload = "none";
    let cur = -1; // the sample in the player, playing or paused
    let shown = -1; // its caption on the stage
    let raf = 0;

    /** Each frame while a sample plays: its progress bar, the caption for this moment, and the orb's pulse (from the
     *  clip's stored loudness, not Web Audio, which an iPhone on silent would mute). */
    const frame = () => {
      const call = SAMPLE_CALLS[cur];
      const t = audio.currentTime;
      bar(btns[cur]).style.width = `${Math.min(100, (t / (audio.duration || call.seconds)) * 100)}%`;
      let k = 0;
      while (k + 1 < call.lines.length && call.lines[k + 1][2] <= t) k++;
      if (k !== shown) {
        shown = k;
        const [sp, tx] = call.lines[k];
        who.textContent = sp === "L" ? "Leo" : `${call.industry} · Customer`;
        line.textContent = tx;
        line.lang = "hi";
        sec.classList.toggle("them", sp !== "L");
      }
      if (!still) {
        const at = t * 10, i = Math.floor(at);
        const lv = (n: number) => Number(call.level[n] ?? 0) / 9;
        const level = lv(i) + (lv(i + 1) - lv(i)) * (at - i);
        orb.style.setProperty("--s", (1 + level * 0.08).toFixed(3));
      }
      raf = requestAnimationFrame(frame);
    };
    /** Stop the sample call and clear its button. */
    const stop = () => {
      cancelAnimationFrame(raf);
      audio.pause();
      if (cur >= 0) {
        btns[cur].setAttribute("aria-pressed", "false");
        bar(btns[cur]).style.width = "0";
      }
      cur = -1;
      shown = -1;
      line.removeAttribute("lang");
      sec.classList.remove("speaking", "them");
      orb.style.setProperty("--s", "1");
    };
    /** Play the sample in the player, from where it is. */
    const resume = () => {
      const my = cur;
      btns[my].setAttribute("aria-pressed", "true");
      sec.classList.add("speaking");
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
      audio.play().catch((err: unknown) => {
        // AbortError: a pause or another sample got in first
        if (cur !== my || (err instanceof DOMException && err.name === "AbortError")) return;
        stop();
        idle("This sample couldn't play. Try again, or tap Talk to Leo.");
      });
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      audio.pause();
      btns[cur].setAttribute("aria-pressed", "false");
      sec.classList.remove("speaking");
      orb.style.setProperty("--s", "1");
    };
    /** Start sample i from the beginning. */
    const play = (i: number) => {
      endLive(true);
      stop();
      cur = i;
      note.textContent = "";
      audio.src = SAMPLE_CALLS[i].audio;
      resume();
    };
    const onEnded = () => {
      stop();
      idle("Call ended. Pick another sample, or tap Talk to Leo.");
    };
    audio.addEventListener("ended", onEnded);
    // another recording on the page started and paused this one: show the sample as paused
    const onPaused = () => {
      if (cur >= 0 && audio.paused && !audio.ended) pause();
    };
    audio.addEventListener("pause", onPaused);
    const alone = playAlone(audio);

    // a sample's button plays it, then pauses and resumes it
    const onClicks = btns.map((b, i) => {
      const h = () => {
        if (cur !== i) play(i);
        else if (audio.paused) resume();
        else pause();
      };
      b.addEventListener("click", h);
      return h;
    });
    // ── Live call ──────────────────────────────────────────────────────────────
    const live = $("tLive") as HTMLButtonElement;
    const liveTx = $("tLiveTx");
    const tip = $("tTip");
    /** Live-call look (smaller transcript) and the headphones tip, on or off. */
    const liveLook = (on: boolean) => {
      sec.classList.toggle("oncall", on);
      tip.hidden = !on;
    };
    /** The call in progress. `quiet`: it was ended for a sample call, so its end doesn't touch the stage. */
    let call: { handle: LiveCall; quiet: boolean } | null = null;

    const setButton = (state: "idle" | "busy" | "on", label?: string) => {
      live.disabled = state === "busy";
      live.classList.toggle("on", state === "on");
      liveTx.textContent = label ?? (state === "on" ? "End call" : "Talk to Leo");
    };
    function endLive(quiet: boolean) {
      if (!call) return;
      call.quiet = quiet;
      call.handle.end();
    }

    /** Talk to Leo: ends the call in progress, or opens the start popup (the call starts from its Start tap). */
    const onLive = () => {
      if (call) {
        endLive(false);
        return;
      }
      stop();
      setAsked(true);
      setAsk(true);
    };
    // the popup's code is fetched as soon as the visitor heads for the button
    const preload = () => void loadTalkStart();

    startRef.current = (contact: VisitorContact) => {
      if (call) return;
      stop();
      let name = "Leo";
      const me: { handle: LiveCall; quiet: boolean } = { handle: null as unknown as LiveCall, quiet: false };
      const mine = () => call === me && !me.quiet;
      call = me;
      liveLook(true);
      who.textContent = "Leo · Live";
      note.textContent = "";
      me.handle = startLiveCall(contact, {
        onPhase: (phase) => {
          if (!mine()) return;
          if (phase === "mic") {
            setButton("busy", "Connecting…");
            say("Allow the microphone to talk to Leo.");
          } else if (phase === "connecting") {
            setButton("busy", "Connecting…");
            say("Connecting you to Leo…");
          } else if (phase === "live") setButton("on");
          else setButton("busy", "Ending…");
        },
        onReady: (info) => {
          if (!mine()) return;
          name = info.agentName;
          who.textContent = `${name} · Live`;
          say(info.returning ? `Welcome back. ${name} remembers your last chat.` : `Connected. ${name} will greet you — just talk.`);
        },
        onAgentText: (text) => {
          if (!mine()) return;
          who.textContent = name;
          line.textContent = tail(text);
          sec.classList.remove("them");
        },
        onUserText: (text) => {
          if (!mine()) return;
          who.textContent = "You";
          line.textContent = tail(text);
          sec.classList.add("them");
        },
        onAgentSpeaking: (speaking) => {
          if (!mine()) return;
          sec.classList.toggle("speaking", speaking);
          if (speaking) sec.classList.remove("them");
        },
        onLevel: (level) => {
          if (!mine() || still) return;
          orb.style.setProperty("--s", (1 + Math.min(0.1, level * 0.5)).toFixed(3));
        },
        onTimeLeft: (seconds) => {
          if (!mine()) return;
          note.textContent = seconds <= 30 ? `Only ${seconds} seconds left` : `${clock(seconds)} left`;
        },
        onEnd: (end) => {
          if (call === me) call = null;
          setButton("idle");
          liveLook(false);
          if (me.quiet) return;
          sec.classList.remove("speaking", "them");
          orb.style.setProperty("--s", "1");
          who.textContent = "Leo · Real Intelligence";
          if (end.message) {
            say(end.message);
            note.textContent = "";
            return;
          }
          say(end.reason === "hangup" ? `${name} ended the call. Tap Talk to Leo to carry on.` : "Call ended. Tap Talk to Leo to carry on.");
          note.textContent =
            end.remainingSeconds && end.remainingSeconds > 0 ? `You have ${clock(end.remainingSeconds)} of your free demo left.` : "";
        },
      });
    };
    openRef.current = () => {
      if (!call) onLive();
    };
    live.addEventListener("click", onLive);
    live.addEventListener("pointerenter", preload, { once: true });
    live.addEventListener("focus", preload, { once: true });

    return () => {
      endLive(true);
      stop();
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("pause", onPaused);
      alone();
      audio.removeAttribute("src");
      audio.load();
      btns.forEach((b, i) => b.removeEventListener("click", onClicks[i]));
      live.removeEventListener("click", onLive);
      live.removeEventListener("pointerenter", preload);
      live.removeEventListener("focus", preload);
      startRef.current = null;
      openRef.current = null;
    };
  }, []);

  return (
    <section className="talk" id="talk" aria-label="Talk to Leo">
      <div className="hd"><span className="eb">Hear Leo</span><h2>Talk to Leo.<br /><span>Hear Real Intelligence.</span></h2><p className="tp">Play a sample call from any industry, or start a live conversation with Leo.</p></div>
      <div className="tw">
        <div className="stagec">
          <div className="orbw" aria-hidden="true"><span className="rg"></span><span className="rg r2"></span><div className="orb" id="orb"></div></div>
          <div className="who2" id="tWho">Leo · Real Intelligence</div>
          <p className="line" id="tLine" aria-live="polite"><em>Pick a sample call, or tap Talk to Leo.</em></p>
          <div className="tbtns"><button type="button" className="tb1" id="tLive"><span className="dot"></span><span id="tLiveTx">Talk to Leo</span></button></div>
          <p className="tnote" id="tNote"></p>
          <p className="ttip" id="tTip" hidden>For the clearest call, use headphones, or speak a little louder.</p>
          {asked && <TalkStart open={ask} onClose={closeAsk} onStart={startFromAsk} />}
        </div>
        <div className="demos" role="group" aria-label="Sample calls">
          {SAMPLE_CALLS.map((c, i) => (
            <button key={c.audio} type="button" className="dm" data-i={i} aria-pressed="false">
              <span className="pb">{PLAY_ICON}{PAUSE_ICON}</span>
              <span><b>{c.title}</b><small>Sample call · {clock(c.seconds)}</small></span>
              <span className="tg2">{c.industry}</span>
              <span className="pr"></span>
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="trynow" onClick={tryNow} onPointerEnter={() => void loadTalkStart()}>
        <span className="tn-orb" aria-hidden="true"></span>Try now
      </button>
    </section>
  );
}
