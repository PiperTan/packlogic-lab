# PackLogic Lab

Engineering-grade battery system calculators and global safety compliance guides for ESS integrators, pack builders, and technical buyers.

## Local Development

```bash
npm install
npm test        # Run Vitest calculation unit tests
npm run dev     # Start local dev server (http://localhost:4321)
npm run build   # Build static production site to dist/
```

## $0 Deployment (Cloudflare Pages — Recommended)

1. Push this repository to GitHub (private or public).
2. Log into [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select this repository and configure:
   - **Framework preset:** `Astro`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Click **Save and Deploy** — live globally with free HTTPS in ~60 seconds.
5. Attach your custom domain (e.g., `packlogiclab.com`) under **Custom domains** and submit `https://packlogiclab.com/sitemap-index.xml` to Google Search Console.

## $0 Alternative Deployment (Vercel)

1. Import the GitHub repo in [Vercel](https://vercel.com/new).
2. Vercel auto-detects Astro (`npm run build` → `dist`). Click **Deploy**.

## Wiring Live Email Capture (Phase 2 Checklist Waitlist)

Both waitlist forms (`/tools/pack-calculator` and `/standards`) are currently client-side preview stubs so you have zero backend dependencies. When ready to go live:
- Create a free form endpoint on **Formspree** or **Buttondown**, and add `action="https://formspree.io/f/<your-id>" method="POST"` to the `<form>` tags (and remove the `e.preventDefault()` preview handler).
