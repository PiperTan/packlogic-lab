# PackLogic Lab MVP Design Spec

**Date:** 2026-12-13  
**Brand:** PackLogic Lab (`packlogiclab.com`)  
**Phase:** Phase 1 MVP (SEO Engineering Tool Site) with Phase 2 Hooks (International Standards & Spec Audit)

---

## 1. Product Vision & Strategy

PackLogic Lab is an independent, English-first technical resource targeting overseas small-to-medium ESS integrators, battery pack builders, solar/off-grid installers, and technical buyers sourcing battery systems globally.

- **Tagline:** *Engineering-grade battery system calculators & global compliance guides for ESS integrators, pack builders, and technical buyers.*
- **Phase 1 Goal (Now):** Launch a fast, zero-cost-hosted static engineering tool site centered on a high-intent 3-in-1 calculator (**BMS Pack Architecture, Protection & Pre-Charge Calculator**) paired with practical SEO engineering documentation.
- **Phase 2 Hook (Built Into Information Architecture):** Seamless navigation and email/lead-capture placements for upcoming **Safety & International Standards Guides** (UL 1973, IEC 62619, UN38.3, EU Battery Regulation / Battery Passport) and **Remote Technical Spec Audit** services.
- **Compliance Boundary:** Strictly relies on public engineering physics, textbook electrochemistry, and public international standards. Independent studio brand (`PackLogic Lab`) with zero references to any private employer, proprietary code, or confidential data.

---

## 2. Technical Architecture & Deployment

- **Workspace Directory:** `d:\antigravity\副业\packlogic-lab` (isolated from other files in `d:\antigravity\副业`).
- **Stack:**
  - **Astro 5** (Static Site Generation for fast load times, clean HTML, and strong Google SEO)
  - **React 19** (Client-side interactive calculator island via `client:load`)
  - **Tailwind CSS v4** (Clean industrial-engineering datasheet UI)
  - **TypeScript** (Strict typing across all calculation modules and UI components)
  - **Vitest** (Unit testing for the pure engineering calculation engine)
  - **@astrojs/sitemap** (Automatic `sitemap-index.xml` generation for Google Search Console)
- **Hosting / Cost:** Static output (`dist/`) deployable for $0/month on **Cloudflare Pages** or **Vercel**.

---

## 3. Site Structure & Pages

1. **`/` — Home Page**
   - Clean engineering hero communicating brand positioning and primary CTA (`Open Pack & Pre-Charge Calculator`).
   - Quick-start preset cards (`48V Residential ESS`, `400V Commercial Rack`, `800V/1500V BESS String`) that link directly into the calculator with preset query parameters or immediate selection.
   - Tool & Standards roadmap overview showing Phase 1 live tools and Phase 2 upcoming compliance guides (`UL 1973`, `IEC 62619`, `EU Battery Passport`).
2. **`/tools/pack-calculator` — Flagship Calculator & SEO Engineering Guide**
   - Interactive **BMS Pack Architecture, Protection & Pre-Charge Calculator** (`PackCalculator.tsx`).
   - Below-the-fold static SEO engineering sections:
     - *Pack Voltage Windows & BMS Thresholds (LFP vs. NMC vs. Sodium-Ion)*
     - *DC Conductor (AWG / mm²) & Fuse Sizing Fundamentals*
     - *Pre-Charge Circuit Math: Why Inverters Blow MOSFETs & Weld Contactors*
     - *Engineering FAQ*
   - Phase 2 lead-capture callout block: *"Free Download Coming Soon: UL 1973 & IEC 62619 Buyer's Spec Audit Checklist"* (static email capture form structured to connect to Formspree / Buttondown / Cloudflare Worker with zero server maintenance, plus fallback `mailto:` contact).
3. **`/standards` — Phase 2 Standards & Spec Review Hub**
   - Structured preview of upcoming guides (`UL 1973 vs. IEC 62619`, `UN38.3 Transport Compliance`, `EU Battery Passport BMS/SOH Data Readiness`) and remote spec-audit overview so all header/footer links resolve cleanly without 404s.

---

## 4. Core Calculation Engine Design (`src/lib/`)

