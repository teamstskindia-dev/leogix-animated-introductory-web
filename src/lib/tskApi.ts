/**
 * The TSK backend (the Leogix SaaS API) that this site talks to straight from the browser: the live voice demo
 * (lib/sales/liveCall.ts) and Contact us (lib/api.ts). Its origin, without /api; the routes add /api/v1/public/….
 * Its CORS list must include this site's origin (the backend's VISITOR_SAMPLE_ORIGINS).
 */
export const TSK_API_URL = (process.env.NEXT_PUBLIC_VOICE_API_URL ?? "http://localhost:8585").replace(/\/$/, "");

/** The message of a failed reply: Nest's `message` (a string or a list of them), else null. */
export function errorMessage(body: unknown): string | null {
  const raw = (body as { message?: unknown } | null)?.message;
  const msg = Array.isArray(raw) ? raw[0] : raw;
  return typeof msg === "string" && msg.trim() ? msg : null;
}
