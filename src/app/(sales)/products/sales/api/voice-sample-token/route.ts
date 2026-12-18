import { createHmac, randomBytes } from "node:crypto";

/**
 * POST /products/sales/api/voice-sample-token: a one-time token for the live "Talk to Leo" demo.
 *
 * The browser hands it to the voice backend (POST /api/v1/public/voice-sample/session), which checks the signature,
 * so a demo can only be started through this website. Format, from the backend's docs/visitor-voice-sample.md:
 * "v1." + base64url(JSON{ n, iat, exp }) + "." + base64url(HMAC-SHA256(secret, "v1." + payload)), valid 60 s, used once.
 * The secret (VISITOR_SAMPLE_SECRET, made on the backend's "Visitor Voice Sample" settings page) stays on this server.
 */

export const dynamic = "force-dynamic";

const TOKEN_LIFETIME_S = 60;

const noStore = { "Cache-Control": "no-store" };

/** Only this site's own pages may ask: other sites can't mint tokens through a visitor's browser. */
function fromThisSite(req: Request): boolean {
  // Set by the browser itself, so a page on another site can't fake it.
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = req.headers.get("origin");
  if (!origin) return process.env.NODE_ENV !== "production"; // curl / scripts while developing
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0].trim();
  try {
    return host !== "" && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!fromThisSite(req)) {
    return Response.json({ error: "Not allowed." }, { status: 403, headers: noStore });
  }
  const secret = process.env.VISITOR_SAMPLE_SECRET?.trim();
  if (!secret) {
    return Response.json({ error: "The voice demo is not set up yet." }, { status: 503, headers: noStore });
  }
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({ n: randomBytes(16).toString("hex"), iat: now, exp: now + TOKEN_LIFETIME_S }),
  ).toString("base64url");
  const signature = createHmac("sha256", secret).update(`v1.${payload}`).digest("base64url");
  return Response.json({ token: `v1.${payload}.${signature}` }, { headers: noStore });
}
