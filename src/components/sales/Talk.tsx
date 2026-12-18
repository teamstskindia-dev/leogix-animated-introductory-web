"use client";

import { useEffect } from "react";
import { SAMPLE_CALLS } from "@/lib/sales/content";
import { onLeoDemo, prefersReducedMotion } from "@/lib/sales/leoDemo";
import { startLiveCall, type LiveCall } from "@/lib/sales/liveCall";

/** 245 → "4:05". */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** A live transcript line can run long: show only its last ~160 characters, from a word start. */
const tail = (text: string, max = 160) =>
  text.length <= max ? text : `…${text.slice(-max).replace(/^\S*\s+/, "")}`;

/**
 * Talk to Leo: sample calls read aloud by the browser's voice (a stand-in until real recordings are added), and a
 * live call with Leo himself through the voice backend's public demo (src/lib/sales/liveCall.ts).
 */
export default function Talk() {
  useEffect(() => {
    const $ = (id: string) => document.getElementById(id)!;
    const sec = $("talk");
    const orb = $("orb");
    const who = $("tWho");
    const line = $("tLine");
    const note = $("tNote");
    const btns = Array.from(sec.querySelectorAll<HTMLButtonElement>(".dm"));
    const bar = (b: HTMLElement) => b.querySelector<HTMLElement>(".pr")!;
    const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };
    let cur = -1;
    let tok = 0;
    let pulse = 0;

    const say = (text: string) => {
      const em = document.createElement("em");
      em.textContent = text;
      line.replaceChildren(em);
    };
    const voices = () => {
      const v = synth ? synth.getVoices().filter((x) => /^en/i.test(x.lang)) : [];
      const f =
        v.find((x) => /IN/i.test(x.lang)) || v.find((x) => /female|samantha|zira|google uk english female/i.test(x.name)) || v[0];
      const m = v.find((x) => x !== f && /male|daniel|david|alex|google uk english male/i.test(x.name)) || v.find((x) => x !== f) || f;
      return [f, m] as const;
    };
    const setPulse = (on: boolean) => {
      window.clearInterval(pulse);
      if (on) pulse = window.setInterval(() => orb.style.setProperty("--s", (1 + Math.random() * 0.09).toFixed(3)), 120);
      else orb.style.setProperty("--s", "1");
    };
    const stop = () => {
      tok++;
      synth?.cancel();
      setPulse(false);
      sec.classList.remove("speaking", "them");
      btns.forEach((b) => {
        b.setAttribute("aria-pressed", "false");
        bar(b).style.width = "0";
      });
      cur = -1;
    };
    const play = (i: number) => {
      endLive(true);
      stop();
      cur = i;
      const my = tok;
      const [industry, , lines] = SAMPLE_CALLS[i];
      const b = btns[i];
      const [vl, vc] = voices();
      b.setAttribute("aria-pressed", "true");
      note.textContent = "";
      let n = 0;
      const next = () => {
        if (my !== tok) return;
        if (n >= lines.length) {
          stop();
          say("Call ended. Pick another sample, or tap Talk to Leo.");
          who.textContent = "Leo · Real Intelligence";
          return;
        }
        const [sp, tx] = lines[n];
        const isLeo = sp === "L";
        who.textContent = isLeo ? "Leo" : `${industry} · Customer`;
        line.textContent = tx;
        sec.classList.add("speaking");
        sec.classList.toggle("them", !isLeo);
        setPulse(true);
        bar(b).style.width = `${((n + 1) / lines.length) * 100}%`;
        const done = () => {
          if (my !== tok) return;
          setPulse(false);
          n++;
          later(next, 350);
        };
        let fired = false;
        const once = () => {
          if (fired) return;
          fired = true;
          done();
        };
        later(once, tx.length * 90 + 2500);
        if (synth) {
          const u = new SpeechSynthesisUtterance(tx);
          if (isLeo && vl) u.voice = vl;
          if (!isLeo && vc) u.voice = vc;
          u.pitch = isLeo ? 1.05 : 0.9;
          u.rate = 1.02;
          u.onend = once;
          u.onerror = once;
          synth.speak(u);
        } else later(once, Math.max(1600, tx.length * 55));
      };
      next();
    };

    const onClicks = btns.map((b, i) => {
      const h = () => {
        if (cur === i) {
          stop();
          say("Pick a sample call, or tap Talk to Leo.");
          who.textContent = "Leo · Real Intelligence";
        } else play(i);
      };
      b.addEventListener("click", h);
      return h;
    });
    // ── Live call ──────────────────────────────────────────────────────────────
    const live = $("tLive") as HTMLButtonElement;
    const liveTx = $("tLiveTx");
    const tip = $("tTip");
    const still = prefersReducedMotion();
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

    const onLive = () => {
      if (call) {
        endLive(false);
        return;
      }
      stop();
      let name = "Leo";
      const me: { handle: LiveCall; quiet: boolean } = { handle: null as unknown as LiveCall, quiet: false };
      const mine = () => call === me && !me.quiet;
      call = me;
      liveLook(true);
      who.textContent = "Leo · Live";
      note.textContent = "";
      me.handle = startLiveCall({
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
    live.addEventListener("click", onLive);
    if (synth) synth.onvoiceschanged = () => {}; // asks the browser to load its voice list
    const offDemo = onLeoDemo(play);

    return () => {
      endLive(true);
      stop();
      timers.forEach((id) => window.clearTimeout(id));
      btns.forEach((b, i) => b.removeEventListener("click", onClicks[i]));
      live.removeEventListener("click", onLive);
      offDemo();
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
        </div>
        <div className="demos" role="group" aria-label="Sample calls"><button type="button" className="dm" data-i="0" aria-pressed="false"><span className="pb"><svg className="pl2" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z" /></svg><svg className="ps" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><rect x="3.5" y="3" width="2.4" height="8" rx="1" /><rect x="8.1" y="3" width="2.4" height="8" rx="1" /></svg></span><span><b>Follow-up call</b><small>Sample call · 0:24</small></span><span className="tg2">Real estate</span><span className="pr"></span></button><button type="button" className="dm" data-i="1" aria-pressed="false"><span className="pb"><svg className="pl2" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z" /></svg><svg className="ps" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><rect x="3.5" y="3" width="2.4" height="8" rx="1" /><rect x="8.1" y="3" width="2.4" height="8" rx="1" /></svg></span><span><b>Admission enquiry</b><small>Sample call · 0:20</small></span><span className="tg2">Education</span><span className="pr"></span></button><button type="button" className="dm" data-i="2" aria-pressed="false"><span className="pb"><svg className="pl2" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z" /></svg><svg className="ps" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><rect x="3.5" y="3" width="2.4" height="8" rx="1" /><rect x="8.1" y="3" width="2.4" height="8" rx="1" /></svg></span><span><b>Renewal call</b><small>Sample call · 0:22</small></span><span className="tg2">Insurance</span><span className="pr"></span></button><button type="button" className="dm" data-i="3" aria-pressed="false"><span className="pb"><svg className="pl2" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z" /></svg><svg className="ps" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><rect x="3.5" y="3" width="2.4" height="8" rx="1" /><rect x="8.1" y="3" width="2.4" height="8" rx="1" /></svg></span><span><b>Test drive booking</b><small>Sample call · 0:18</small></span><span className="tg2">Automotive</span><span className="pr"></span></button><button type="button" className="dm" data-i="4" aria-pressed="false"><span className="pb"><svg className="pl2" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z" /></svg><svg className="ps" width="16" height="16" viewBox="0 0 14 14" fill="currentColor"><rect x="3.5" y="3" width="2.4" height="8" rx="1" /><rect x="8.1" y="3" width="2.4" height="8" rx="1" /></svg></span><span><b>Appointment booking</b><small>Sample call · 0:17</small></span><span className="tg2">Healthcare</span><span className="pr"></span></button></div>
      </div>
    </section>
  );
}
