"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { SALES_CONTACT_URL } from "@/lib/sales/site";

const loadSalesContact = () => import("./SalesContact");
const SalesContact = dynamic(loadSalesContact, { ssr: false });

/**
 * Opens the Book a demo popup (SalesContact.tsx) on the Sales page itself. Every demo button (Hero, Pricing, FAQ,
 * Cta, Footer, the Dock) is a plain link to SALES_CONTACT_URL: a normal click on one opens the popup here instead of
 * following it, and a link opened in a new tab, or shared, opens the page with the popup (?contact=sales).
 * The popup's code is fetched when the visitor heads for one of those links, or on its first opening.
 */

const isDemoLink = (target: EventTarget | null) =>
  target instanceof Element && target.closest("a")?.getAttribute("href") === SALES_CONTACT_URL;

export default function SalesContactHost() {
  const [open, setOpen] = useState(false);
  /** the popup is mounted from its first opening on, so what was typed stays between openings */
  const [used, setUsed] = useState(false);
  const show = useCallback(() => {
    setUsed(true);
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!isDemoLink(e.target)) return;
      e.preventDefault();
      show();
    };
    const preload = (e: Event) => {
      if (isDemoLink(e.target)) void loadSalesContact();
    };
    document.addEventListener("click", onClick);
    document.addEventListener("pointerover", preload, { passive: true });
    document.addEventListener("focusin", preload);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerover", preload);
      document.removeEventListener("focusin", preload);
    };
  }, [show]);

  // ?contact=sales (a demo link opened in a new tab, or shared): open it once the page has settled, then drop it from
  // the address so a reload doesn't open it again
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("contact") !== "sales") return;
    const t = window.setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("contact");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      show();
    }, 350);
    return () => window.clearTimeout(t);
  }, [show]);

  return used ? <SalesContact open={open} onClose={close} /> : null;
}
