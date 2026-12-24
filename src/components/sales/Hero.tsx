"use client";

import { useEffect } from "react";
import { SALES_CONTACT_URL } from "@/lib/sales/site";
import { prefersReducedMotion } from "@/lib/sales/leoDemo";
import { useClip } from "@/lib/sales/useClip";
import { META_PATH } from "@/lib/sales/brandIcons";
import { handoff } from "@/lib/handoff";
import { smooth } from "@/lib/heroPin";
import { clamp } from "@/lib/utils";

/** Leo's intro, played by the "Hear the Leo" button (public/voicesamples/leo-intro.mp3). */
const LEO_INTRO = "/voicesamples/leo-intro.mp3";

/** How long the glide plays (ms), the same for everyone however they scroll: the first bit of scrolling plays it
 *  (lib/handoff.ts), the phone rising over the copy to the middle of a white screen as the copy fades out. */
const LIFT_MS = 1400;
/** Wheeling on after the glide scrolls the page this soon (ms) after it has played, pause or no pause. */
const LIFT_TAIL_MS = 200;

/* The story the hero plays, a step for each bit of scrolling, like Kinetic's rows. Six cards pop out beside the phone
 * one after another, left, right, left... (new lead, brochure on WhatsApp, follow-up, call, lead score, site visit),
 * while the phone's screen shows the same step in the app: the leads list, the WhatsApp chat, the live call, then the
 * call's page with its summary. On wide screens the cards stack up round the phone; on phones (MOBILE) each side holds
 * one card, the next card on that side taking its place. The story is a timeline (ms, CUES): a step plays its stretch
 * of it at its own pace, then stands still at its HOLD till the page is scrolled on (or back). */

/** Where each step stands still (ms into the story), its card out and its screen done: step k plays from the step
 *  before's hold to HOLD[k - 1]. The first plays on its own once the phone is in; the rest come with the scrolling. */
const HOLD = [3100, 7200, 8700, 13950, 17500, 19000];
const STEPS = HOLD.length;
/** The pinned run (.hero-run, 265vh in sales.css) in steps: after the glide, a short lead-in, then one step for each
 *  card after the first (STEPS - 1), the last of them as long again before How comes up. The step is the run's height
 *  over LEAD + STEPS - 1 (50vh), so only the CSS height needs changing to give each step more or less scroll. */
const LEAD = 0.3;
/** Scrolled on past more than a step, the steps in between play through in at most this long (ms); back up, the
 *  story rewinds to the step's hold in at most BACK_MS. */
const CATCH_MS = 900, BACK_MS = 600;
/** The call: Rahul picks up at CONNECT and it ends at CALL_END, when the card shows the call's full length. */
const CONNECT = 10000, CALL_END = 13900, CALL_SECONDS = 122;
/** The call's page: the recording plays from PLAY_AT; the lead score counts up to SCORE from SCORE_AT over SCORE_MS. */
const PLAY_AT = 14250, SCORE_AT = 14500, SCORE_MS = 1600, SCORE = 88;
/** Leo types the summary from TYPE_AT, CPS characters a second. */
const SUMMARY = "Rahul wants a 3 BHK in Tower B and his budget is approved. Site visit booked for Sat 19 Dec, 11:00 am.";
const TYPE_AT = 14700, CPS = 50;
const TYPED_AT = TYPE_AT + Math.ceil((SUMMARY.length / CPS) * 1000);
/** On phones a card leaves this long before the next card on its side comes. */
const SWAP = 250;
const MOBILE = "(max-width:760px)";
/** The story starts this long after the phone starts rising (it lands at about 1.35 s). */
const STORY_DELAY = 1200;
/** Reduced motion: the story stands still at its end, every step played. */
const STATIC_T = HOLD[STEPS - 1];
const ON = Infinity;

/** [selector in the stage, class, from, until (default: ON, from then on), until on phones (default: until)]: the class
 *  is on while from <= t < until, t being the time into the story. A selector and class can have more than one window. */
