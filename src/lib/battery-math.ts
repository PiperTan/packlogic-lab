import { CHEMISTRIES, type CellVoltageProfile, type ChemistryId } from './chemistries';

export type SafetyClass = 'LV' | 'HV' | 'HV-1500';
export type WarningSeverity = 'info' | 'warning' | 'danger';

export interface CalculatorInput {
  chemistryId: ChemistryId;
  cellVoltages: CellVoltageProfile;
  seriesCount: number;
  parallelCount: number;
  cellCapacityAh: number;
  cellInternalResistanceMohm: number;
  continuousCRate: number;
  peakCRate: number;
  busCapacitanceUf: number;
  targetPrechargeTimeMs: number;
  maxInrushCurrentA: number;
  busVoltageOverrideV?: number | null;
}

export interface PackSpecs {
  totalCells: number;
  packCapacityAh: number;
  nominalVoltageV: number;
  recommendedChargeVoltageV: number;
  absoluteMaxVoltageV: number;
  balanceStartVoltageV: number;
  recommendedCutoffVoltageV: number;
  absoluteMinVoltageV: number;
  nominalEnergyKwh: number;
  continuousCurrentA: number;
  peakCurrentA: number;
  continuousPowerKw: number;
  peakPowerKw: number;
  packResistanceMohm: number;
  voltageDropAtContV: number;
  jouleLossAtContW: number;
  safetyClass: SafetyClass;
}

export interface ProtectionSpecs {
  designContinuousCurrentA: number;
  standardFuseRatingA: number | null;
  fuseRatingLabel: string;
  fuseClassLabel: string;
  cableAwg: string;
  cableMm2: number;
  parallelRuns: number;
  cableSummary: string;
}

export interface PrechargeSpecs {
  busVoltageV: number;
  rTimeOhm: number;
  rInrushOhm: number;
  exactResistanceOhm: number;
  standardResistanceOhm: number;
  inrushLimited: boolean;
  tauMs: number;
  timeTo95Ms: number;
  timeTo99Ms: number;
  peakInrushCurrentA: number;
  peakInstantPowerW: number;
  pulseEnergyJ: number;
  avgPowerDuring3TauW: number;
  suggestedResistorRatingW: number;
}

export interface EngineeringWarning {
  code: string;
  severity: WarningSeverity;
  title: string;
  detail: string;
}

export interface FullCalculationData {
  pack: PackSpecs;
  protection: ProtectionSpecs;
  precharge: PrechargeSpecs;
  warnings: EngineeringWarning[];
}

export type CalculationResult =
  | { ok: true; data: FullCalculationData }
  | { ok: false; errors: string[] };

const STANDARD_FUSE_RATINGS_A = [
  20, 30, 40, 50, 60, 80, 100, 125, 150, 175, 200, 250, 300, 350, 400, 500, 600, 800, 1000,
];

const CABLE_AMPACITY_TABLE: Array<{ maxA: number; awg: string; mm2: number }> = [
  { maxA: 30, awg: '10 AWG', mm2: 6 },
  { maxA: 55, awg: '8 AWG', mm2: 10 },
  { maxA: 75, awg: '6 AWG', mm2: 16 },
  { maxA: 95, awg: '4 AWG', mm2: 25 },
  { maxA: 130, awg: '2 AWG', mm2: 35 },
  { maxA: 170, awg: '1/0 AWG', mm2: 50 },
  { maxA: 195, awg: '2/0 AWG', mm2: 70 },
  { maxA: 225, awg: '3/0 AWG', mm2: 95 },
  { maxA: 260, awg: '4/0 AWG', mm2: 120 },
  { maxA: 320, awg: '250 kcmil', mm2: 150 },
  { maxA: 400, awg: '350 kcmil', mm2: 185 },
];

const E12_SERIES = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const STANDARD_RESISTOR_WATTS = [10, 25, 50, 100, 150, 200, 300, 500, 750, 1000];

export function roundUpToE12(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const decade = Math.pow(10, exponent);
  const mantissa = value / decade;

  for (const step of E12_SERIES) {
    if (mantissa <= step + 1e-9) {
      return Number((step * decade).toPrecision(2));
    }
  }
  return Number((1.0 * decade * 10).toPrecision(2));
}

