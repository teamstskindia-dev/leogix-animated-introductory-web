import { TSK_API_URL, errorMessage } from "@/lib/tskApi";

/**
 * Contact us (components/ContactModal.tsx): POST <TSK backend>/api/v1/public/contact. The backend saves the request
 * (the SaaS admin's "Contact Requests" page) and emails the team; its contract is the backend's docs/contact-requests.md.
 */

export type ContactProduct = "sales" | "ask" | "support" | "ecosystem";
/** Where the popup was opened from: the homepage itself, or a Sales page demo button (/?contact=sales). */
export type ContactSource = "homepage" | "sales_page";

export type ContactPayload = {
  name: string;
  email: string;
  /** With its country code, E.164 ("+919876543210"). */
  phone: string;
  company?: string;
  message?: string;
  product: ContactProduct;
  /** Leogix Sales only (required there): the language they want support in, by its English name ("Tamil"). */
  preferredLanguage?: string;
  source: ContactSource;
  website?: string; // honeypot — must stay empty
};

export async function sendContact(payload: ContactPayload): Promise<{ id: string | null }> {
  const res = await fetch(`${TSK_API_URL}/api/v1/public/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as { data?: { id?: string | null } };
  if (!res.ok) {
    if (res.status === 429) throw new Error("Too many messages from here. Please wait a minute and try again.");
    throw new Error(errorMessage(body) ?? "Something went wrong. Please try again.");
  }
  return { id: body.data?.id ?? null };
}
