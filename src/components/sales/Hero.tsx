"use client";

import { useEffect } from "react";
import { asset, SALES_CONTACT_URL } from "@/lib/sales/site";
import { prefersReducedMotion } from "@/lib/sales/leoDemo";
import { useClip } from "@/lib/sales/useClip";
import { pinToViewportBottom } from "@/lib/sales/stickyPin";
import { META_PATH } from "@/lib/sales/brandIcons";

/** Leo's intro, played by the "Hear the Leo" button (public/voicesamples/leo-intro.mp3). */
const LEO_INTRO = "/voicesamples/leo-intro.mp3";

/** Waveform bars of the call player in phone-call.jpg, measured from the image: [left %, width %, height %] of the wave box. */
const WAVE: [number, number, number][] = [
  [0.00, 1.88, 33.3], [2.63, 1.50, 60.0], [4.89, 1.88, 86.7], [7.52, 1.88, 46.7], [10.15, 1.50, 73.3],
  [12.41, 1.88, 100.0], [15.04, 1.88, 40.0], [17.67, 1.88, 66.7], [20.30, 1.50, 93.3], [22.56, 1.88, 53.3],
  [25.19, 1.88, 80.0], [27.82, 1.50, 26.7], [30.08, 1.88, 60.0], [32.71, 1.88, 86.7], [35.34, 1.50, 100.0],
  [37.59, 1.88, 46.7], [40.23, 1.88, 33.3], [42.86, 1.88, 73.3], [45.49, 1.50, 93.3], [47.74, 1.88, 60.0],
  [50.38, 1.88, 40.0], [53.01, 1.50, 80.0], [55.26, 1.88, 100.0], [57.89, 1.88, 53.3], [60.53, 1.50, 66.7],
  [62.78, 1.88, 33.3], [65.41, 1.88, 86.7], [68.05, 1.88, 60.0], [70.68, 1.50, 46.7], [72.93, 1.88, 73.3],
  [75.56, 1.88, 93.3], [78.20, 1.50, 40.0], [80.45, 1.88, 66.7], [83.08, 1.88, 53.3], [85.71, 1.50, 80.0],
  [87.97, 1.88, 33.3], [90.60, 1.88, 60.0], [93.23, 1.88, 86.7], [95.86, 1.50, 46.7], [98.12, 1.88, 26.7],
];
const CALL_SECONDS = 122; // the 2:02 shown in the player

/** The bars, centred on the wave's middle line; while the call plays each one bounces up and down from there
 *  between --lo and --hi of its height (pill bars, like a voice waveform), on its own tempo (fixed per bar, so the grey and orange copies stay in step). */
const BARS = WAVE.map(([l, w, h], i) => (
  <i
    key={i}
    style={{
      left: `${l}%`,
      width: `${w}%`,
      ["--h" as string]: `${h}%`,
      ["--lo" as string]: (0.15 + ((i * 7) % 5) * 0.06).toFixed(2),
      ["--hi" as string]: Math.min(1.5, 100 / h).toFixed(2),
      ["--dur" as string]: `${(0.5 + ((i * 37) % 11) * 0.06).toFixed(2)}s`,
      ["--del" as string]: `${(-((i * 53) % 17) * 0.09).toFixed(2)}s`,
    }}
  />
));

/* The card wheel. The cards (in DOM order: new lead, follow-up, calling, brochure, lead score, meeting) pop in one
 * after another at the bottom left, then all six keep revolving clockwise round the phone without stopping: up the
 * left side, over the top behind the phone (smaller and a little faded, like the far side of a ring), down the right
 * side and under the bottom in front of the phone, at full size and opacity. The wheel position W grows steadily with
 * time; card i has gone pos = W + 1 - i turns round it (6 turns = one lap; below 0 it has not popped in yet). The
 * ring itself (radii, centre, depth, whether cards pass behind the phone) comes from CSS variables on .stage, so each
 * breakpoint can set its own. */