export function validateInput(input: CalculatorInput): string[] {
  const errors: string[] = [];

  if (!Number.isInteger(input.seriesCount) || input.seriesCount < 1 || input.seriesCount > 1000) {
    errors.push('Series count (Ns) must be an integer between 1 and 1000.');
  }
  if (!Number.isInteger(input.parallelCount) || input.parallelCount < 1 || input.parallelCount > 500) {
    errors.push('Parallel count (Np) must be an integer between 1 and 500.');
  }
  if (!Number.isFinite(input.cellCapacityAh) || input.cellCapacityAh <= 0) {
    errors.push('Cell capacity (Ah) must be greater than 0.');
  }
  if (!Number.isFinite(input.cellInternalResistanceMohm) || input.cellInternalResistanceMohm < 0) {
    errors.push('Cell internal resistance (mΩ) must be 0 or greater.');
  }
  if (!Number.isFinite(input.continuousCRate) || input.continuousCRate <= 0) {
    errors.push('Continuous C-rate must be greater than 0.');
  }
  if (!Number.isFinite(input.peakCRate) || input.peakCRate < input.continuousCRate) {
    errors.push('Peak C-rate must be greater than or equal to continuous C-rate.');
  }
  if (!Number.isFinite(input.busCapacitanceUf) || input.busCapacitanceUf <= 0) {
    errors.push('Bus / inverter capacitance (µF) must be greater than 0.');
  }
  if (!Number.isFinite(input.targetPrechargeTimeMs) || input.targetPrechargeTimeMs <= 0) {
    errors.push('Target pre-charge time (ms) must be greater than 0.');
  }
  if (!Number.isFinite(input.maxInrushCurrentA) || input.maxInrushCurrentA <= 0) {
    errors.push('Max allowed inrush current (A) must be greater than 0.');
  }

  const v = input.cellVoltages;
  if (
    !Number.isFinite(v.absoluteMinV) ||
    !Number.isFinite(v.recommendedCutoffV) ||
    !Number.isFinite(v.nominalV) ||
    !Number.isFinite(v.balanceStartV) ||
    !Number.isFinite(v.recommendedChargeV) ||
    !Number.isFinite(v.absoluteMaxV) ||
    v.absoluteMinV <= 0 ||
    v.absoluteMinV >= v.nominalV ||
    v.nominalV >= v.absoluteMaxV ||
    v.recommendedCutoffV >= v.recommendedChargeV
  ) {
    errors.push('Cell voltage thresholds must be positive and ordered (UVP < Nominal < OVP).');
  }

  if (
    input.busVoltageOverrideV !== undefined &&
    input.busVoltageOverrideV !== null &&
    (!Number.isFinite(input.busVoltageOverrideV) || input.busVoltageOverrideV <= 0)
  ) {
    errors.push('Bus voltage override must be greater than 0.');
  }

  return errors;
}

export function calculatePackSpecs(input: CalculatorInput): PackSpecs {
  const { seriesCount: ns, parallelCount: np, cellVoltages: v } = input;

  const totalCells = ns * np;
  const packCapacityAh = np * input.cellCapacityAh;
  const nominalVoltageV = ns * v.nominalV;
  const recommendedChargeVoltageV = ns * v.recommendedChargeV;
  const absoluteMaxVoltageV = ns * v.absoluteMaxV;
  const balanceStartVoltageV = ns * v.balanceStartV;
  const recommendedCutoffVoltageV = ns * v.recommendedCutoffV;
  const absoluteMinVoltageV = ns * v.absoluteMinV;
  const nominalEnergyKwh = (nominalVoltageV * packCapacityAh) / 1000;

  const continuousCurrentA = packCapacityAh * input.continuousCRate;
  const peakCurrentA = packCapacityAh * input.peakCRate;
  const continuousPowerKw = (nominalVoltageV * continuousCurrentA) / 1000;
  const peakPowerKw = (nominalVoltageV * peakCurrentA) / 1000;

  const packResistanceMohm = (ns * input.cellInternalResistanceMohm) / np;
  const packResistanceOhm = packResistanceMohm / 1000;
  const voltageDropAtContV = continuousCurrentA * packResistanceOhm;
  const jouleLossAtContW = continuousCurrentA * continuousCurrentA * packResistanceOhm;

  let safetyClass: SafetyClass = 'LV';
  if (absoluteMaxVoltageV > 1000) {
    safetyClass = 'HV-1500';
  } else if (absoluteMaxVoltageV > 60) {
    safetyClass = 'HV';
  }

  return {
    totalCells,
    packCapacityAh,
    nominalVoltageV,
    recommendedChargeVoltageV,
    absoluteMaxVoltageV,
    balanceStartVoltageV,
    recommendedCutoffVoltageV,
    absoluteMinVoltageV,
    nominalEnergyKwh,
    continuousCurrentA,
    peakCurrentA,
    continuousPowerKw,
    peakPowerKw,
    packResistanceMohm,
    voltageDropAtContV,
    jouleLossAtContW,
    safetyClass,
  };
}

