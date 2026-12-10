# Leogix Sales — frontend

The Leogix Sales page (`leogix-sigma.vercel.app/sales`), rebuilt in Next.js 16. It is served at
**leogix.com/products/sales**: this app runs with `basePath: "/products/sales"`, and the main Leogix site
(the parent `frontend/` folder) rewrites that path here.

```bash
npm install
npm run dev     # http://localhost:4222/products/sales
```

Open it through the main site (http://localhost:4220/products/sales) so links back to the Leogix homepage work.

- `src/app/sales.css` is the original page's stylesheet, unchanged apart from the self-hosted Urbanist font.
- `src/components/` has one component per section, in page order. Each ports that section's script from the
  original page into a `useEffect` (entrance, floating cards, parallax, scroll-driven WhatsApp chat, RI Mode
  switch, feature animations, sample calls, industry switcher, pricing toggle, FAQ).
- `src/lib/content.ts` holds the RI Mode rows, sample calls and industry chats; `src/lib/site.ts` the base path
  and links. Images are in `public/assets` and `public/media`.

Config (`.env.local`, see `.env.example`): `NEXT_PUBLIC_SALES_API_URL` (the sales-backend API) and
`NEXT_PUBLIC_SALES_LOGIN_URL` (where "Log in" goes).
