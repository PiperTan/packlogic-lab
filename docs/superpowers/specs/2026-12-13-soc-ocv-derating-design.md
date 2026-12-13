# Tool #2 Design Spec: SOC–OCV Curve & Temperature Derating Reference Tool

**Date:** 2026-12-13  
**Route:** `/tools/soc-ocv-derating`  
**Brand:** PackLogic Lab (`packlogiclab.com`)

## 1. Purpose
Provide overseas ESS integrators, pack builders, and BMS/solar engineers with a fast, engineering-grade reference tool for:
1. Bidirectional **SOC ↔ Rested OCV** lookup across **LFP (LiFePO4)**, **NMC/NCA**, and **Sodium-Ion (SIB)** at both single-cell and pack (`Ns`) voltage levels, including a physics-derived **±15 mV voltage-uncertainty SOC band** that demonstrates LFP flat-plateau estimation ambiguity.
2. Full-temperature (**-30°C to +65°C / -22°F to +149°F**) **charge/discharge C-rate derating** and **usable capacity retention** modeling, highlighting 0°C lithium-plating charge cutoffs vs. Sodium-Ion cold resilience.
3. Zero-dependency **SVG curves** (OCV vs. SOC comparison chart + Temperature Derating envelope chart) and copyable plain-text engineering reference tables.

## 2. Core Modules (`src/lib/soc-ocv.ts`)
- Pure TypeScript data tables & piecewise-linear interpolation functions:
  - `socToCellOcv(chemistryId, socPct)` — clamps to `[0, 100]` and interpolates rested 25°C cell OCV.
  - `cellOcvToSocEstimate(chemistryId, cellVoltageV)` — inverse interpolates SOC plus computes `[minSocPct, maxSocPct]` and `uncertaintyPlusMinusPct` from a realistic `±15 mV` field measurement/hysteresis band, plus `isFlatPlateau` flag (`uncertaintyPlusMinusPct >= 8`).
  - `calculateTemperatureDerating(input)` — interpolates `chargeFactor`, `dischargeFactor`, `usableCapacityPct` at `temperatureC`, returning allowed charge/discharge C-rate, current (A), power (kW), usable energy (kWh), temperature in °F, and typed BMS engineering alerts (`lithium-plating-cutoff`, `cold-charge-derating`, `high-temp-derating`, `over-temp-cutoff`, `lfp-plateau-ambiguity`, `sib-wide-voltage-window`).
  - `formatSocOcvSummary(input, result)` — generates a copyable plain-text SOC–OCV table (0%–100% in 10% steps) + temperature derating summary.

## 3. UI & Site Integration
- Interactive React island: `src/components/SocOcvTool.tsx` (bidirectional SOC slider + voltage input, °C/°F temperature slider, series presets `1S / 4S / 16S / 128S / 240S`, two clean responsive SVG charts, BMS alerts, Copy Reference Table button).
- Astro page: `src/pages/tools/soc-ocv-derating.astro` with JSON-LD `WebApplication` schema, SEO engineering explanations (LFP plateau vs. Coulomb counting, 0°C lithium plating & cell heating strategies, Sodium-Ion cold performance), and cross-link to `/tools/pack-calculator` + `/standards`.
- Update `src/layouts/BaseLayout.astro` navigation and `src/pages/index.astro` so both free tools are prominently discoverable and interlinked.