export function calculateProtectionSpecs(params: {
  continuousCurrentA: number;
  peakCurrentA: number;
  maxSystemVoltageV: number;
}): ProtectionSpecs {
  const { continuousCurrentA, maxSystemVoltageV } = params;
  const designContinuousCurrentA = continuousCurrentA * 1.25;

  const standardFuseRatingA =
    STANDARD_FUSE_RATINGS_A.find((rating) => rating >= designContinuousCurrentA) ?? null;

  const fuseRatingLabel = standardFuseRatingA
    ? `${standardFuseRatingA} A`
    : `> 1000 A (Parallel Busbar / Dual-Fuse Bank)`;

  let fuseClassLabel: string;
  if (maxSystemVoltageV <= 60) {
    fuseClassLabel = 'Class T / MEGA DC Fuse (≥ 80V–125V DC rated, high AIC)';
  } else if (maxSystemVoltageV <= 500) {
    fuseClassLabel = 'High-Speed aR / gR HV DC Fuse (≥ 500V DC rated)';
  } else if (maxSystemVoltageV <= 1000) {
    fuseClassLabel = 'High-Speed aR / gR HV DC Fuse (≥ 1000V DC rated)';
  } else {
    fuseClassLabel = 'Utility 1500V DC Semiconductor / gPV-BESS Fuse (≥ 1500V DC rated)';
  }

  let parallelRuns = 1;
  let perRunCurrentA = designContinuousCurrentA;
  if (designContinuousCurrentA > 400) {
    parallelRuns = Math.ceil(designContinuousCurrentA / 320);
    perRunCurrentA = designContinuousCurrentA / parallelRuns;
  }

  const cableEntry =
    CABLE_AMPACITY_TABLE.find((entry) => perRunCurrentA <= entry.maxA) ??
    CABLE_AMPACITY_TABLE[CABLE_AMPACITY_TABLE.length - 1];

  const cableSummary =
    parallelRuns === 1
      ? `${cableEntry.awg} (${cableEntry.mm2} mm²) Cu 90°C`
      : `${parallelRuns}× parallel ${cableEntry.awg} (${cableEntry.mm2} mm²) Cu 90°C`;

  return {
    designContinuousCurrentA,
    standardFuseRatingA,
    fuseRatingLabel,
    fuseClassLabel,
    cableAwg: cableEntry.awg,
    cableMm2: cableEntry.mm2,
    parallelRuns,
    cableSummary,
  };
}

export function calculatePrechargeSpecs(params: {
  busVoltageV: number;
  busCapacitanceUf: number;
  targetPrechargeTimeMs: number;
  maxInrushCurrentA: number;
}): PrechargeSpecs {
  const { busVoltageV, busCapacitanceUf, targetPrechargeTimeMs, maxInrushCurrentA } = params;
  const capacitanceF = busCapacitanceUf * 1e-6;
  const targetTimeS = targetPrechargeTimeMs / 1000;

  const rTimeOhm = targetTimeS / (3 * capacitanceF);
  const rInrushOhm = busVoltageV / maxInrushCurrentA;
  const inrushLimited = rInrushOhm > rTimeOhm;
  const exactResistanceOhm = Math.max(rTimeOhm, rInrushOhm);
  const standardResistanceOhm = roundUpToE12(exactResistanceOhm);

  const tauS = standardResistanceOhm * capacitanceF;
  const tauMs = tauS * 1000;
  const timeTo95Ms = 3 * tauMs;
  const timeTo99Ms = 5 * tauMs;

  const peakInrushCurrentA = busVoltageV / standardResistanceOhm;
  const peakInstantPowerW = (busVoltageV * busVoltageV) / standardResistanceOhm;
  const pulseEnergyJ = 0.5 * capacitanceF * busVoltageV * busVoltageV;
  const avgPowerDuring3TauW =
    (pulseEnergyJ * (1 - Math.exp(-6))) / (3 * tauS);

  const minimumContinuousW = Math.max(10, Math.ceil(avgPowerDuring3TauW / 5));
  const suggestedResistorRatingW =
    STANDARD_RESISTOR_WATTS.find((w) => w >= minimumContinuousW) ??
    Math.ceil(minimumContinuousW / 100) * 100;

  return {
    busVoltageV,
    rTimeOhm,
    rInrushOhm,
    exactResistanceOhm,
    standardResistanceOhm,
    inrushLimited,
    tauMs,
    timeTo95Ms,
    timeTo99Ms,
    peakInrushCurrentA,
    peakInstantPowerW,
    pulseEnergyJ,
    avgPowerDuring3TauW,
    suggestedResistorRatingW,
  };
}

