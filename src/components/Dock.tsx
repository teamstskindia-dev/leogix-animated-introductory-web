"use client";

import { useEffect, useRef, useState } from "react";
import { Chevron } from "./icons";
import { LOGO, PRODUCTS } from "@/lib/content";
import { ARTBOARD, cn, onScrollResize } from "@/lib/utils";
import { heroPinPhases } from "@/lib/heroPin";

const SECTIONS = ["home", "flowStage", "ecoStage", "beliefStage", "trustStage"] as const;

/**
 * Floating pill nav: glass over the hero, solid once you scroll past it,
 * collapses to compact while scrolling down, hides over the footer.
 */
export default function Dock() {
  const ref = useRef<HTMLElement>(null);
  const hover = useRef(false);
  const [solid, setSolid] = useState(false);
  const [compact, setCompact] = useState(false);
  const [gone, setGone] = useState(false);
  const [active, setActive] = useState<string>("home");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("home");
    const end = document.getElementById("endStage");
    if (!hero || !end) return;
    // the hero is pinned, so "past the hero" means its waves have dissolved into About
    const pin = hero.closest(".hero-pin");
    const secs = SECTIONS.map((id) => document.getElementById(id));
    let lastY = window.scrollY;

    const upd = () => {
      const y = window.scrollY;
      const past = pin ? heroPinPhases(pin).fade > 0.5 : hero.getBoundingClientRect().bottom < innerHeight * 0.75;
      setSolid(past);
      // direction is measured against the last position that moved > 6px,
      // so the slow tail of a smooth scroll doesn't flip it back
      if (!past || hover.current) {
        setCompact(false);
        lastY = y;
      } else if (y > lastY + 6) {
        setCompact(true);
        setOpen(false);
        lastY = y;
      } else if (y < lastY - 6) {
        setCompact(false);
        lastY = y;
      }
      // hide over the footer: once the CTA card has fully scrolled into view (desktop and phone layouts)
      const cta = end.querySelector<HTMLElement>(".cta");
      setGone(!!cta && cta.getBoundingClientRect().bottom + 20 * (end.clientWidth / ARTBOARD) < innerHeight);
      let cur = "home";
      secs.forEach((s) => {
        if (s && s.getBoundingClientRect().top < innerHeight * 0.45) cur = s.id;
      });
      setActive(cur);
    };

    const onDocClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    const off = onScrollResize(upd);
    return () => {
      off();
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const lk = (sec: string, extra?: string) => cn("lk", extra, active === sec && "on");

  return (
    <nav
      ref={ref}
      aria-label="Main"
      className={cn("dock", solid && "solid", compact && "compact", gone && "gone")}
      onMouseEnter={() => {
        hover.current = true;
        setCompact(false);
      }}
      onMouseLeave={() => (hover.current = false)}
    >
      <span className="ex">
        <a className="mk" href="#home" aria-label="Leogix home">
          <img src={LOGO.mark} alt="" />
        </a>
      </span>
      <a className={lk("home")} href="#home">
        Home
      </a>
      <button
        type="button"
        className={lk("flowStage")}
        aria-expanded={open}
        aria-controls="pmenu"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        Products <Chevron />
      </button>
      <a className={lk("ecoStage", "hide-sm")} href="#ecoStage">
        How it works
      </a>
      <a className={lk("beliefStage", "hide-sm")} href="#beliefStage">
        Company
      </a>
      <a className={lk("trustStage")} href="#trustStage">
        Trust
      </a>
      <span className="ex">
        <a className="talk" href="#endStage">
          Talk to us
        </a>
      </span>

      <div id="pmenu" role="menu" className={cn("pmenu", open && "open")}>
        {PRODUCTS.map((p) => (
          <a key={p.slug} href="#flowStage" role="menuitem" onClick={() => setOpen(false)}>
            <img src={p.logo} alt="" />
            <span>
              <b>{p.name}</b>
              <small>{p.short}</small>
            </span>
            <i className={p.status === "soon" ? "s" : undefined}>{p.status === "live" ? "Live" : "Soon"}</i>
          </a>
        ))}
      </div>
    </nav>
  );
}
