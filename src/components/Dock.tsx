"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Chevron } from "./icons";
import { LOGO, PRODUCTS } from "@/lib/content";
import { DOCK, PHONE_QUERY, type DockPosition, type DockVariant } from "@/lib/nav";
import { ARTBOARD, cn, onScrollResize, prefersReducedMotion } from "@/lib/utils";
import { HANDOFF_EVENT, heroPinPhases } from "@/lib/heroPin";
import s from "./Dock.module.css";

/** Where each page's hero ends and where its closing CTA card is: the Dock turns solid past the one, hides at the other. */
function pageMarks(variant: DockVariant) {
  if (variant === "home") {
    const hero = document.getElementById("home");
    const end = document.getElementById("endStage");
    if (!hero || !end) return null;
    // the hero is pinned, so "past the hero" means its waves have dissolved into About
    const pin = hero.closest(".hero-pin");
    return {
      pastHero: () => (pin ? heroPinPhases(pin).fade > 0.5 : hero.getBoundingClientRect().bottom < innerHeight * 0.75),
      // once the CTA card has fully scrolled into view (desktop and phone layouts)
      atEnd: () => {
        const cta = end.querySelector<HTMLElement>(".cta");
        return !!cta && cta.getBoundingClientRect().bottom + 20 * (end.clientWidth / ARTBOARD) < innerHeight;
      },
    };
  }
  const how = document.getElementById("how");
  const cta = document.getElementById("demo");
  if (!how || !cta) return null;
  return {
    // the hero is pinned while How slides over it: past it once How covers the bottom quarter of the screen
    pastHero: () => how.getBoundingClientRect().top < innerHeight * 0.75,
    atEnd: () => cta.getBoundingClientRect().bottom + 20 < innerHeight,
  };
}

/** How long the Dock takes to slide off one edge before it comes back in at the other (heroPosition). */
const SWAP_OUT_MS = 320;

/**
 * Floating pill nav, the same on every page (links and top/bottom position, also for phones, per page in
 * lib/nav.ts): glass over the hero, solid once you scroll past it, collapses to compact while scrolling down,
 * hides over the footer. With a heroPosition it floats on another edge over the hero and moves edges on the way.
 */
