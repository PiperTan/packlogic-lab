import { describe, expect, it } from 'vitest';
import { CHEMISTRIES } from '../chemistries';
import { SYSTEM_PRESETS } from '../presets';
import {
  calculatePackSpecs,
  calculatePrechargeSpecs,
  calculateProtectionSpecs,
  evaluateEngineeringWarnings,
  runFullCalculation,
  type CalculatorInput,
} from '../battery-math';
import { formatEngineeringSummary } from '../format-summary';

function make48vInput(overrides: Partial<CalculatorInput> = {}): CalculatorInput {
  return {
    chemistryId: 'lfp',
    cellVoltages: { ...CHEMISTRIES.lfp.voltages },
    seriesCount: 16,
    parallelCount: 1,
    cellCapacityAh: 280,
    cellInternalResistanceMohm: 0.25,
    continuousCRate: 0.5,
    peakCRate: 1.0,
    busCapacitanceUf: 4700,
    targetPrechargeTimeMs: 500,
    maxInrushCurrentA: 50,
    ...overrides,
  };
}

describe('chemistries and presets', () => {
  it('defines LFP, NMC, and SIB profiles with monotonically ordered cell voltages', () => {
    for (const key of ['lfp', 'nmc', 'sib'] as const) {
      const v = CHEMISTRIES[key].voltages;
      expect(v.absoluteMinV).toBeLessThan(v.recommendedCutoffV);
      expect(v.recommendedCutoffV).toBeLessThan(v.nominalV);
      expect(v.nominalV).toBeLessThan(v.balanceStartV);
      expect(v.balanceStartV).toBeLessThan(v.recommendedChargeV);
      expect(v.recommendedChargeV).toBeLessThanOrEqual(v.absoluteMaxV);
    }
  });

  it('includes 5 system presets covering 12V through 1500V', () => {
    expect(SYSTEM_PRESETS.length).toBe(5);
    const ids = SYSTEM_PRESETS.map((p) => p.id);
    expect(ids).toEqual(['12v-rv', '48v-ess', '400v-rack', '800v-bess', '1500v-string']);
  });
});

describe('calculatePackSpecs', () => {
  it('calculates exact pack voltage window, energy, resistance, and LV class for 16S1P 280Ah LFP', () => {
    const specs = calculatePackSpecs(make48vInput());

    expect(specs.totalCells).toBe(16);
    expect(specs.packCapacityAh).toBe(280);
    expect(specs.nominalVoltageV).toBeCloseTo(51.2, 2);
    expect(specs.recommendedChargeVoltageV).toBeCloseTo(56.0, 2);
    expect(specs.absoluteMaxVoltageV).toBeCloseTo(58.4, 2);
    expect(specs.balanceStartVoltageV).toBeCloseTo(54.4, 2);
    expect(specs.recommendedCutoffVoltageV).toBeCloseTo(44.8, 2);
    expect(specs.absoluteMinVoltageV).toBeCloseTo(40.0, 2);
    expect(specs.nominalEnergyKwh).toBeCloseTo(14.336, 3);
    expect(specs.continuousCurrentA).toBeCloseTo(140, 2);
    expect(specs.peakCurrentA).toBeCloseTo(280, 2);
    expect(specs.packResistanceMohm).toBeCloseTo(4.0, 3);
    expect(specs.voltageDropAtContV).toBeCloseTo(0.56, 3);
    expect(specs.jouleLossAtContW).toBeCloseTo(78.4, 2);
    expect(specs.safetyClass).toBe('LV');
  });

  it('classifies 800V BESS as HV and 1500V string as HV-1500', () => {
    const bess800 = calculatePackSpecs(make48vInput({ seriesCount: 240 }));
    expect(bess800.nominalVoltageV).toBeCloseTo(768, 1);
    expect(bess800.absoluteMaxVoltageV).toBeCloseTo(876, 1);
    expect(bess800.safetyClass).toBe('HV');

    const string1500 = calculatePackSpecs(make48vInput({ seriesCount: 416, cellCapacityAh: 314 }));
    expect(string1500.nominalVoltageV).toBeCloseTo(1331.2, 1);
    expect(string1500.absoluteMaxVoltageV).toBeCloseTo(1518.4, 1);
    expect(string1500.safetyClass).toBe('HV-1500');
  });
});

