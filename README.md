# Leogix — animated introductory website (frontend)

Next.js 16 (App Router) + Tailwind CSS 4 + Lenis smooth scrolling.
The API lives in the companion repo **leogix-animated-introductory-web-only-backend** (NestJS).

## Run

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL to the backend, e.g. http://localhost:4221/api
npm run dev                  # http://localhost:4220
```

Production: `npm run build && npm start`.

## Structure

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
| Floating nav | `src/components/Dock.tsx` | glass → solid → compact → hidden, products menu |
| Smooth scroll | `src/components/SmoothScroll.tsx` | Lenis + smooth `#anchor` links |
| Talk to us | `src/components/ContactModal.tsx` | dialog posting to `POST /api/contact` |

Design tokens (Urbanist, Aurora gradient `#FFB547 → #FF6A5B → #E9408F → #8B5CF6 → #3B82F6`) are in
`src/app/globals.css`; all copy and links are in `src/lib/content.ts`.
