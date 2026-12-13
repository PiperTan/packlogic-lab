# PackLogic Lab MVP Implementation Plan

> **For agentic workers:** Execute task-by-task using strict TDD for all calculation logic (`src/lib/*`), clean commits per task, and fresh build + live verification before completion.

**Goal:** Build and verify the deploy-ready **PackLogic Lab** Phase 1 static website (Astro + React + Tailwind CSS + TypeScript + Vitest) featuring the flagship **BMS Pack Architecture, Protection & Pre-Charge Calculator**, SEO engineering documentation, and Phase 2 International Standards & Spec Audit hooks.

**Architecture:** Astro 5 static site (`output: 'static'`) with `@astrojs/react`, `@tailwindcss/vite`, and `@astrojs/sitemap`. Pure engineering calculation logic is isolated in `src/lib/` (`chemistries.ts`, `presets.ts`, `battery-math.ts`, `format-summary.ts`) and 100% unit-tested with Vitest before UI integration. Interactive calculator runs as a React island (`src/components/PackCalculator.tsx`) embedded in `/tools/pack-calculator`, while `/` and `/standards` render pure static HTML for fast load and Google SEO.

**Tech Stack:** Astro 5, React 19, Tailwind CSS v4 (`@tailwindcss/vite`), TypeScript (strict), Vitest, `@astrojs/sitemap`.

---

## File Structure

- `package.json`, `tsconfig.json`, `astro.config.mjs`, `vitest.config.ts`, `.gitignore` — Project config & static build setup
- `src/styles/global.css` — Tailwind v4 entry + engineering datasheet typography & tabular-nums utilities
- `src/lib/chemistries.ts` — LFP, NMC, Sodium-Ion, and Custom cell chemistry profiles
- `src/lib/presets.ts` — 5 one-click system presets (12V RV, 48V Residential ESS, 400V Rack, 800V C&I BESS, 1500V Utility String)
- `src/lib/battery-math.ts` — Pure engineering math (`calculatePackSpecs`, `calculateProtectionSpecs`, `calculatePrechargeSpecs`, `evaluateEngineeringWarnings`, `runFullCalculation`)
- `src/lib/format-summary.ts` — Copyable plain-text engineering specification summary formatter
- `src/lib/__tests__/battery-math.test.ts` — Comprehensive Vitest unit test suite covering all physics formulas, edge cases, presets, and warnings
- `src/layouts/BaseLayout.astro` — Shared SEO `<head>` (canonical, OpenGraph, meta), clean header nav, and footer with engineering disclaimer
- `src/components/PackCalculator.tsx` — Interactive 3-in-1 calculator React island (presets, inputs, validation, live results dashboard, warnings, copy-summary button)
- `src/pages/index.astro` — Brand home page with hero, preset quick-launch cards, and Phase 1/Phase 2 roadmap
- `src/pages/tools/pack-calculator.astro` — Flagship tool page hosting `<PackCalculator client:load />`, SEO engineering guides, FAQ, and Phase 2 Checklist email hook
- `src/pages/standards.astro` — Phase 2 Safety & International Standards preview hub (`UL 1973`, `IEC 62619`, `UN38.3`, `EU Battery Passport`, Remote Spec Review)
- `public/robots.txt` — Search engine crawl configuration referencing sitemap
- `README.md` — Local development & 0-cost Cloudflare Pages / Vercel deployment instructions

---

### Task 1: Scaffold Astro 5 + React + Tailwind v4 + Vitest Project
- Create `package.json`, `tsconfig.json`, `astro.config.mjs`, `vitest.config.ts`, `.gitignore`, `src/styles/global.css`, and `public/robots.txt`.
- Run `npm install` and confirm `npx vitest --version` and `npx astro --version` work cleanly.
- Commit scaffold.

### Task 2: TDD — Chemistry Profiles, System Presets & Core Pack/Protection/Pre-Charge Engine
- **Step 1 (RED):** Write `src/lib/__tests__/battery-math.test.ts` covering:
  - Chemistry defaults (LFP, NMC, SIB) and preset validity
  - 48V 16S1P 280Ah LFP pack specs (voltage window, kWh, internal resistance, Joule heat loss, LV safety class)
  - 800V & 1500V BESS pack specs (HV & HV-1500 safety classes)
  - Protection & conductor sizing (125% continuous duty, standard DC fuse selection, LV vs HV fuse types, dual AWG/mm² cable lookup, >400A parallel runs note)
  - Exact RC pre-charge math ($R_{\text{time}} = t_{95\%} / (3C)$, $R_{\text{inrush}} = V / I_{\text{max}}$, E12 standard resistor selection, $E_{\text{pulse}} = \frac{1}{2}CV^2$, peak inrush current, actual $3\tau/5\tau$ timing)
  - Engineering warnings (HV > 60V, HV > 1000V, inrush-limited pre-charge time extension, pulse energy > 50J, high C-rate)
  - Input validation (rejecting zero/negative/NaN inputs cleanly)
  - Plain-text summary formatting (`formatEngineeringSummary`)
- **Step 2 (Verify RED):** Run `npm test` and confirm tests fail because modules do not exist yet.
- **Step 3 (GREEN):** Implement `src/lib/chemistries.ts`, `src/lib/presets.ts`, `src/lib/battery-math.ts`, and `src/lib/format-summary.ts`.
- **Step 4 (Verify GREEN):** Run `npm test` and confirm 100% pass with zero errors.
- **Step 5:** Commit calculation engine & tests.

### Task 3: Shared Layout, Home Page & Phase 2 Standards Hub
- Create `src/layouts/BaseLayout.astro` (SEO metadata, crisp engineering header/footer, disclaimer).
- Create `src/pages/index.astro` (Hero, preset quick-launch links `/tools/pack-calculator?preset=...`, Phase 1/2 roadmap).
- Create `src/pages/standards.astro` (UL 1973, IEC 62619, UN38.3, EU Battery Passport preview + remote spec review inquiry section).
- Commit static layout & pages.

### Task 4: Interactive BMS Calculator UI & Flagship Tool Page
- Create `src/components/PackCalculator.tsx`:
  - Reads optional `?preset=` query param on mount so home page preset cards open pre-configured.
  - Clean 2-column responsive engineering bench UI: preset bar, 3 structured input cards (Chemistry & Topology, Cell & C-Rate, Pre-Charge Circuit) with inline validation; sticky right results dashboard with Voltage Window, Protection & Wire Sizing (AWG + mm²), Pre-Charge Resistor & Pulse Energy, color-coded Engineering Warnings, and One-Click Copy Engineering Summary with copied confirmation.
- Create `src/pages/tools/pack-calculator.astro`:
  - Embeds `<PackCalculator client:load />`.
  - Adds high-signal static SEO engineering guides (voltage windows, fuse/wire sizing, pre-charge physics & common mistakes, FAQ) + Phase 2 checklist waitlist form.
- Create `README.md` with clear 5-minute Cloudflare Pages & Vercel $0 deployment guide.
- Commit UI & docs.

### Task 5: End-to-End Verification
- Run `npm test` (fresh run — verify all unit tests pass).
- Run `npx astro check` / `npm run build` (verify zero TS/Astro errors and static HTML + sitemap generated in `dist/`).
- Start local preview server and verify live rendering and interactive calculator behavior.