describe('calculateProtectionSpecs', () => {
  it('sizes 48V 140A continuous system with 175A Class T fuse and dual AWG/mm² cable', () => {
    const prot = calculateProtectionSpecs({
      continuousCurrentA: 140,
      peakCurrentA: 280,
      maxSystemVoltageV: 58.4,
    });

    expect(prot.designContinuousCurrentA).toBeCloseTo(175, 2);
    expect(prot.standardFuseRatingA).toBe(175);
    expect(prot.fuseClassLabel).toContain('Class T');
    expect(prot.cableAwg).toBe('2/0 AWG');
    expect(prot.cableMm2).toBe(70);
    expect(prot.parallelRuns).toBe(1);
  });

  it('selects HV DC semiconductor fuse class above 60V and parallel conductors above 400A', () => {
    const hvProt = calculateProtectionSpecs({
      continuousCurrentA: 480,
      peakCurrentA: 720,
      maxSystemVoltageV: 876,
    });

    expect(hvProt.designContinuousCurrentA).toBeCloseTo(600, 1);
    expect(hvProt.standardFuseRatingA).toBe(600);
    expect(hvProt.fuseClassLabel).toContain('1000V DC');
    expect(hvProt.parallelRuns).toBeGreaterThan(1);
  });
});

describe('calculatePrechargeSpecs', () => {
  it('computes time-limited pre-charge resistance, E12 standard value, and exact pulse energy', () => {
    const pre = calculatePrechargeSpecs({
      busVoltageV: 58.4,
      busCapacitanceUf: 4700,
      targetPrechargeTimeMs: 500,
      maxInrushCurrentA: 50,
    });

    expect(pre.inrushLimited).toBe(false);
    expect(pre.exactResistanceOhm).toBeCloseTo(35.46, 1);
    expect(pre.standardResistanceOhm).toBe(39);
    expect(pre.pulseEnergyJ).toBeCloseTo(8.015, 2);
    expect(pre.peakInrushCurrentA).toBeCloseTo(58.4 / 39, 2);
    expect(pre.timeTo95Ms).toBeCloseTo(3 * 39 * 0.0047 * 1000, 1);
    expect(pre.timeTo99Ms).toBeCloseTo(5 * 39 * 0.0047 * 1000, 1);
  });

  it('enforces inrush current limit when R_inrush > R_time on high-voltage bus', () => {
    const pre = calculatePrechargeSpecs({
      busVoltageV: 876,
      busCapacitanceUf: 3000,
      targetPrechargeTimeMs: 100,
      maxInrushCurrentA: 10,
    });

    expect(pre.inrushLimited).toBe(true);
    expect(pre.exactResistanceOhm).toBeCloseTo(87.6, 1);
    expect(pre.standardResistanceOhm).toBe(100);
    expect(pre.peakInrushCurrentA).toBeLessThanOrEqual(10);
    expect(pre.pulseEnergyJ).toBeCloseTo(1151.06, 1);
    expect(pre.timeTo95Ms).toBeCloseTo(900, 1);
    expect(pre.suggestedResistorRatingW).toBeGreaterThanOrEqual(200);
  });
});

describe('warnings, validation, and summary formatting', () => {
  it('emits HV, inrush-limited, and high-pulse-energy warnings for 800V system', () => {
    const input = make48vInput({
      seriesCount: 240,
      busCapacitanceUf: 3000,
      targetPrechargeTimeMs: 100,
      maxInrushCurrentA: 10,
    });
    const result = runFullCalculation(input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const codes = result.data.warnings.map((w) => w.code);
    expect(codes).toContain('hv-safety');
    expect(codes).toContain('precharge-inrush-limited');
    expect(codes).toContain('precharge-high-energy');
  });

  it('rejects invalid inputs without returning NaN', () => {
    const result = runFullCalculation(make48vInput({ seriesCount: 0, cellCapacityAh: -10 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('formats a readable engineering summary with PackLogic Lab attribution', () => {
    const result = runFullCalculation(make48vInput());
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const summary = formatEngineeringSummary(make48vInput(), result.data);
    expect(summary).toContain('PackLogic Lab');
    expect(summary).toContain('16S1P');
    expect(summary).toContain('51.2 V');
    expect(summary).toContain('2/0 AWG');
    expect(summary).toContain('39 Ω');
  });
});
