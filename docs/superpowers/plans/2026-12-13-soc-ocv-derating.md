# Tool #2 Implementation Plan: SOC–OCV & Temperature Derating Reference Tool

**Goal:** Add `/tools/soc-ocv-derating` to PackLogic Lab with pure TDD-verified interpolation/derating physics, zero-dependency SVG charts, SEO technical content, and updated site navigation, then push to GitHub (`main`) for automatic Cloudflare Workers deployment.

**Tech Stack:** Astro 5, React 19, Tailwind CSS v4, TypeScript, Vitest.

## Tasks
1. **TDD RED:** Write `src/lib/__tests__/soc-ocv.test.ts` testing:
   - Monotonic OCV curves for `lfp`, `nmc`, `sib`
   - Forward `socToCellOcv` exact breakpoints & linear midpoints
   - Inverse `cellOcvToSocEstimate` accuracy + LFP flat plateau `±15 mV` ambiguity (`isFlatPlateau === true` at 3.30 V, `false` on NMC at 3.72 V and SIB at 3.10 V)
   - Temperature derating: LFP/NMC `0 A` charge at `<= 0°C`, SIB allows cold charging at `-10°C`, usable capacity drop at `-20°C`, over-temp cutoff at `60°C+`, exact °C → °F conversion
   - BMS alerts (`lithium-plating-cutoff`, `lfp-plateau-ambiguity`, `over-temp-cutoff`, `sib-wide-voltage-window`)
   - Input validation & `formatSocOcvSummary` output
2. **TDD GREEN:** Implement `src/lib/soc-ocv.ts` and verify `npm test` passes 100%.
3. **UI & Charts:** Build `src/components/SocOcvTool.tsx` with clean SVG OCV-vs-SOC comparison chart and Temperature Derating envelope chart, bidirectional SOC/Voltage lookup, °C/°F slider, alerts, and Copy Reference Table button.
4. **Astro Page & Site Integration:** Build `src/pages/tools/soc-ocv-derating.astro`, update `src/layouts/BaseLayout.astro` nav/footer, update `src/pages/index.astro` to showcase both live tools, and cross-link from `/tools/pack-calculator`.
5. **Verification & Ship:** Run `npm test`, `npm run check`, `npm run build`, verify rendered `/tools/soc-ocv-derating` in live browser preview, commit cleanly, and `git push origin main`.