All engineering calculations live in pure, framework-agnostic TypeScript modules under `src/lib/` so they are easy to read, verify, and unit-test independently of React.

### 4.1 Data Modules

- **`src/lib/chemistries.ts`**: Preset cell voltage parameters for:
  - **LFP (LiFePO4):** `3.20V` nominal, `3.50V` recommended charge (`3.65V` absolute OVP), `3.40V` balance start, `2.80V` recommended discharge cutoff (`2.50V` absolute UVP).
  - **NMC / NCA:** `3.65V` nominal, `4.15V` recommended charge (`4.20V` absolute OVP), `4.05V` balance start, `3.00V` recommended discharge cutoff (`2.75V` absolute UVP).
  - **Sodium-Ion (SIB):** `3.00V` nominal, `3.85V` recommended charge (`3.95V` absolute OVP), `3.60V` balance start, `2.00V` recommended discharge cutoff (`1.50V` absolute UVP).
  - **Custom:** User-editable cell voltage bounds.
- **`src/lib/presets.ts`**: One-click system presets:
  - `12V RV / Off-Grid (4S1P LFP, 280Ah, 2000 uF)`
  - `48V Residential ESS (16S1P LFP, 280Ah, 4700 uF)`
  - `400V Commercial Rack (128S1P LFP, 280Ah, 2000 uF)`
  - `800V C&I BESS Cluster (240S1P LFP, 280Ah, 3000 uF)`
  - `1500V Utility String (416S1P LFP, 314Ah, 4000 uF)`

### 4.2 Calculation Modules (`src/lib/battery-math.ts`)

1. **`calculatePackSpecs(input)`**
   - Inputs: `seriesCount (Ns)`, `parallelCount (Np)`, `cellCapacityAh`, `cellInternalResistanceMohm`, `continuousCRate`, `peakCRate`, `cellVoltages`.
   - Outputs:
     - Total cells (`Ns * Np`), Pack capacity (`Np * cellCapacityAh` Ah), Nominal energy (`nominalVoltage * packCapacityAh / 1000` kWh).
     - Voltage window: `nominalVoltage`, `recommendedChargeVoltage`, `absoluteMaxVoltage (OVP)`, `balanceStartVoltage`, `recommendedCutoffVoltage`, `absoluteMinVoltage (UVP)`.
     - Current & Power: `continuousCurrentA`, `peakCurrentA`, `continuousPowerKw`, `peakPowerKw`.
     - Internal Resistance & Thermal Loss: `packResistanceMohm = (Ns * R_cell) / Np`, `voltageDropAtContV = I_cont * R_pack`, `jouleLossAtContW = I_cont^2 * R_pack`.
     - Safety classification: `LV (<= 60V DC)` vs `HV (> 60V DC)` vs `HV-1500 (> 1000V DC)`.

2. **`calculateProtectionSpecs(input)`**
   - Inputs: `continuousCurrentA`, `peakCurrentA`, `maxSystemVoltageV`.
   - Outputs:
     - Design continuous current (`1.25 * continuousCurrentA`, standard continuous-duty safety factor).
     - Recommended standard DC fuse rating (selected from standard ratings: `20, 30, 40, 50, 60, 80, 100, 125, 150, 175, 200, 250, 300, 350, 400, 500, 600, 800, 1000` A; or parallel-busbar advisory above `1000 A`).
     - Recommended fuse class based on voltage (`Class T / MEGA DC Fuse` for `<= 60V`, `High-Speed Semiconductor / aR-gR HV DC Fuse` rated above `maxSystemVoltageV` for `> 60V`).
     - Recommended copper conductor size (dual **AWG** and **mm²** lookup table for 90°C copper engineering reference, with explicit parallel-run guidance when design current exceeds `400 A`).

