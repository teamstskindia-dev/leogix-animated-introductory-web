# Leogix — animated introductory website (frontend)

Next.js 16 (App Router) + Tailwind CSS 4 + Lenis smooth scrolling.
Its API is the TSK backend (the Leogix SaaS API): Contact us and the Sales page's live call talk to it from the browser.

## Run

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_VOICE_API_URL to the TSK backend, e.g. http://localhost:8585
npm run dev                  # http://localhost:4220, and the Sales page at http://localhost:4220/products/sales
```

Production: `npm run build && npm start`.

The Sales page's **Talk to Leo** live call needs `NEXT_PUBLIC_VOICE_API_URL` (the TSK voice backend) and the server-only
`VISITOR_SAMPLE_SECRET` (from the TSK super-admin page *Visitor Voice Sample*) in `.env.local`; see `.env.example` and
`src/lib/sales/liveCall.ts`. Without them the sample calls still work.

## Structure

One Next.js app with two pages, each under its own root layout (route groups):

| URL | Folder | Stylesheet |
|---|---|---|
| `/` | `src/app/(site)/` | `globals.css` (Tailwind) |
| `/products/sales` | `src/app/(sales)/products/sales/` | `sales.css` (the original Sales page stylesheet) |

The two stylesheets share class names (`.stage`, `.cta`, `.talk`...) and style `h1`/`a`/`body` differently, so they
must never load on the same page. Moving between two root layouts is a full page load, which keeps them apart: add
Sales sub-pages inside `(sales)/products/sales/`, not next to the homepage. The Sales sections are in
`src/components/sales/` and their data in `src/lib/sales/`; its images, PWA icons and service worker are in
`public/products/sales/`, and its PWA manifest is the Route Handler `manifest.webmanifest/route.ts`.

Both pages use the same floating navbar, `src/components/Dock.tsx` (styles in `Dock.module.css`, a CSS Module so it
works under either stylesheet). Each page passes its variant; its links, the screen edge it floats on (`position`, plus
`heroPosition` over the hero and `phonePosition` on phones: Sales floats at the top over the hero on wider screens
and at the bottom everywhere else) and its size (`size: "small"` on Sales) are set per page in `src/lib/nav.ts`, and its distance from that edge is `--edge` / `--edge-solid` in `Dock.module.css`.

### Homepage sections

Every section is laid out on a **1440px artboard** and scaled to the viewport width (`--k`, set on `<html>` by an
inline script before first paint), so positions match the design at any width.

| Section | File | Motion |
|---|---|---|
| Hero | `src/components/Hero.tsx`, `HeroRibbon.tsx` | 5-layer blurred sine ribbon on canvas |
| About | `src/components/About.tsx` | word-by-word scroll reveal, icon tiles spring in |
| Product family | `src/components/Flow.tsx` | gradient rope drawn by scroll, ring rides the tip, nodes wake as it passes; Sales/Ask icons link out |
| Stats bento | `src/components/Stats.tsx`, `TallSilk.tsx` | silk bands drifting on the dark card |
| Beliefs | `src/components/Beliefs.tsx` | glow bar steps row to row with scroll |
| Trust | `src/components/Trust.tsx` | tiles stagger in |
| CTA + footer | `src/components/End.tsx` | drifting gradient mesh, giant wordmark rises |
| Floating nav | `src/components/Dock.tsx` | glass → solid → compact → hidden, products menu (shared with Sales) |
| Smooth scroll | `src/components/SmoothScroll.tsx` | Lenis + smooth `#anchor` links |
| Contact us | `src/components/ContactModal.tsx`, `ContactForm.tsx` | dialog posting to the TSK backend's `POST /api/v1/public/contact` (checks and sending: `src/lib/useContactForm.ts`) |
| Book a demo (Sales page) | `src/components/sales/SalesContactHost.tsx`, `SalesContact.tsx` | the same request for Leogix Sales, in a popup on the Sales page; every demo button opens it |
| Pickers | `src/components/pickers/` | searchable country (flag) and language lists, shared by Contact us and Talk to Leo |

Design tokens (Urbanist, Aurora gradient `#FFB547 → #FF6A5B → #E9408F → #8B5CF6 → #3B82F6`) are in
`src/app/(site)/globals.css`; all copy and links are in `src/lib/content.ts`.