export default function Dock({ variant }: { variant: DockVariant }) {
  const nav = DOCK[variant];
  const phonePosition = nav.phonePosition ?? nav.position;
  const ref = useRef<HTMLElement>(null);
  const hover = useRef(false);
  const [solid, setSolid] = useState(false);
  const [compact, setCompact] = useState(false);
  const [gone, setGone] = useState(false);
  const [active, setActive] = useState<string | undefined>(nav.home.section);
  const [open, setOpen] = useState(false);

  // the edge on wider screens: heroPosition over the hero, position past it
  const wantSide: DockPosition = nav.heroPosition && !solid ? nav.heroPosition : nav.position;
  const [side, setSide] = useState<DockPosition>(nav.heroPosition ?? nav.position);
  const [swapping, setSwapping] = useState(false); // slid off its edge, on the way to the other one
  const [jump, setJump] = useState(false); // the one frame it jumps between edges, out of sight, without transitions
  const settled = useRef(false); // a page loaded below the hero takes its edge without the slide

  useEffect(() => {
    const raf = requestAnimationFrame(() => (settled.current = true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // moving edges: slide off the current one, jump to the other while out of sight, slide in from there
  useEffect(() => {
    if (wantSide === side) {
      setSwapping(false); // scrolled back before it had left: it comes back in where it was
      return;
    }
    // phones keep phonePosition, so there is nothing to see: just switch
    if (!settled.current || prefersReducedMotion() || window.matchMedia(PHONE_QUERY).matches) {
      setSide(wantSide);
      return;
    }
    setOpen(false);
    setSwapping(true);
    const t = window.setTimeout(() => {
      setJump(true);
      setSide(wantSide);
    }, SWAP_OUT_MS);
    return () => window.clearTimeout(t);
  }, [wantSide, side]);

  // the jump has been laid out off screen at the new edge (no transitions): now let it slide in
  useLayoutEffect(() => {
    if (!jump) return;
    ref.current?.getBoundingClientRect(); // flush the off-screen position so the slide starts from there
    setJump(false);
    setSwapping(false);
  }, [jump]);

  // tell the page which edge the Dock rests on past the hero at this screen size, so things fixed to that edge
  // can make room and #links stop clear of it (<html data-dock="bottom">)
  useEffect(() => {
    const root = document.documentElement;
    const phone = window.matchMedia(PHONE_QUERY);
    const mark = () => {
      root.dataset.dock = phone.matches ? phonePosition : nav.position;
    };
    mark();
    phone.addEventListener("change", mark);
    return () => {
      phone.removeEventListener("change", mark);
      delete root.dataset.dock;
    };
  }, [nav.position, phonePosition]);

  useEffect(() => {
    const marks = pageMarks(variant);
    if (!marks) return;
    const { home, productsSection, links } = DOCK[variant];
    const secs = [home.section, productsSection, ...links.map((l) => l.section)]
      .filter((id): id is string => !!id)
      .map((id) => document.getElementById(id));
    let lastY = window.scrollY;

    const upd = () => {
      const y = window.scrollY;
      const past = marks.pastHero();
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
      setGone(marks.atEnd());
      let cur = home.section;
      secs.forEach((sec) => {
        if (sec && sec.getBoundingClientRect().top < innerHeight * 0.45) cur = sec.id;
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
    addEventListener(HANDOFF_EVENT, upd); // the home hero's hand-off plays without any scrolling
    return () => {
      off();
      removeEventListener(HANDOFF_EVENT, upd);
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [variant]);

  const lk = (sec?: string, extra?: string | false) => cn(s.lk, extra, !!sec && active === sec && s.on);

  return (
    <nav
      ref={ref}
      aria-label="Main"
      className={cn(
        s.dock,
        side === "top" ? s.top : s.bottom,
        phonePosition === "top" ? s.phoneTop : s.phoneBottom,
        nav.size === "small" && s.small,
        variant === "home" && s.home,
        solid && s.solid,
        compact && s.compact,
        (gone || swapping) && s.gone,
        jump && s.jump,
      )}
      onMouseEnter={() => {
        hover.current = true;
        setCompact(false);
      }}
      onMouseLeave={() => (hover.current = false)}
    >
      <span className={s.ex}>
        <a className={s.mk} href={nav.home.href} aria-label="Leogix home">
          <img src={LOGO.mark} alt="" />
        </a>
      </span>
      <a className={lk(nav.home.section, nav.signIn && s.homeLk)} href={nav.home.href}>
        {nav.home.label}
      </a>
      <button
        type="button"
        className={lk(nav.productsSection)}
        aria-expanded={open}
        aria-controls="pmenu"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        Products <Chevron />
      </button>
      {nav.links.map((l) => (
        <a key={l.href} className={lk(l.section, l.hideSm && s.hideSm)} href={l.href}>
          {l.label}
        </a>
      ))}
      {nav.signIn && (
        <a className={s.talk} href={nav.signIn.href} target="_blank" rel="noopener noreferrer">
          {nav.signIn.label}
        </a>
      )}
      <span className={s.ex}>
        <a className={s.talk} href={nav.cta.href}>
          {nav.cta.label}
        </a>
      </span>

      <div id="pmenu" role="menu" className={cn(s.pmenu, open && s.open)}>
        {PRODUCTS.map((p) => (
          <a
            key={p.slug}
            href={p.slug === nav.current ? "#top" : (p.href ?? nav.soonHref)}
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <img src={p.logo} alt="" />
            <span>
              <b>{p.name}</b>
              <small>{p.short}</small>
            </span>
            <i className={p.status === "soon" ? s.soon : undefined}>{p.status === "live" ? "Live" : "Soon"}</i>
          </a>
        ))}
      </div>
    </nav>
  );
}
