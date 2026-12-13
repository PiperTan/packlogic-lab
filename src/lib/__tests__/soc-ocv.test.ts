import { describe, expect, it } from 'vitest';
import {
  OCV_CURVES,
  cToF,
  cellOcvToSocEstimate,
  formatSocOcvSummary,
  runSocOcvAnalysis,
  socToCellOcv,
  type SocOcvInput,
} from '../soc-ocv';

function makeLfp48vInput(overrides: Partial<SocOcvInput> = {}): SocOcvInput {
  return {
    chemistryId: 'lfp',
    seriesCount: 16,
    packCapacityAh: 280,
    nominalChargeCRate: 0.5,
    nominalDischargeCRate: 1.0,
    socPct: 50,
    temperatureC: 25,
    ...overrides,
  };
}

describe('SOC-OCV lookup tables and interpolation', () => {
  it('stores strictly monotonically increasing rested OCV curves for LFP, NMC, and SIB', () => {
    for (const chem of ['lfp', 'nmc', 'sib'] as const) {
      const pts = OCV_CURVES[chem];
      expect(pts[0].socPct).toBe(0);
      expect(pts[pts.length - 1].socPct).toBe(100);
      for (let i = 1; i < pts.length; i++) {
        expect(pts[i].socPct).toBeGreaterThan(pts[i - 1].socPct);
        expect(pts[i].ocvV).toBeGreaterThan(pts[i - 1].ocvV);
      }
    }
  });

  it('interpolates forward SOC -> Cell OCV accurately at breakpoints and midpoints', () => {
    expect(socToCellOcv('lfp', 0)).toBeCloseTo(2.5, 3);
    expect(socToCellOcv('lfp', 50)).toBeCloseTo(3.3, 3);
    expect(socToCellOcv('lfp', 100)).toBeCloseTo(3.5, 3);
    expect(socToCellOcv('nmc', 50)).toBeCloseTo(3.72, 3);
    expect(socToCellOcv('nmc', 55)).toBeCloseTo(3.76, 3);
    expect(socToCellOcv('sib', 50)).toBeCloseTo(3.1, 3);
  });

  it('flags high SOC estimation ambiguity in the LFP flat plateau but not on NMC or SIB', () => {
    const lfpMid = cellOcvToSocEstimate('lfp', 3.3);
    expect(lfpMid.estimatedSocPct).toBeCloseTo(50, 1);
    expect(lfpMid.isFlatPlateau).toBe(true);
    expect(lfpMid.uncertaintyPlusMinusPct).toBeGreaterThanOrEqual(10);

    const nmcMid = cellOcvToSocEstimate('nmc', 3.72);
    expect(nmcMid.estimatedSocPct).toBeCloseTo(50, 1);
    expect(nmcMid.isFlatPlateau).toBe(false);
    expect(nmcMid.uncertaintyPlusMinusPct).toBeLessThan(5);

    const sibMid = cellOcvToSocEstimate('sib', 3.1);
    expect(sibMid.estimatedSocPct).toBeCloseTo(50, 1);
    expect(sibMid.isFlatPlateau).toBe(false);
    expect(sibMid.uncertaintyPlusMinusPct).toBeLessThan(5);
  });
});

describe('temperature derating and BMS engineering alerts', () => {
  it('converts Celsius to Fahrenheit accurately', () => {
    expect(cToF(0)).toBeCloseTo(32, 1);
    expect(cToF(25)).toBeCloseTo(77, 1);
    expect(cToF(-20)).toBeCloseTo(-4, 1);
  });

  it('enforces 0 A charge lithium-plating cutoff for LFP at <= 0°C while allowing discharge', () => {
    const res = runSocOcvAnalysis(makeLfp48vInput({ temperatureC: -5 }));
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.derating.allowedChargeCurrentA).toBe(0);
    expect(res.data.derating.allowedChargeCRate).toBe(0);
    expect(res.data.derating.allowedDischargeCurrentA).toBeGreaterThan(0);
    expect(res.data.derating.usableCapacityPct).toBeLessThan(85);
    expect(res.data.alerts.some((a) => a.code === 'lithium-plating-cutoff')).toBe(true);
  });

  it('shows Sodium-Ion retaining sub-zero charging and higher capacity at -10°C vs LFP', () => {
    const sib = runSocOcvAnalysis(makeLfp48vInput({ chemistryId: 'sib', temperatureC: -10 }));
    const lfp = runSocOcvAnalysis(makeLfp48vInput({ chemistryId: 'lfp', temperatureC: -10 }));
    expect(sib.ok && lfp.ok).toBe(true);
    if (!sib.ok || !lfp.ok) return;

    expect(sib.data.derating.allowedChargeCurrentA).toBeGreaterThan(0);
    expect(lfp.data.derating.allowedChargeCurrentA).toBe(0);
    expect(sib.data.derating.usableCapacityPct).toBeGreaterThan(lfp.data.derating.usableCapacityPct);
    expect(sib.data.alerts.some((a) => a.code === 'sib-wide-voltage-window')).toBe(true);
  });

  it('triggers over-temperature cutoff alert at 60°C on LFP', () => {
    const res = runSocOcvAnalysis(makeLfp48vInput({ temperatureC: 60 }));
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.derating.allowedChargeCurrentA).toBe(0);
    expect(res.data.alerts.some((a) => a.code === 'over-temp-cutoff')).toBe(true);
  });

  it('rejects out-of-range invalid inputs cleanly', () => {
    const res = runSocOcvAnalysis(makeLfp48vInput({ seriesCount: 0, packCapacityAh: -50 }));
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('formats a copyable SOC-OCV and derating summary table', () => {
    const input = makeLfp48vInput({ temperatureC: -5 });
    const res = runSocOcvAnalysis(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const text = formatSocOcvSummary(input, res.data);
    expect(text).toContain('PackLogic Lab');
    expect(text).toContain('16S');
    expect(text).toContain('-5.0 °C');
    expect(text).toContain('50%');
    expect(text).toContain('52.80 V');
  });
});