/** Where the cards pop in and each lap starts, in degrees on the ring (decreasing = clockwise): the bottom left. */
const ENTRY_DEG = 225;
/** Cards cross the top (mostly hidden behind the phone) and the bottom (where they would crowd) this many times
 *  faster than they move along the sides. */
const TOP_BOOST = 3, BOTTOM_BOOST = 3;
/** At cruising speed one card follows another every 4 s, so a lap of all six takes 24 s. */
const SPACING_MS = 4000;
/** The wheel spins up first so it fills quickly: it starts this many times faster, easing to cruising speed over
 *  about this long (1 = no spin-up). */
const INTRO_BOOST = 5, INTRO_EASE_MS = 1800;
/** The first card pops in this long after the phone starts rising (it lands at about 1.35 s). */
const WHEEL_DELAY = 1200;
/** On phones the story starts at its 4th card: the first three (new lead, follow-up, calling) are already round the
 *  phone, fading in over this long (ms) as it rises, and after WHEEL_DELAY the wheel starts turning, with no spin-up,
 *  from W = 2, so the brochure is the first card to pop in. */
const MOBILE = "(max-width:760px)", MOBILE_START_W = 2, MOBILE_FADE_MS = 700;
/** Reduced motion: the wheel stands still at this position (all six round the phone, one behind it). */
const STATIC_W = 5;
/** Where the new lead came from: a different source each lap, swapped while the card is behind the phone. */
const LEAD_SOURCES = [["meta", "via Meta ads"], ["wa", "via WhatsApp"], ["call", "Inbound call"]] as const;
const SCORE = 88;
const CARD = { lead: 0, call: 2, wa: 3, score: 4 };
/** Samples of the ring for the lookup table that keeps the cards' speed steady. */
const TRACK_SAMPLES = 720;