type Cue = [string, string, number, number?, number?];
const CUES: Cue[] = [
  // 1 new lead from Meta (left, top). Screen: Rahul slides into the leads list, Leo takes him and a toast says so
  [".sc-leads", "on", 0, 3200],
  [".c-lead", "on", 300, ON, 7500 - SWAP],
  [".sc-ls", "in", 600, 3800],
  [".sc-new", "asg", 1500, 3800],
  [".sc-toast", "on", 1900, 3300],
  // 2 Leo on WhatsApp (right, top). Screen: the chat; Leo sends the brochure, Rahul asks for a call on 18 Dec
  [".sc-wa", "on", 3200, 9000],
  [".sc-m1", "on", 3550, 9600],
  [".c-wa", "on", 4300, ON, 9200 - SWAP],
  [".c-wa", "read", 4900],
  [".sc-m1", "read", 4900, 9600],
  [".sc-m2", "on", 5400, 9600],
  [".sc-m2", "typed", 6200, 9600],
  [".sc-m3", "on", 6900, 9600],
  // 3 follow-up set for 18 Dec (left, middle). Screen: its notification drops in over the chat
  [".c-follow", "on", 7500, ON, 14350 - SWAP],
  [".sc-nb", "on", 7700, 8900],
  // 4 Leo calls Rahul (right, middle). Screen: ringing, then the live call and its transcript
  [".sc-call", "on", 9000, 14000],
  [".c-call", "on", 9200, ON, 17600 - SWAP],
  [".sc-call", "live", CONNECT, 14600],
  [".sc-t1", "on", 10400, 14600],
  [".sc-t2", "on", 11300, 14600],
  [".sc-t3", "on", 12200, 14600],
  [".sc-t4", "on", 13100, 14600],
  [".c-call", "done", CALL_END],
  // 5 lead score (left, bottom). Screen: the call's page; the recording plays and Leo writes the summary
  [".sc-sum", "on", 14000],
  [".sc-sum", "playing", PLAY_AT],
  [".c-score", "on", 14350],
  [".sc-sm", "writing", PLAY_AT, TYPED_AT],
  [".sc-sm", "typing", TYPE_AT],
  [".sc-sm", "done", TYPED_AT],
  [".sc-l1", "on", TYPED_AT + 100],
  [".sc-l2", "on", TYPED_AT + 300],
  [".sc-l3", "on", TYPED_AT + 500],
  [".sc-l4", "on", TYPED_AT + 700],
  // 6 site visit booked (right, bottom). Screen: "Meeting booked" on the recording, then the page scrolls to the next step
  [".c-visit", "on", 17600],
  [".sc-sum", "mtg", 17900],
  [".sc-sum", "up", 18300],
  [".sc-nx", "on", 18550],
];

/** Heights (% of the wave box) of the call recording's waveform bars, as in the app. */
const WAVE = [
  33.3, 60, 86.7, 46.7, 73.3, 100, 40, 66.7, 93.3, 53.3, 80, 26.7, 60, 86.7, 100, 46.7, 33.3, 73.3, 93.3, 60,
  40, 80, 100, 53.3, 66.7, 33.3, 86.7, 60, 46.7, 73.3, 93.3, 40, 66.7, 53.3, 80, 33.3, 60, 86.7, 46.7, 26.7,
];
/** Waveform bars (pills, centred on the wave's middle line). While the audio plays each one bounces between --lo and
 *  --hi of its height on its own tempo, fixed per bar, so the grey and orange copies of the recording stay in step. */
