"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { asset, BASE_PATH } from "@/lib/sales/site";
import {
  type BeforeInstallPromptEvent,
  type InstallPlatform,
  detectPlatform,
  markDismissed,
  markInstalled,
  markShownThisSession,
  readInstallState,
  shouldShowInstallPopup,
} from "@/lib/sales/pwa";
import "./install-prompt.css";

/** Give the hero entrance time to play before the popup slides in. */
const SHOW_DELAY_MS = 2500;

type View = "offer" | "ios" | "macos";

/**
 * "Install Our Sales App" popup. Renders nothing on the server and on the first client render (so it can
 * never cause a hydration mismatch); after mount it reads localStorage and decides whether to show:
 * - Chromium (Android, desktop Chrome/Edge): shown once the browser fires beforeinstallprompt, which it does
 *   only while the app is installable and not installed. "Install App" opens the native dialog.
 * - iOS / iPadOS and Safari on macOS: no install API, so "Install App" shows the manual steps instead.
 * - Other browsers (e.g. Firefox): never shown.
 * Closing hides it for 5 days; installing (or opening the installed app) hides it for good on this device.
 */
export default function InstallPrompt() {
  const [view, setView] = useState<View | null>(null);
  const platform = useRef<InstallPlatform>("unsupported");
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const busy = useRef(false);

  // register the service worker (no caching, no fetch handler: see public/products/sales/sw.js)
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(asset("/sw.js"), { scope: BASE_PATH, updateViaCache: "none" })
      .catch(() => {
        /* installation still works without it in current browsers */
      });
  }, []);

  useEffect(() => {
    const state = readInstallState();
    if (state.standalone) {
      // running as the installed app: remember it so the browser tab never offers it again
      markInstalled();
      return;
    }
    platform.current = detectPlatform();

    let timer = 0;
    const scheduleShow = () => {
      if (!shouldShowInstallPopup(readInstallState())) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!shouldShowInstallPopup(readInstallState())) return; // re-check: another tab may have changed it
        if (platform.current === "native" && !deferred.current) return;
        markShownThisSession();
        setView("offer");
      }, SHOW_DELAY_MS);
    };

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault(); // no mini-infobar: our popup (and its 5-day rule) replaces it
      deferred.current = e as BeforeInstallPromptEvent;
      window.__leogixInstallPrompt = deferred.current;
      scheduleShow();
    };
    const onAppInstalled = () => {
      markInstalled();
      deferred.current = null;
      window.__leogixInstallPrompt = null;
      window.clearTimeout(timer);
      setView(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    if (platform.current === "native" && window.__leogixInstallPrompt) {
      // the event fired before hydration and was kept by the inline script in layout.tsx
      deferred.current = window.__leogixInstallPrompt;
      scheduleShow();
    } else if (platform.current === "ios" || platform.current === "macos") {
      scheduleShow();
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const close = useCallback(() => {
    markDismissed();
    setView(null);
  }, []);

  const install = useCallback(async () => {
    if (platform.current === "ios") return setView("ios");
    if (platform.current === "macos") return setView("macos");

    const prompt = deferred.current;
    if (!prompt || busy.current) {
      if (!prompt) setView(null);
      return;
    }
    busy.current = true;
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") markInstalled();
      else markDismissed(); // declined in the native dialog: same 5-day pause as closing the popup
    } catch {
      markDismissed();
    } finally {
      // a prompt event can be used only once
      deferred.current = null;
      window.__leogixInstallPrompt = null;
      busy.current = false;
      setView(null);
    }
  }, []);

  // Escape closes it, like the X
  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, close]);

  if (!view) return null;

  return (
    <div className="pwa-pop" role="dialog" aria-modal="false" aria-labelledby="pwa-title" aria-describedby="pwa-desc">
      <button type="button" className="pwa-x" aria-label="Close" onClick={close}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>

      <div className="pwa-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/pwa/icon-192.png")} alt="" width={52} height={52} />
        <div>
          <strong id="pwa-title">Install Our Sales App</strong>
          <p id="pwa-desc">
            {view === "offer"
              ? "Open Leogix Sales in one tap, in its own window, without the browser."
              : view === "ios"
                ? "Add Leogix Sales to your Home Screen:"
                : "Add Leogix Sales to your Dock:"}
          </p>
        </div>
      </div>

      {view === "offer" && (
        <button type="button" className="pwa-go" onClick={install}>
          Install App
          <i aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16">
              <path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </i>
        </button>
      )}

      {view === "ios" && (
        <>
          <ol className="pwa-steps">
            <li>
              Tap <b>Share</b>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-label="(the Share icon)" role="img">
                <path d="M12 3v12M12 3L8 7M12 3l4 4M7 10H5.5A1.5 1.5 0 004 11.5v8A1.5 1.5 0 005.5 21h13a1.5 1.5 0 001.5-1.5v-8a1.5 1.5 0 00-1.5-1.5H17" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              in the browser bar
            </li>
            <li>
              Choose <b>Add to Home Screen</b>
            </li>
            <li>
              Tap <b>Add</b>
            </li>
          </ol>
          <button type="button" className="pwa-go pwa-ok" onClick={close}>
            Got it
          </button>
        </>
      )}

      {view === "macos" && (
        <>
          <ol className="pwa-steps">
            <li>
              In the menu bar, choose <b>File</b> → <b>Add to Dock</b>
            </li>
            <li>
              Click <b>Add</b>
            </li>
          </ol>
          <button type="button" className="pwa-go pwa-ok" onClick={close}>
            Got it
          </button>
        </>
      )}
    </div>
  );
}