3. **`calculatePrechargeSpecs(input)`**
   - Inputs: `busVoltageV`, `busCapacitanceUf`, `targetPrechargeTimeMs` (time to 95% of bus voltage, i.e. `3 * tau`), `maxInrushCurrentA`.
   - Exact RC Physics:
     - `C = busCapacitanceUf * 1e-6` (Farads)
     - `R_time = (targetPrechargeTimeMs / 1000) / (3 * C)`
     - `R_inrush = busVoltageV / maxInrushCurrentA`
     - `recommendedResistanceOhm = max(R_time, R_inrush)` (also computes nearest standard E12 resistor `>= recommendedResistanceOhm` so engineers can pick a real component)
     - Using selected standard resistor `R_std`:
       - `tauMs = R_std * C * 1000`
       - `timeTo95Ms = 3 * tauMs`
       - `timeTo99Ms = 5 * tauMs`
       - `peakInrushCurrentA = busVoltageV / R_std`
       - `peakInstantPowerW = (busVoltageV * busVoltageV) / R_std`
       - `pulseEnergyJ = 0.5 * C * busVoltageV * busVoltageV`
       - `avgPowerDuring3TauW = (pulseEnergyJ * (1 - Math.exp(-6))) / (timeTo95Ms / 1000)`
       - `suggestedResistorRatingW`: conservative pulse-rated wirewound/aluminum-housed wattage floor (`max(10, ceil(avgPowerDuring3TauW / 5))` rounded to standard resistor ratings `10, 25, 50, 100, 150, 200, 300, 500` W) paired with explicit note to verify the manufacturer's single-pulse energy curve against `pulseEnergyJ`.

4. **`evaluateEngineeringWarnings(pack, protection, precharge, input)`**
   - Emits typed warnings (`severity: 'info' | 'warning' | 'danger'`) for:
     - `maxVoltage > 60V DC`: High-voltage safety, insulation monitoring (IMD), HVIL, and contactor-based BMS architecture required.
     - `maxVoltage > 1000V DC`: 1500V DC rated switchgear/fuses and creepage/clearance margins required.
     - `inrushLimited`: Target pre-charge time cannot be met without exceeding max inrush current; actual `t_95%` is extended.
     - `pulseEnergyJ > 50`: High single-pulse energy; avoid standard ceramic/cement resistors, use pulse-rated wirewound/aluminum-housed resistor and enforce BMS pre-charge timeout fault.
     - `continuousCRate > 2` (for LFP) or `voltageDropAtContV / nominalVoltage > 0.05`: Thermal/efficiency warning.

5. **`formatEngineeringSummary(pack, protection, precharge, warnings)`**
   - Generates a clean, copyable plain-text engineering specification block ready for emails, RFQs, or internal design docs.

---

## 5. UI / UX Design & Error Handling

- **Visual Aesthetic:** Clean technical datasheet theme — bright slate-white canvas (`#f8fafc`), crisp borders (`#e2e8f0`), deep navy/slate headers (`#0f172a`), cobalt primary accent (`#2563eb`), monospace numerals (`tabular-nums`) for all calculated specs, and semantic warning banners (blue/amber/red).
- **Layout:** Responsive 2-column desktop layout (Left: Presets + Inputs grouped into 3 collapsible/clear cards; Right: Sticky live Results Dashboard + Engineering Warnings + Copy Summary button), stacking cleanly on mobile.
- **Input Validation:** Safe numeric parsing with clear inline validation messages; invalid/empty fields never crash the UI or display `NaN`/`Infinity`—inputs are validated before running math, preserving last valid state or showing a clear inline prompt.
- **Disclaimer:** Clear engineering reference notice stating calculations are preliminary engineering estimates and final designs must be verified against component datasheets and applicable local/international safety standards.

---

## 6. Verification Plan

1. **Automated Unit Tests (`Vitest`):**
   - Chemistry & preset integrity tests.
   - Exact numerical checks for 48V 16S LFP, 800V BESS, and 1500V BESS configurations.
   - Exact RC pre-charge math checks (`E = 0.5 * C * V^2`, `t_95 = 3RC`, `I_peak = V/R`, inrush-vs-time precedence).
   - Fuse & AWG/mm² cable sizing boundary checks including `> 400A` parallel conductor notes.
   - Warning trigger tests (HV threshold, inrush conflict, high pulse energy) and invalid-input guards.
2. **Build Verification:** `npm run build` succeeds with zero TypeScript or Astro errors and generates sitemap + static HTML for `/`, `/tools/pack-calculator`, and `/standards`.
3. **Interactive Verification:** Verify calculator rendering, presets, live recalculation, warning badges, and copy-summary button in a live local server preview.
