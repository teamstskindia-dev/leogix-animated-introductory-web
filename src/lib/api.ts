export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4221/api").replace(/\/$/, "");

export type ContactPayload = {
  name: string;
  email: string;
  company?: string;
  product?: string;
  message?: string;
  website?: string; // honeypot — must stay empty
};

export async function sendContact(payload: ContactPayload): Promise<{ ok: true; id: string }> {
  const res = await fetch(`${API_URL}/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message[0] : data?.message;
    throw new Error(typeof msg === "string" ? msg : "Something went wrong. Please try again.");
  }
  return data;
}