const bars = (n: number) => WAVE.slice(0, n).map((h, i) => (
  <i
    key={i}
    style={{
      ["--h" as string]: `${h}%`,
      ["--lo" as string]: (0.15 + ((i * 7) % 5) * 0.06).toFixed(2),
      ["--hi" as string]: Math.min(1.5, 100 / h).toFixed(2),
      ["--dur" as string]: `${(0.5 + ((i * 37) % 11) * 0.06).toFixed(2)}s`,
      ["--del" as string]: `${(-((i * 53) % 17) * 0.09).toFixed(2)}s`,
    }}
  />
));
const REC_BARS = bars(40), CALL_BARS = bars(28);

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const BACK = <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>;
const PHONE_PATH = "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2";
const CHAT_PATH = "M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z";
const CALENDAR = <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="m9 15 2 2 4-4" /></>;

/** Hero: headline, and the phone playing Leo's story with its cards popping up round it (entrance, the glide that
 *  brings the phone to the middle of the screen on the first scroll, the story's steps as the page scrolls on over
 *  the pinned run below the hero, parallax). */
export default function Hero() {
  // "Hear the Leo": the button plays and pauses Leo's intro
  const intro = useClip();
  const hearing = intro.playing;

  useEffect(() => {
    const reduce = prefersReducedMotion();
    // entrance: everything marked .rise slides in once the page has painted
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => document.body.classList.add("ready"));
    });

    const stage = document.getElementById("stage")!;
    const phone = document.getElementById("phone")!;
    const cards = Array.from(stage.querySelectorAll<HTMLElement>(".card"));
    const one = (sel: string) => stage.querySelector<HTMLElement>(sel)!;
    const callTimes = Array.from(stage.querySelectorAll<HTMLElement>("[data-call-time]"));
    const scoreNum = one(".c-score .n"), scoreBar = one(".c-score .meter i");
    const rec = one(".sc-sum"), recTime = one(".sc-rt"), typed = one(".sc-ty");
    const feeds = Array.from(stage.querySelectorAll<HTMLElement>(".sc-feed"));

    // the cues, by element and class: each group is on while t is in any of its windows
    const byKey = new Map<string, { els: HTMLElement[]; cls: string; wins: [number, number, number][]; on: boolean }>();
    for (const [sel, cls, from, until = ON, phoneUntil = until] of CUES) {
      let g = byKey.get(`${sel}|${cls}`);
      if (!g) byKey.set(`${sel}|${cls}`, (g = { els: Array.from(stage.querySelectorAll<HTMLElement>(sel)), cls, wins: [], on: false }));
      g.wins.push([from, until, phoneUntil]);
    }
    const groups = Array.from(byKey.values());
    const mq = matchMedia(MOBILE);
    let small = mq.matches;

    /** Scrolls a chat feed to its newest message: the list moves up as far as the last one shown runs past the feed. */
    const fit = (feed: HTMLElement) => {
      const list = feed.firstElementChild as HTMLElement;
      let bottom = 0;
      for (const m of Array.from(list.children) as HTMLElement[]) {
        if (m.classList.contains("on")) bottom = m.offsetTop + m.offsetHeight;
      }
      list.style.transform = `translateY(${-Math.max(0, bottom + 8 - feed.clientHeight)}px)`;
    };

    let shownSec = -1, shownScore = -1, shownPlayed = -1, shownRec = -1, shownChars = -1;
    /** Shows the story as it stands t ms into the loop. */
    const apply = (t: number) => {
      let moved = false;
      for (const g of groups) {
        const on = g.wins.some(([from, until, phoneUntil]) => t >= from && t < (small ? phoneUntil : until));
        if (on === g.on) continue;
        g.on = on;
        for (const el of g.els) el.classList.toggle(g.cls, on);
        moved = true;
      }
      if (moved) feeds.forEach(fit);

      // the call's timer, on its card and its screen: from the moment Rahul picks up; once it ends, its full length
      const sec = t >= CALL_END ? CALL_SECONDS : Math.max(0, Math.floor((t - CONNECT) / 1000));
      if (sec !== shownSec) {
        shownSec = sec;
        for (const el of callTimes) el.textContent = mmss(sec);
      }
      // the lead score counts up as its card pops out
      const score = Math.round(SCORE * (1 - (1 - clamp01((t - SCORE_AT) / SCORE_MS)) ** 3));
      if (score !== shownScore) {
        shownScore = score;
        scoreNum.textContent = String(score);
        scoreBar.style.width = `${score}%`;
      }
      // the recording plays: its bars fill orange and its time counts up
      const played = Math.min(CALL_SECONDS, Math.max(0, (t - PLAY_AT) / 1000));
      if (played !== shownPlayed) {
        shownPlayed = played;
        rec.style.setProperty("--plx", (played / CALL_SECONDS).toFixed(4));
        const whole = Math.floor(played);
        if (whole !== shownRec) {
          shownRec = whole;
          recTime.textContent = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
        }
      }
      // Leo types the summary
      const chars = Math.min(SUMMARY.length, Math.max(0, Math.floor(((t - TYPE_AT) / 1000) * CPS)));
      if (chars !== shownChars) {
        shownChars = chars;
        typed.textContent = SUMMARY.slice(0, chars);
      }
    };

    // the clock: t runs on to the hold of the step the page is scrolled to (goal), that step at the story's own pace
    // and any before it faster (fast), or back to it when the page has gone back up. It only runs while frames do, so
    // a hidden tab pauses it
    let t = 0, goal = 0, step = 0, fast = 1, raf = 0, last = 0;
    /** Where step k starts playing: the hold of the step before it. */
    const from = (k: number) => (k > 1 ? HOLD[k - 2] : 0);
    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(64, now - last));
      last = now;
      if (goal > t) t = Math.min(goal, t + dt * (t < from(step) ? fast : 1));
      else t = Math.max(goal, t - dt * fast);
      apply(t);
      raf = t === goal ? 0 : requestAnimationFrame(frame);
    };
    /** Plays the story on (or back) to step k's hold. */
    const go = (k: number) => {
      step = k;
      goal = HOLD[k - 1];
      fast = goal >= t ? Math.max(1, (from(k) - t) / CATCH_MS) : Math.max(1, (t - goal) / BACK_MS);
      if (!raf && t !== goal) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    apply(reduce ? STATIC_T : 0);
    // crossing the phone breakpoint: the cards on each side change
    const onMq = () => {
      small = mq.matches;
      apply(reduce ? STATIC_T : t);
    };
    mq.addEventListener("change", onMq);

    // the steps, like Kinetic's rows: the hero stays pinned while the page scrolls through the empty run below it,
    // and how far into the run it is decides the step, so a wheel, a trackpad and a touch screen all play it alike,
    // and back up it plays in reverse. The first step is the hero's own (and stays while the glide plays)
    const hero = document.getElementById("top")!;
    const run = document.getElementById("heroRun")!;
    let started = false; // the phone is in and the story has started
    const scrolledTo = () => {
      const into = hero.offsetHeight - run.getBoundingClientRect().top; // px scrolled since the top of the page
      const each = run.offsetHeight / (LEAD + STEPS - 1);
      return Math.min(STEPS, Math.max(1, 1 + Math.floor(into / each + 1 - LEAD)));
    };
    const onStep = () => {
      if (!started) return;
      const k = scrolledTo();
      if (k !== step) go(k);
    };
    if (!reduce) {
      window.addEventListener("scroll", onStep, { passive: true });
      window.addEventListener("resize", onStep);
    }

    // scroll reveal: the phone rises in when the stage comes into view, and a beat later the story plays to the step
    // the page is scrolled to
    let delay = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || e.intersectionRatio < 0.35) return;
      io.disconnect();
      stage.classList.add("in");
      if (reduce) return;
      delay = window.setTimeout(() => {
        started = true;
        onStep();
      }, STORY_DELAY);
    }, { threshold: [0, 0.35] });
    io.observe(stage);

    // the glide, like the homepage's hero (lib/handoff.ts): the hero is pinned, one screen tall, and the first bit of
    // scrolling plays it on its own, over LIFT_MS, without the page moving. The phone and its cards rise over the
    // copy till the phone sits mid-screen (sales.css works out where, from --lift-from), the story's first step on it;
    // the copy stays just where it is and fades out, and the hero turns white. Scrolling on plays the steps, then How
    // slides over the pinned hero; scrolling back up at the top plays the glide back
    const copy = hero.querySelector<HTMLElement>(".copy")!;
    const white = hero.querySelector<HTMLElement>(".hero-white")!;
    const fade = hero.querySelector<HTMLElement>(".hero-fade")!;
    /** Where the phone's middle is before the glide, in px down the hero, from the layout (the phone's entrance and
     *  the parallax move it on screen): the stage's top plus the phone's middle in the scaled stage. */
    const measureLift = () => {
      const stageScale = parseFloat(getComputedStyle(stage).scale) || 1;
      const phoneScale = parseFloat(getComputedStyle(phone).scale) || 1;
      const mid = stage.offsetTop + (phone.offsetTop + (phone.offsetHeight * phoneScale) / 2) * stageScale;
      hero.style.setProperty("--lift-from", `${mid.toFixed(1)}px`);
    };
    /** Poses the hero at progress p of the glide. */
    const lift = (p: number) => {
      hero.style.setProperty("--lp", smooth(p).toFixed(4));
      fade.style.opacity = String(1 - smooth(clamp(p / 0.6)));
      white.style.opacity = String(smooth(clamp(p / 0.7)));
      // the copy doesn't move: it only fades out as the phone comes over it
      const out = smooth(clamp(p / 0.6));
      copy.style.opacity = out ? String(1 - out) : "";
      copy.style.pointerEvents = out > 0.5 ? "none" : "";
      hero.classList.toggle("lifted", p > 0);
    };
    measureLift();
    let alive = true;
    document.fonts?.ready.then(() => alive && measureLift()); // the stage moves once the copy's font has loaded
    window.addEventListener("resize", measureLift);
    const offLift = handoff(hero.closest<HTMLElement>(".hero-stack") ?? hero, lift, LIFT_MS, LIFT_TAIL_MS);

    // a #top anchor resolves to the pinned hero's stuck position, not the page top, so scroll there by hand
    const onTopLink = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href="#top"]');
      if (!a) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    };
    document.addEventListener("click", onTopLink);

    // subtle parallax
    const parallax = !reduce && matchMedia("(pointer:fine)").matches;
    const onMove = (e: MouseEvent) => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      phone.style.translate = `${x * -10}px ${y * -6}px`;
      cards.forEach((c, i) => {
        const d = (i % 2 ? 1 : -1) * (14 + i * 4);
        c.style.translate = `${x * d}px ${y * d * 0.6}px`;
      });
    };
    if (parallax) window.addEventListener("mousemove", onMove);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      io.disconnect();
      window.clearTimeout(delay);
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", onMq);
      window.removeEventListener("scroll", onStep);
      window.removeEventListener("resize", onStep);
      if (parallax) window.removeEventListener("mousemove", onMove);
      alive = false;
      window.removeEventListener("resize", measureLift);
      offLift();
      document.removeEventListener("click", onTopLink);
    };
  }, []);

  return (
    <>
      <header className="hero" id="top">
        <div className="grain"></div>
        {/* the white the hero turns as the glide plays (Hero's effect) */}
        <div className="hero-white"></div>

        <div className="copy">
          <h1 className="rise" style={{ transitionDelay: ".12s" }}>From first lead to final sale.<span className="l2">Leo <span className="g">runs it all.</span></span></h1>
          <p className="sub rise" style={{ transitionDelay: ".2s" }}>Leo manages every lead, call, WhatsApp chat, follow-up and meeting, for any industry. Run it in RI&nbsp;Mode, or switch to Manual and stay in control.</p>
          <div className="acts rise" style={{ transitionDelay: ".28s" }}>
            <a className="go" href={SALES_CONTACT_URL}>Get started <i><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" /></svg></i></a>
            <button className={`hear${hearing ? " live" : ""}`} id="hear" type="button" aria-pressed={hearing} onClick={intro.toggle}>
              <span className="pl">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                  {hearing ? <path d="M3.5 2.5h2.5v9H3.5zM8 2.5h2.5v9H8z" /> : <path d="M4 2.5v9l7-4.5z" />}
                </svg>
              </span>
              <span>Hear the Leo</span>
              <span className="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </button>
            <audio ref={intro.ref} src={LEO_INTRO} preload="none" />
          </div>
        </div>

        <div className="stage" id="stage">
          <div className="arc rise" style={{ transitionDelay: ".3s" }}><div className="glow"></div></div>

          <div className="phone fly" id="phone">
            <span className="side s1"></span><span className="side s2"></span><span className="side s3"></span>
            <div className="screen" role="img" aria-label="Leogix Sales app: Leo takes a new lead from Meta, sends the brochure on WhatsApp, calls on the follow-up date and writes the call's summary">
              <div className="island"></div>
              <div className="status"><span>9:41</span><span className="icons"><svg width="17" height="11" viewBox="0 0 17 11" fill="#1A1D23"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg><svg width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="#1A1D23" strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 4a9 9 0 0 1 12 0M3.8 6.4a5.6 5.6 0 0 1 7.4 0" /><circle cx="7.5" cy="9" r="1" fill="#1A1D23" stroke="none" /></svg><svg width="25" height="12" viewBox="0 0 25 12" fill="none"><rect x=".5" y=".5" width="21" height="11" rx="3.5" stroke="#1A1D23" opacity=".4" /><rect x="2" y="2" width="16" height="8" rx="2" fill="#1A1D23" /><path d="M23 4v4" stroke="#1A1D23" strokeWidth="1.5" strokeLinecap="round" opacity=".5" /></svg></span></div>

              {/* A: the leads list. Rahul's row slides in at the top (.in), Leo takes him (.asg), a toast says so */}
              <div className="scr sc-leads">
                <div className="sc-top">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h11" /></svg>
                  <span className="sc-ws">SR</span><span>Sky Rise</span>
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                  <span className="sc-sp"></span>
                  <span className="sc-bell"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9" /><path d="M10 20a2 2 0 0 0 4 0" /></svg></span>
                  <span className="sc-me">AD</span>
                </div>
                <div className="sc-lh"><b>Leads</b><small>Today · 24</small></div>
                <div className="sc-chips"><span>All 24</span><span>New 3</span><span>✦ Leo 18</span><span>Hot 6</span></div>
                <div className="sc-ls">
                  <div className="sc-row sc-new">
                    <span className="sc-ia"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d={META_PATH} /></svg></span>
                    <div><b>Rahul Sharma<em>New</em></b><small>Meta ads · 3 BHK · just now</small></div>
                    <span className="sc-who"><span className="sc-un">Unassigned</span><span className="sc-leo">✦ Leo</span></span>
                  </div>
                  <div className="sc-row"><span className="sc-ia sc-g">PM</span><div><b>Priya Mehta</b><small>WhatsApp · 2 BHK · 12 min</small></div><span className="sc-leo">✦ Leo</span></div>
                  <div className="sc-row"><span className="sc-ia sc-v">AV</span><div><b>Arjun Verma</b><small>Website · Villa · 1 h</small></div><span className="sc-hu">Shivam</span></div>
                  <div className="sc-row"><span className="sc-ia sc-a">NK</span><div><b>Neha Kapoor</b><small>Inbound call · 3 BHK · 3 h</small></div><span className="sc-leo">✦ Leo</span></div>
                </div>
                <div className="sc-toast"><span className="sc-lv">✦</span>Rahul assigned to Leo<small>· in 3 s</small></div>
              </div>

              {/* B: the WhatsApp chat. Leo sends the brochure (read), Rahul types and asks for a call, Leo confirms; then
                  the follow-up's notification drops in */}
              <div className="scr sc-wa">
                <div className="sc-wt">
                  {BACK}
                  <span className="sc-ia sc-o">RS</span>
                  <div><b>Rahul Sharma</b><small>Shree Kunj Greens</small></div>
                  <span className="sc-sp"></span>
                  <span className="sc-ib"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={PHONE_PATH} /></svg></span>
                  <span className="sc-ib"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg></span>
                </div>
                <div className="sc-bar"><span className="sc-lp"><i></i>Leo is replying</span><span className="sc-tko">Take over</span></div>
                <div className="sc-feed sc-wf">
                  <div>
                    <span className="sc-day">Today</span>
                    <div className="sc-m sc-bub sc-leo-b sc-m1"><span className="sc-lb">Leo</span>Hi Rahul ji! Thanks for your interest. Here&apos;s the brochure.<span className="sc-pdf"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg>Shree Kunj Greens brochure.pdf</span><span className="sc-tm">10:31<span className="sc-tk">✓✓</span></span></div>
                    <div className="sc-m sc-slot sc-m2">
                      <span className="sc-typing"><i></i><i></i><i></i></span>
                      <div className="sc-bub"><span className="sc-lb">Rahul</span>Thanks! Can you call me on 18 Dec?<span className="sc-tm">10:34</span></div>
                    </div>
                    <div className="sc-m sc-bub sc-leo-b sc-m3"><span className="sc-lb">Leo</span>Sure! I&apos;ll call you on Fri, 18 Dec at 10:30 am.<span className="sc-tm">10:34<span className="sc-tk">✓✓</span></span></div>
                  </div>
                </div>
                <div className="sc-nb">
                  <span className="sc-ap"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{CALENDAR}</svg></span>
                  <div><span className="sc-ah"><span>Leogix Sales</span><span>now</span></span><b>Follow-up scheduled</b><small>Leo will call Rahul · Fri 18 Dec, 10:30 am</small></div>
                </div>
              </div>

              {/* C: the live call. Ringing, then live (.live): the timer runs, the waveform moves, the transcript comes in */}
              <div className="scr sc-call">
                <div className="sc-dt">{BACK}<div><small>Rahul Sharma · Follow-up</small><b>Leo is calling Rahul</b></div></div>
                <div className="sc-bar"><span className="sc-lp"><i></i>Leo is on the call</span><span className="sc-tko">Take over</span></div>
                <div className="sc-cc">
                  <div className="sc-cr">
                    <span className="sc-ca">RS</span>
                    <div><b>Rahul Sharma</b><span className="sc-st"><span className="sc-rg">Ringing…</span><span className="sc-tmr"><i></i><span data-call-time>00:00</span></span></span></div>
                    <span className="sc-tag">18 Dec · 10:30 am</span>
                  </div>
                  <div className="sc-cw">{CALL_BARS}</div>
                </div>
                <div className="sc-feed sc-tf">
                  <div>
                    <div className="sc-m sc-tb sc-leo-b sc-t1"><span className="sc-lb">Leo</span>Hi Rahul, Leo from Sky Rise. Is this a good time?</div>
                    <div className="sc-m sc-tb sc-t2"><span className="sc-lb">Rahul</span>Yes! I liked the 3 BHK in the brochure.</div>
                    <div className="sc-m sc-tb sc-leo-b sc-t3"><span className="sc-lb">Leo</span>Great. Shall I book a site visit this Saturday?</div>
                    <div className="sc-m sc-tb sc-t4"><span className="sc-lb">Rahul</span>Saturday 11 am works for me.</div>
                  </div>
                </div>
              </div>

              {/* D: the call's page. The recording plays (.playing), Leo writes the summary (.writing, .typing, .done),
                  what Leo learned pops in, "Meeting booked" (.mtg), then the page scrolls up (.up) to the next step */}
              <div className="scr sc-sum">
                <div className="sc-in">
                  <div className="sc-dt">{BACK}<div><small>Rahul Sharma · Timeline</small><b>Call with Rahul Sharma</b></div></div>
                  <div className="sc-pc">
                    <div className="sc-p1"><span className="sc-bk"><span className="sc-rec">Call recording</span><span className="sc-mb">Meeting booked</span></span>Leo · 18 Dec, 10:30 am</div>
                    <div className="sc-p2">
                      <span className="sc-pb"><svg className="sc-pp" width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z" /></svg><span className="sc-ps"><i></i><i></i></span></span>
                      <span className="sc-pw"><span>{REC_BARS}</span><span className="sc-pg">{REC_BARS}</span></span>
                    </div>
                    <div className="sc-p3"><span className="sc-rt">0:00</span><span className="sc-x">1×</span><span>2:02</span></div>
                  </div>
                  <div className="sc-tabs"><span>Details</span><span className="sc-act">Summary</span><span>Transcript</span><span>QA</span></div>
                  <div className="sc-sm">
                    <div className="sc-sh"><span>✦ RI Summary</span><span className="sc-wr">Leo is writing the summary…</span></div>
                    <div className="sc-sb"><span className="sc-gh">{SUMMARY}</span><span className="sc-sk"><i></i><i></i><i></i></span><span><span className="sc-ty"></span><i className="sc-caret"></i></span></div>
                  </div>
                  <div className="sc-lr">
                    <span className="sc-l1"><small>Needs</small><b>3 BHK</b></span>
                    <span className="sc-l2"><small>Budget</small><b>Approved</b></span>
                    <span className="sc-l3"><small>Timeline</small><b>This month</b></span>
                    <span className="sc-l4"><small>Mood</small><b>Keen</b></span>
                  </div>
                  <div className="sc-nx"><small>Next step</small><p>Site visit on Sat 19 Dec, 11:00 am. WhatsApp reminder at 8:00 am.</p></div>
                </div>
              </div>
            </div>
          </div>

          {/* the story's cards, in story order (Hero's effect pops them out): left, right, left... */}
          <div className="card l c-lead"><span className="av"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d={META_PATH} /></svg></span><div><span className="k">New lead</span><b>Rahul Sharma</b><small>via Meta ads · just now</small></div><span className="nw"><i></i>New</span></div>

          <div className="card r c-wa"><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={CHAT_PATH} /></svg></span><div><b>Brochure sent</b><small>on WhatsApp by Leo</small></div><span className="tick">✓✓</span></div>

          <div className="card l c-follow"><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /><path d="M12 7v5l3 2" /></svg></span><div><span className="k">Follow-up set</span><b>Fri 18 Dec · 10:30 am</b><small>Leo will call Rahul</small></div></div>

          <div className="card r c-call"><span className="av">RS</span><div><span className="k"><span className="k1">Calling</span><span className="k2">Call ended</span></span><b>Rahul Sharma</b><small>Leo · 18 Dec follow-up</small></div><div className="live"><span className="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span className="t" id="timer" data-call-time>00:00</span></div></div>

          <div className="card l c-score"><div className="row"><span className="k" style={{ color: "var(--grey)" }}>Lead score</span><span className="hot">Hot</span></div><div className="row"><b className="sc"><span className="n">{SCORE}</span><span className="of"> / 100</span></b></div><div className="meter"><i></i></div></div>

          <div className="card r c-visit"><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{CALENDAR}</svg></span><div><span className="k" style={{ color: "#15803D" }}>Site visit booked</span><b>Sat 19 Dec · 11:00 am</b><small>Rahul Sharma · Shree Kunj Greens</small></div></div>
        </div>
        <div className="hero-fade"></div>
      </header>
      {/* the pinned run: empty space the page scrolls through while the hero stays pinned and plays its steps */}
      <div className="hero-run" id="heroRun" aria-hidden="true" />
    </>
  );
}
