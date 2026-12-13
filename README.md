# PackLogic Lab

Engineering-grade battery system calculators and global safety compliance guides for ESS integrators, pack builders, and technical buyers.

## Local Development

```bash
npm install
npm test        # Run Vitest calculation unit tests
npm run check   # Run Astro + TypeScript diagnostics
npm run dev     # Start local dev server (http://localhost:4321)
npm run build   # Build static production site to dist/
```

## $0 Deployment (Cloudflare Workers Static Assets — Recommended)

This repository includes `wrangler.jsonc` configured for **Cloudflare Workers Static Assets** (`./dist`).

1. Push changes to GitHub (`https://github.com/PiperTan/packlogic-lab`).
2. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Import a repository**.
3. Authorize GitHub and select `PiperTan/packlogic-lab`:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
4. Click **Deploy** — live globally with free HTTPS at `https://packlogic-lab.packlogiclab.workers.dev` (and auto-deploys on every push to `main`).
5. Attach your custom domain (e.g., `packlogiclab.com`) under Worker **Settings → Domains & Routes**, then submit `https://packlogiclab.com/sitemap-index.xml` to Google Search Console.

## Wiring Live Email Capture (Phase 2 Checklist Waitlist)

Both waitlist forms (`/tools/pack-calculator` and `/standards`) are currently client-side preview stubs so you have zero backend dependencies. When ready to go live:
- Create a free form endpoint on **Formspree** or **Buttondown**, and add `action="https://formspree.io/f/<your-id>" method="POST"` to the `<form>` tags (and remove the `e.preventDefault()` preview handler).
