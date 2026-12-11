/**
 * PWA install: colours for the manifest, and the rules that decide whether the "Install Our Sales App"
 * popup may show. Everything that touches window/localStorage is guarded so it is safe to import from
 * server code and never throws (private mode, storage disabled, quota errors).
 */

export const PWA_THEME = "#FFFBF8"; // --bg in sales.css
export const PWA_BACKGROUND = "#FFFBF8";

/** After the popup is closed it stays hidden for exactly this long. */
export const DISMISS_FOR_MS = 5 * 24 * 60 * 60 * 1000;

export const STORAGE_KEYS = {
  /** "1" once the app has been installed on this device: the popup never shows again. */
  installed: "leogix-sales:pwa-installed",
  /** Epoch ms of the last dismissal. */
  dismissedAt: "leogix-sales:pwa-dismissed-at",
  /** sessionStorage: "1" once the popup has been shown in this browsing session. */
  shownThisSession: "leogix-sales:pwa-shown",
} as const;

/** Chromium's install event (not in the DOM typings). */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    /** Set by the inline script in layout.tsx if the event fires before React has hydrated. */
    __leogixInstallPrompt?: BeforeInstallPromptEvent | null;
  }
  interface Navigator {
    /** iOS Safari: true inside a home-screen web app. */
    standalone?: boolean;
  }
}

/** How this browser can install the app. */
export type InstallPlatform =
  | "native" // Chromium (Android, desktop Chrome/Edge): beforeinstallprompt -> native dialog
  | "ios" // iOS / iPadOS: Share -> Add to Home Screen
  | "macos" // Safari 17+ on macOS: File -> Add to Dock
  | "unsupported";

function readStorage(store: "local" | "session", key: string): string | null {
  try {
    return (store === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(store: "local" | "session", key: string, value: string): void {
  try {
    (store === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    /* storage unavailable: the popup still works for this page view */
  }
}

export const markInstalled = () => writeStorage("local", STORAGE_KEYS.installed, "1");
export const markDismissed = (now = Date.now()) => writeStorage("local", STORAGE_KEYS.dismissedAt, String(now));
export const markShownThisSession = () => writeStorage("session", STORAGE_KEYS.shownThisSession, "1");

/** True when this page is running as the installed app. */
export function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: window-controls-overlay)").matches ||
    window.matchMedia?.("(display-mode: minimal-ui)").matches ||
    window.navigator.standalone === true
  );
}

export function detectPlatform(): InstallPlatform {
  if (typeof window === "undefined") return "unsupported";
  const ua = navigator.userAgent;
  // in-app browsers (Instagram, Facebook, LinkedIn...) cannot install web apps
  if (/FBAN|FBAV|Instagram|LinkedInApp|Line\/|Twitter|Snapchat/i.test(ua)) return "unsupported";
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (iOS) return "ios";
  if ("onbeforeinstallprompt" in window) return "native";
  const safari = /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Firefox/.test(ua);
  const version = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
  if (safari && /Macintosh/.test(ua) && version >= 17) return "macos";
  return "unsupported";
}

export interface InstallState {
  installed: boolean;
  standalone: boolean;
  dismissedAt: number | null;
  shownThisSession: boolean;
}

export function readInstallState(): InstallState {
  const raw = readStorage("local", STORAGE_KEYS.dismissedAt);
  const dismissedAt = raw !== null && Number.isFinite(Number(raw)) ? Number(raw) : null;
  return {
    installed: readStorage("local", STORAGE_KEYS.installed) === "1",
    standalone: isRunningStandalone(),
    dismissedAt,
    shownThisSession: readStorage("session", STORAGE_KEYS.shownThisSession) === "1",
  };
}

/**
 * The popup rules: never once installed (or when running as the app), at most once per session, and not
 * until DISMISS_FOR_MS has passed since the last close. A dismissal time in the future (clock changed) counts
 * as "just dismissed".
 */
export function shouldShowInstallPopup(state: InstallState, now = Date.now()): boolean {
  if (state.installed || state.standalone || state.shownThisSession) return false;
  if (state.dismissedAt === null) return true;
  const elapsed = now - state.dismissedAt;
  return elapsed >= DISMISS_FOR_MS;
}