export function evaluateEngineeringWarnings(
  pack: PackSpecs,
  protection: ProtectionSpecs,
  precharge: PrechargeSpecs,
  input: CalculatorInput,
): EngineeringWarning[] {
  const warnings: EngineeringWarning[] = [];

  if (pack.safetyClass === 'HV-1500') {
    warnings.push({
      code: 'hv-1500',
      severity: 'danger',
      title: '1500V DC Utility High-Voltage Regime',
      detail: `Max OVP voltage (${pack.absoluteMaxVoltageV.toFixed(1)} V) exceeds 1000V DC. Requires 1500V-rated contactors, fuses, reinforced creepage/clearance (IEC 62619 / UL 1973), active IMD, and HVIL.`,
    });
  } else if (pack.safetyClass === 'HV') {
    warnings.push({
      code: 'hv-safety',
      severity: 'danger',
      title: 'High-Voltage System (> 60V DC)',
      detail: `Max pack voltage (${pack.absoluteMaxVoltageV.toFixed(1)} V) exceeds SELV 60V DC limit. Use contactor-based BMS architecture (not bare MOSFETs), Insulation Monitoring Device (IMD), HVIL, and HV-rated DC fusing.`,
    });
  }

  if (precharge.inrushLimited) {
    warnings.push({
      code: 'precharge-inrush-limited',
      severity: 'warning',
      title: 'Pre-Charge Time Extended by Inrush Limit',
      detail: `Limiting inrush to ≤ ${input.maxInrushCurrentA} A requires ${precharge.standardResistanceOhm} Ω, extending 95% pre-charge time to ${precharge.timeTo95Ms.toFixed(0)} ms (vs. ${input.targetPrechargeTimeMs} ms target). Configure BMS pre-charge timeout ≥ ${(precharge.timeTo99Ms * 1.3).toFixed(0)} ms.`,
    });
  }

  if (precharge.pulseEnergyJ > 50) {
    warnings.push({
      code: 'precharge-high-energy',
      severity: 'warning',
      title: `High Pre-Charge Pulse Energy (${precharge.pulseEnergyJ.toFixed(1)} J)`,
      detail: `Single-event pulse energy exceeds 50 J. Avoid standard ceramic/cement resistors; specify a pulse-rated wirewound or aluminum-housed resistor and enforce a strict BMS pre-charge fault timeout (e.g. < 2 s) to prevent resistor fire on bus short.`,
    });
  }

  const maxCRate =
    input.chemistryId === 'custom' ? 2.5 : CHEMISTRIES[input.chemistryId].maxRecommendedContCRate;
  if (input.continuousCRate > maxCRate) {
    warnings.push({
      code: 'high-c-rate',
      severity: 'warning',
      title: `High Continuous C-Rate (${input.continuousCRate}C)`,
      detail: `Exceeds typical ${maxCRate}C continuous thermal envelope for this chemistry. Verify cell datasheet cycle-life derating and active thermal management.`,
    });
  }

  if (pack.voltageDropAtContV / pack.nominalVoltageV > 0.05) {
    warnings.push({
      code: 'high-voltage-drop',
      severity: 'info',
      title: 'Noticeable Internal Voltage Sag (> 5%)',
      detail: `Cell-only IR drop reaches ${pack.voltageDropAtContV.toFixed(2)} V (${pack.jouleLossAtContW.toFixed(0)} W heat) before busbars and contactors. Check UVP margin under peak load.`,
    });
  }

  if (protection.parallelRuns > 1) {
    warnings.push({
      code: 'parallel-conductors',
      severity: 'info',
      title: 'Parallel DC Conductors / Busbars Recommended',
      detail: `Design continuous current (${protection.designContinuousCurrentA.toFixed(0)} A) exceeds single-cable 400 A practical handling. Use ${protection.parallelRuns} matched-length parallel cables or laminated copper busbars.`,
    });
  }

  return warnings;
}

export function runFullCalculation(input: CalculatorInput): CalculationResult {
  const errors = validateInput(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const pack = calculatePackSpecs(input);
  const protection = calculateProtectionSpecs({
    continuousCurrentA: pack.continuousCurrentA,
    peakCurrentA: pack.peakCurrentA,
    maxSystemVoltageV: pack.absoluteMaxVoltageV,
  });
  const precharge = calculatePrechargeSpecs({
    busVoltageV: input.busVoltageOverrideV ?? pack.absoluteMaxVoltageV,
    busCapacitanceUf: input.busCapacitanceUf,
    targetPrechargeTimeMs: input.targetPrechargeTimeMs,
    maxInrushCurrentA: input.maxInrushCurrentA,
  });
  const warnings = evaluateEngineeringWarnings(pack, protection, precharge, input);

  return {
    ok: true,
    data: { pack, protection, precharge, warnings },
  };
}