const backOut = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/** Hero: headline, the phone with the live call and the card wheel around it (entrance, wheel, parallax). */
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

    // the call in the phone plays once the phone has landed: bars fill orange, the time counts up, then it loops
    const screen = phone.querySelector<HTMLElement>(".screen")!;
    const plxTime = document.getElementById("plxTime")!;
    let callRaf = 0, callDelay = 0, callStart = 0, shown = -1;
    const frame = (now: number) => {
      const t = ((now - callStart) / 1000) % (CALL_SECONDS + 1.5); // 1.5 s rest at the end before it starts again
      const sec = Math.min(CALL_SECONDS, t);
      screen.style.setProperty("--plx", String(sec / CALL_SECONDS));
      const whole = Math.floor(sec);
      if (whole !== shown) {
        shown = whole;
        plxTime.textContent = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
      }
      callRaf = requestAnimationFrame(frame);
    };
    const startCall = () => {
      if (reduce) return;
      window.clearTimeout(callDelay);
      callDelay = window.setTimeout(() => {
        screen.classList.add("playing");
        callStart = performance.now();
        shown = -1;
        callRaf = requestAnimationFrame(frame);
      }, 1500);
    };
    const stopCall = () => {
      window.clearTimeout(callDelay);
      cancelAnimationFrame(callRaf);
      screen.classList.remove("playing");
      screen.style.setProperty("--plx", "0");
      plxTime.textContent = "0:00";
    };

    // live call timer on the Calling card; it starts again from 00:00 each time the card comes round
    const timer = document.getElementById("timer")!;
    let s = 0;
    const resetTimer = () => {
      s = 0;
      timer.textContent = "00:00";
    };
    const tick = window.setInterval(() => {
      s = (s + 1) % 600;
      timer.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    }, 1000);

    // the card wheel (see ENTRY_DEG): ring and card sizes are read from the page, again on resize
    const N = cards.length;
    const lead = cards[CARD.lead], leadSrc = lead.querySelector<HTMLElement>(".src")!;
    const wa = cards[CARD.wa];
    const scoreNum = cards[CARD.score].querySelector<HTMLElement>(".n")!;
    const scoreBar = cards[CARD.score].querySelector<HTMLElement>(".meter i")!;
    let behindPhone = true, depth = 0, apexAt = 0;
    let sizes: [number, number][] = [];
    // the ring as a lookup table, one lap from the entry point: points along it (an ellipse, its top and bottom radii
    // set apart), the sine of each one's angle (1 over the top, -1 under the bottom) and the share of the lap's time
    // spent up to it, so the cards move at a steady speed whatever the ring's shape, only faster over the top and bottom
    const tx = new Float32Array(TRACK_SAMPLES + 1), ty = new Float32Array(TRACK_SAMPLES + 1);
    const tsin = new Float32Array(TRACK_SAMPLES + 1), tt = new Float32Array(TRACK_SAMPLES + 1);
    const measure = () => {
      const cs = getComputedStyle(stage);
      const v = (name: string) => parseFloat(cs.getPropertyValue(name)) || 0;
      const rx = v("--ring-rx"), cy = v("--ring-cy"), ryt = v("--ring-ryt"), ryb = v("--ring-ryb");
      behindPhone = v("--ring-behind") > 0;
      depth = v("--ring-depth");
      for (let k = 0; k <= TRACK_SAMPLES; k++) {
        const a = ((ENTRY_DEG - (360 * k) / TRACK_SAMPLES) * Math.PI) / 180, sin = Math.sin(a);
        tx[k] = rx * Math.cos(a);
        ty[k] = cy - (sin > 0 ? ryt : ryb) * sin;
        tsin[k] = sin;
        const speed = 1 + (TOP_BOOST - 1) * Math.max(0, sin) ** 3 + (BOTTOM_BOOST - 1) * Math.max(0, -sin) ** 3;
        tt[k] = k ? tt[k - 1] + Math.hypot(tx[k] - tx[k - 1], ty[k] - ty[k - 1]) / speed : 0;
      }
      const total = tt[TRACK_SAMPLES] || 1;
      for (let k = 0; k <= TRACK_SAMPLES; k++) tt[k] /= total;
      apexAt = tt[Math.round(((ENTRY_DEG - 90) / 360) * TRACK_SAMPLES)]; // when in a lap a card is right over the top
      sizes = cards.map((c) => [c.offsetWidth, c.offsetHeight]);
    };
    /** The point at share f (0..1) of a lap's time: [x, y, sine of its angle]. */
    const at = (f: number) => {
      let lo = 0, hi = TRACK_SAMPLES;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (tt[mid] <= f) lo = mid;
        else hi = mid;
      }
      const u = Math.min(1, Math.max(0, (f - tt[lo]) / (tt[hi] - tt[lo] || 1)));
      return [tx[lo] + (tx[hi] - tx[lo]) * u, ty[lo] + (ty[hi] - ty[lo]) * u, tsin[lo] + (tsin[hi] - tsin[lo]) * u];
    };

    const lastLap = cards.map(() => NaN);
    let shownScore = -1, read = false;
    const hide = (c: HTMLElement) => {
      c.style.opacity = "0";
      c.style.visibility = "hidden";
    };
    /** Puts the cards where wheel position w has them; fade (0..1) dims them all, for the phone's fade-in. */
    const place = (w: number, fade = 1) => {
      cards.forEach((c, i) => {
        const pos = w + 1 - i; // turns gone round the ring since this card popped in
        if (pos < 0) return hide(c);

        // laps are counted from the top, where the card is behind the phone: fresh details for each lap are swapped
        // in there, out of sight (lap -1 runs from the pop-in up to the first time over the top)
        const lap = Math.floor(pos / N - apexAt);
        const sinceTop = pos - (lap + apexAt) * N; // turns since it last went over the top
        if (lap !== lastLap[i]) {
          lastLap[i] = lap;
          if (i === CARD.lead) {
            const [src, label] = LEAD_SOURCES[(lap + 1) % LEAD_SOURCES.length];
            lead.dataset.src = src;
            leadSrc.textContent = label;
          } else if (i === CARD.call) resetTimer();
        }

        // depth: full size under the bottom (in front of the phone), smaller over the top (behind it, a little faded)
        const [x, y, sin] = at((pos % N) / N);
        let scale = 1 - (depth * (1 + sin)) / 2, alpha = 1 - 0.15 * Math.max(0, sin) ** 3;
        const popped = Math.min(1, pos / 0.35); // the pop-in at the bottom left takes the first 0.35 of a turn
        if (popped < 1) {
          scale *= 0.6 + 0.4 * backOut(popped);
          alpha *= Math.min(1, pos / 0.3);
        }
        const behind = behindPhone && sin > 0;

        // per-card touches: the lead score counts up as its card pops in and again as it comes out from behind the
        // phone each lap; the brochure's ticks turn blue a moment after it pops in, and again each lap
        if (i === CARD.score) {
          const v = Math.round(SCORE * (lap < 0 ? popped : Math.min(1, sinceTop / 0.8)));
          if (v !== shownScore) {
            shownScore = v;
            scoreNum.textContent = String(v);
            scoreBar.style.width = `${v}%`;
          }
        } else if (i === CARD.wa && (lap < 0 ? pos >= 0.5 : sinceTop >= 1) !== read) {
          read = !read;
          wa.classList.toggle("read", read);
        }

        const [cw, ch] = sizes[i];
        c.style.transform = `translate(${(x - cw / 2).toFixed(1)}px,${(y - ch / 2).toFixed(1)}px) scale(${scale.toFixed(3)})`;
        c.style.opacity = (alpha * fade).toFixed(3);
        c.style.zIndex = behind ? "4" : "6";
        c.style.visibility = "visible";
      });
    };

    // the wheel turns steadily, after a short spin-up: its speed starts INTRO_BOOST times the cruising speed and eases
    // down to it, so W runs ahead by the time saved. Time only builds up while frames run (a hidden tab pauses it).
    // On phones (MOBILE) it starts from MOBILE_START_W instead, standing still for the first `wait` ms.
    let wheelRaf = 0, wheelDelay = 0, elapsed = 0, last = 0, startW = -1, boost = INTRO_BOOST, wait = 0;
    const turn = (now: number) => {
      elapsed += Math.min(64, now - last);
      last = now;
      const t = Math.max(0, elapsed - wait); // time spent turning
      const ahead = (boost - 1) * INTRO_EASE_MS * (1 - Math.exp(-t / INTRO_EASE_MS));
      place(startW + (t + ahead) / SPACING_MS, wait ? Math.min(1, elapsed / MOBILE_FADE_MS) : 1);
      wheelRaf = requestAnimationFrame(turn);
    };
    const startWheel = () => {
      const small = matchMedia(MOBILE).matches;
      startW = small ? MOBILE_START_W : -1;
      boost = small ? 1 : INTRO_BOOST;
      wait = small ? WHEEL_DELAY : 0;
      const go = () => {
        measure();
        elapsed = 0;
        last = performance.now();
        wheelRaf = requestAnimationFrame(turn);
      };
      window.clearTimeout(wheelDelay);
      cancelAnimationFrame(wheelRaf);
      if (small) {
        go(); // the first three cards fade in with the phone
        wheelDelay = window.setTimeout(measure, WHEEL_DELAY); // again once fonts have settled
      } else wheelDelay = window.setTimeout(go, WHEEL_DELAY); // fonts have settled by then
    };
    const stopWheel = () => {
      window.clearTimeout(wheelDelay);
      cancelAnimationFrame(wheelRaf);
      cards.forEach(hide);
      lastLap.fill(NaN);
    };

    measure();
    if (reduce) place(STATIC_W);
    const onResize = () => {
      measure(); // a running wheel picks the new track up on its next frame
      if (reduce) place(STATIC_W);
    };
    window.addEventListener("resize", onResize);

    // scroll reveal: the phone rises in, then the wheel starts with the new lead popping in when the stage comes into
    // view (on phones the first three cards are there already, and the brochure pops in first); it resets once the
    // stage has left the screen, so it plays again on the next visit
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.35) {
        if (stage.classList.contains("in")) return;
        stage.classList.add("in");
        startCall();
        if (!reduce) startWheel();
      } else if (!e.isIntersecting) {
        stage.classList.remove("in");
        stopCall();
        if (!reduce) stopWheel();
      }
    }, { threshold: [0, 0.35] });
    io.observe(stage);

    // sticky pin: stick at the offset where the hero's bottom meets the viewport bottom
    const unpin = pinToViewportBottom(document.getElementById("top")!);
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
      stopCall();
      window.clearTimeout(wheelDelay);
      cancelAnimationFrame(wheelRaf);
      window.removeEventListener("resize", onResize);
      window.clearInterval(tick);
      if (parallax) window.removeEventListener("mousemove", onMove);
      unpin();
      document.removeEventListener("click", onTopLink);
    };
  }, []);

  return (
    <header className="hero" id="top">
      <div className="grain"></div>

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
          <div className="screen">
            <div className="island"></div>
            <div className="status"><span>9:41</span><span className="icons"><svg width="17" height="11" viewBox="0 0 17 11" fill="#1A1D23"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg><svg width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="#1A1D23" strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 4a9 9 0 0 1 12 0M3.8 6.4a5.6 5.6 0 0 1 7.4 0" /><circle cx="7.5" cy="9" r="1" fill="#1A1D23" stroke="none" /></svg><svg width="25" height="12" viewBox="0 0 25 12" fill="none"><rect x=".5" y=".5" width="21" height="11" rx="3.5" stroke="#1A1D23" opacity=".4" /><rect x="2" y="2" width="16" height="8" rx="2" fill="#1A1D23" /><path d="M23 4v4" stroke="#1A1D23" strokeWidth="1.5" strokeLinecap="round" opacity=".5" /></svg></span></div>
            <img src={asset("/media/phone-call.jpg")} alt="Leogix Sales app showing Leo's call with Rahul Sharma: site visit booked, AI summary and what Leo learned" />
            {/* the call player playing over the screenshot: pause icon, played bars turn orange, time counts up */}
            <div className="plx" aria-hidden="true">
              <span className="plx-btn"><i></i><i></i></span>
              <span className="plx-wave">
                <span className="plx-bars">{BARS}</span>
                <span className="plx-bars hot">{BARS}</span>
              </span>
              <span className="plx-time" id="plxTime">0:00</span>
            </div>
          </div>
        </div>

        {/* the card wheel, in story order (Hero's effect turns it): new lead, follow-up, calling, brochure, lead score, meeting */}
        <div className="card c-lead" data-src="meta"><span className="av"><svg className="i-meta" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d={META_PATH} /></svg><svg className="i-wa" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" /></svg><svg className="i-call" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg></span><div><span className="k">New lead</span><b>Rahul Sharma</b><small><span className="src">via Meta ads</span> · just now</small></div><span className="nw"><i></i>New</span></div>

        <div className="card c-follow"><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /><path d="M12 7v5l3 2" /></svg></span><div><span className="k">Follow-up set</span><b>Day 3 · 10:30 am</b><small>Leo will call Rahul</small></div></div>

        <div className="card c-call"><span className="av">RS</span><div><span className="k" style={{ color: "var(--orange)" }}>Calling</span><b>Rahul Sharma</b><small>Leo · Day 3 follow-up</small></div><div className="live"><span className="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span className="t" id="timer">00:00</span></div></div>

        <div className="card c-wa"><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" /></svg></span><div><b>Brochure sent</b><small>on WhatsApp by Leo</small></div><span className="tick">✓✓</span></div>

        <div className="card c-score"><div className="row"><span className="k" style={{ color: "var(--grey)" }}>Lead score</span><span className="hot">Hot</span></div><div className="row"><b className="sc"><span className="n">{SCORE}</span><span className="of"> / 100</span></b></div><div className="meter"><i></i></div></div>

        <div className="card c-visit"><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="m9 15 2 2 4-4" /></svg></span><div><span className="k" style={{ color: "#15803D" }}>Meeting booked</span><b>Sat 11 Oct · 11:00 am</b><small>Rahul Sharma · Demo call</small></div></div>
      </div>
      <div className="hero-fade"></div>
    </header>
  );
}
