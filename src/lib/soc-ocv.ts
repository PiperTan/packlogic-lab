import { CHEMISTRIES, type ChemistryId } from './chemistries';
import type { EngineeringWarning } from './battery-math';

export type SupportedOcvChemistry = Exclude<ChemistryId, 'custom'>;

export interface OcvPoint {
  socPct: number;
  ocvV: number;
}

export interface TempPoint {
  tempC: number;
  chargeFactor: number;
  dischargeFactor: number;
  usableCapacityPct: number;
}

export interface SocOcvInput {
  chemistryId: SupportedOcvChemistry;
  seriesCount: number;
  packCapacityAh: number;
  nominalChargeCRate: number;
  nominalDischargeCRate: number;
  socPct: number;
  temperatureC: number;
}

export interface SocEstimateFromVoltage {
  cellVoltageV: number;
  estimatedSocPct: number;
  minSocPct: number;
  maxSocPct: number;
  uncertaintyPlusMinusPct: number;
  isFlatPlateau: boolean;
  clampedLow: boolean;
  clampedHigh: boolean;
}

export interface TemperatureDeratingResult {
  temperatureC: number;
  temperatureF: number;
  chargeFactor: number;
  dischargeFactor: number;
  usableCapacityPct: number;
  allowedChargeCRate: number;
  allowedDischargeCRate: number;
  allowedChargeCurrentA: number;
  allowedDischargeCurrentA: number;
  allowedChargePowerKw: number;
  allowedDischargePowerKw: number;
  nominalEnergyKwh: number;
  usableEnergyKwh: number;
}

export interface SocOcvAnalysisData {
  cellOcvV: number;
  packOcvV: number;
  socEstimate: SocEstimateFromVoltage;
  derating: TemperatureDeratingResult;
  alerts: EngineeringWarning[];
}

export type SocOcvAnalysisResult =
  | { ok: true; data: SocOcvAnalysisData }
  | { ok: false; errors: string[] };

export const FIELD_VOLTAGE_UNCERTAINTY_V = 0.015;

export const OCV_CURVES: Record<SupportedOcvChemistry, OcvPoint[]> = {
  lfp: [
    { socPct: 0, ocvV: 2.5 },
    { socPct: 5, ocvV: 3.05 },
    { socPct: 10, ocvV: 3.18 },
    { socPct: 15, ocvV: 3.22 },
    { socPct: 20, ocvV: 3.25 },
    { socPct: 30, ocvV: 3.28 },
    { socPct: 40, ocvV: 3.29 },
    { socPct: 50, ocvV: 3.3 },
    { socPct: 60, ocvV: 3.31 },
    { socPct: 70, ocvV: 3.32 },
    { socPct: 80, ocvV: 3.33 },
    { socPct: 90, ocvV: 3.34 },
    { socPct: 95, ocvV: 3.36 },
    { socPct: 98, ocvV: 3.42 },
    { socPct: 100, ocvV: 3.5 },
  ],
  nmc: [
    { socPct: 0, ocvV: 2.8 },
    { socPct: 5, ocvV: 3.25 },
    { socPct: 10, ocvV: 3.42 },
    { socPct: 20, ocvV: 3.52 },
    { socPct: 30, ocvV: 3.6 },
    { socPct: 40, ocvV: 3.66 },
    { socPct: 50, ocvV: 3.72 },
    { socPct: 60, ocvV: 3.8 },
    { socPct: 70, ocvV: 3.9 },
    { socPct: 80, ocvV: 4.0 },
    { socPct: 90, ocvV: 4.1 },
    { socPct: 95, ocvV: 4.15 },
    { socPct: 100, ocvV: 4.2 },
  ],
  sib: [
    { socPct: 0, ocvV: 1.5 },
    { socPct: 5, ocvV: 2.0 },
    { socPct: 10, ocvV: 2.3 },
    { socPct: 20, ocvV: 2.65 },
    { socPct: 30, ocvV: 2.85 },
    { socPct: 40, ocvV: 2.98 },
    { socPct: 50, ocvV: 3.1 },
    { socPct: 60, ocvV: 3.24 },
    { socPct: 70, ocvV: 3.4 },
    { socPct: 80, ocvV: 3.58 },
    { socPct: 90, ocvV: 3.76 },
    { socPct: 95, ocvV: 3.86 },
    { socPct: 100, ocvV: 3.95 },
  ],
};

export const TEMP_DERATING_CURVES: Record<SupportedOcvChemistry, TempPoint[]> = {
  lfp: [
    { tempC: -30, chargeFactor: 0, dischargeFactor: 0, usableCapacityPct: 0 },
    { tempC: -20, chargeFactor: 0, dischargeFactor: 0.25, usableCapacityPct: 55 },
    { tempC: -10, chargeFactor: 0, dischargeFactor: 0.55, usableCapacityPct: 72 },
    { tempC: 0, chargeFactor: 0, dischargeFactor: 0.8, usableCapacityPct: 85 },
    { tempC: 5, chargeFactor: 0.2, dischargeFactor: 0.9, usableCapacityPct: 90 },
    { tempC: 10, chargeFactor: 0.5, dischargeFactor: 1.0, usableCapacityPct: 94 },
    { tempC: 15, chargeFactor: 0.85, dischargeFactor: 1.0, usableCapacityPct: 97 },
    { tempC: 20, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 99 },
    { tempC: 25, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 45, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 50, chargeFactor: 0.6, dischargeFactor: 0.8, usableCapacityPct: 98 },
    { tempC: 55, chargeFactor: 0.2, dischargeFactor: 0.5, usableCapacityPct: 96 },
    { tempC: 60, chargeFactor: 0, dischargeFactor: 0.15, usableCapacityPct: 90 },
    { tempC: 65, chargeFactor: 0, dischargeFactor: 0, usableCapacityPct: 0 },
  ],
  nmc: [
    { tempC: -30, chargeFactor: 0, dischargeFactor: 0.1, usableCapacityPct: 45 },
    { tempC: -20, chargeFactor: 0, dischargeFactor: 0.4, usableCapacityPct: 68 },
    { tempC: -10, chargeFactor: 0, dischargeFactor: 0.7, usableCapacityPct: 82 },
    { tempC: 0, chargeFactor: 0, dischargeFactor: 0.9, usableCapacityPct: 91 },
    { tempC: 5, chargeFactor: 0.3, dischargeFactor: 0.95, usableCapacityPct: 94 },
    { tempC: 10, chargeFactor: 0.65, dischargeFactor: 1.0, usableCapacityPct: 96 },
    { tempC: 15, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 98 },
    { tempC: 25, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 45, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 50, chargeFactor: 0.5, dischargeFactor: 0.75, usableCapacityPct: 97 },
    { tempC: 55, chargeFactor: 0, dischargeFactor: 0.35, usableCapacityPct: 95 },
    { tempC: 60, chargeFactor: 0, dischargeFactor: 0, usableCapacityPct: 0 },
    { tempC: 65, chargeFactor: 0, dischargeFactor: 0, usableCapacityPct: 0 },
  ],
  sib: [
    { tempC: -30, chargeFactor: 0, dischargeFactor: 0.5, usableCapacityPct: 72 },
    { tempC: -20, chargeFactor: 0.2, dischargeFactor: 0.75, usableCapacityPct: 84 },
    { tempC: -10, chargeFactor: 0.5, dischargeFactor: 0.9, usableCapacityPct: 92 },
    { tempC: 0, chargeFactor: 0.8, dischargeFactor: 1.0, usableCapacityPct: 96 },
    { tempC: 10, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 25, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 45, chargeFactor: 1.0, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 50, chargeFactor: 0.85, dischargeFactor: 1.0, usableCapacityPct: 100 },
    { tempC: 55, chargeFactor: 0.7, dischargeFactor: 0.85, usableCapacityPct: 98 },
    { tempC: 60, chargeFactor: 0.3, dischargeFactor: 0.6, usableCapacityPct: 95 },
    { tempC: 65, chargeFactor: 0, dischargeFactor: 0.2, usableCapacityPct: 85 },
  ],
};

export function cToF(tempC: number): number {
  return (tempC * 9) / 5 + 32;
}

function interpolatePiecewise(
  points: Array<{ x: number; y: number }>,
  x: number,
): number {
  if (x <= points[0].x) return points[0].y;
  if (x >= points[points.length - 1].x) return points[points.length - 1].y;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if (x <= curr.x) {
      const ratio = (x - prev.x) / (curr.x - prev.x);
      return prev.y + ratio * (curr.y - prev.y);
    }
  }
  return points[points.length - 1].y;
}

export function socToCellOcv(chemistryId: SupportedOcvChemistry, socPct: number): number {
  const clamped = Math.max(0, Math.min(100, socPct));
  const pts = OCV_CURVES[chemistryId].map((p) => ({ x: p.socPct, y: p.ocvV }));
  return interpolatePiecewise(pts, clamped);
}

function rawCellOcvToSoc(chemistryId: SupportedOcvChemistry, cellVoltageV: number): number {
  const pts = OCV_CURVES[chemistryId].map((p) => ({ x: p.ocvV, y: p.socPct }));
  return interpolatePiecewise(pts, cellVoltageV);
}

export function cellOcvToSocEstimate(
  chemistryId: SupportedOcvChemistry,
  cellVoltageV: number,
): SocEstimateFromVoltage {
  const curve = OCV_CURVES[chemistryId];
  const minV = curve[0].ocvV;
  const maxV = curve[curve.length - 1].ocvV;

  const estimatedSocPct = rawCellOcvToSoc(chemistryId, cellVoltageV);
  const minSocPct = rawCellOcvToSoc(chemistryId, cellVoltageV - FIELD_VOLTAGE_UNCERTAINTY_V);
  const maxSocPct = rawCellOcvToSoc(chemistryId, cellVoltageV + FIELD_VOLTAGE_UNCERTAINTY_V);
  const uncertaintyPlusMinusPct = (maxSocPct - minSocPct) / 2;

  return {
    cellVoltageV,
    estimatedSocPct,
    minSocPct,
    maxSocPct,
    uncertaintyPlusMinusPct,
    isFlatPlateau: uncertaintyPlusMinusPct >= 8,
    clampedLow: cellVoltageV <= minV,
    clampedHigh: cellVoltageV >= maxV,
  };
}

export function validateSocOcvInput(input: SocOcvInput): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(input.seriesCount) || input.seriesCount < 1 || input.seriesCount > 1000) {
    errors.push('Series count (Ns) must be an integer between 1 and 1000.');
  }
  if (!Number.isFinite(input.packCapacityAh) || input.packCapacityAh <= 0) {
    errors.push('Pack capacity (Ah) must be greater than 0.');
  }
  if (!Number.isFinite(input.nominalChargeCRate) || input.nominalChargeCRate <= 0) {
    errors.push('Nominal charge C-rate must be greater than 0.');
  }
  if (!Number.isFinite(input.nominalDischargeCRate) || input.nominalDischargeCRate <= 0) {
    errors.push('Nominal discharge C-rate must be greater than 0.');
  }
  if (!Number.isFinite(input.socPct) || input.socPct < 0 || input.socPct > 100) {
    errors.push('SOC (%) must be between 0 and 100.');
  }
  if (!Number.isFinite(input.temperatureC) || input.temperatureC < -30 || input.temperatureC > 65) {
    errors.push('Cell temperature must be between -30°C and +65°C.');
  }
  return errors;
}

export function calculateTemperatureDerating(input: SocOcvInput): TemperatureDeratingResult {
  const curve = TEMP_DERATING_CURVES[input.chemistryId];
  const tempC = input.temperatureC;

  const chargeFactor = interpolatePiecewise(
    curve.map((p) => ({ x: p.tempC, y: p.chargeFactor })),
    tempC,
  );
  const dischargeFactor = interpolatePiecewise(
    curve.map((p) => ({ x: p.tempC, y: p.dischargeFactor })),
    tempC,
  );
  const usableCapacityPct = interpolatePiecewise(
    curve.map((p) => ({ x: p.tempC, y: p.usableCapacityPct })),
    tempC,
  );

  const nominalPackV = input.seriesCount * CHEMISTRIES[input.chemistryId].voltages.nominalV;
  const nominalEnergyKwh = (nominalPackV * input.packCapacityAh) / 1000;
  const usableEnergyKwh = nominalEnergyKwh * (usableCapacityPct / 100);

  const allowedChargeCRate = input.nominalChargeCRate * chargeFactor;
  const allowedDischargeCRate = input.nominalDischargeCRate * dischargeFactor;
  const allowedChargeCurrentA = input.packCapacityAh * allowedChargeCRate;
  const allowedDischargeCurrentA = input.packCapacityAh * allowedDischargeCRate;

  const allowedChargePowerKw = (nominalPackV * allowedChargeCurrentA) / 1000;
  const allowedDischargePowerKw = (nominalPackV * allowedDischargeCurrentA) / 1000;

  return {
    temperatureC: tempC,
    temperatureF: cToF(tempC),
    chargeFactor,
    dischargeFactor,
    usableCapacityPct,
    allowedChargeCRate,
    allowedDischargeCRate,
    allowedChargeCurrentA,
    allowedDischargeCurrentA,
    allowedChargePowerKw,
    allowedDischargePowerKw,
    nominalEnergyKwh,
    usableEnergyKwh,
  };
}

export function evaluateSocOcvAlerts(
  input: SocOcvInput,
  socEstimate: SocEstimateFromVoltage,
  derating: TemperatureDeratingResult,
): EngineeringWarning[] {
  const alerts: EngineeringWarning[] = [];

  if (input.temperatureC <= 0 && derating.chargeFactor === 0) {
    alerts.push({
      code: 'lithium-plating-cutoff',
      severity: 'danger',
      title: `Sub-Zero Charge Lockout Required (${input.temperatureC.toFixed(0)}°C / ${derating.temperatureF.toFixed(0)}°F)`,
      detail: `Charging ${CHEMISTRIES[input.chemistryId].shortName} at or below 0°C causes irreversible metallic lithium plating and internal short risk. BMS must enforce 0 A charge cutoff (CCL = 0) and route power to cell heating films until cells exceed +5°C.`,
    });
  } else if (input.temperatureC < 15 && derating.chargeFactor > 0 && derating.chargeFactor < 1) {
    alerts.push({
      code: 'cold-charge-derating',
      severity: 'warning',
      title: `Cold-Temperature Charge Derating Active (${(derating.chargeFactor * 100).toFixed(0)}%)`,
      detail: `Limit BMS Charge Current Limit (CCL) to ${derating.allowedChargeCurrentA.toFixed(0)} A (${derating.allowedChargeCRate.toFixed(2)}C) at ${input.temperatureC.toFixed(0)}°C to prevent anode polarization and plating.`,
    });
  }

  if (input.temperatureC >= 55 && derating.chargeFactor === 0) {
    alerts.push({
      code: 'over-temp-cutoff',
      severity: 'danger',
      title: `High-Temperature Protection Regime (${input.temperatureC.toFixed(0)}°C / ${derating.temperatureF.toFixed(0)}°F)`,
      detail: `Cell temperature is in the BMS over-temperature cutoff zone. Halt charging immediately, restrict or disconnect discharge, and inspect HVAC / liquid-cooling loops.`,
    });
  } else if (input.temperatureC > 45) {
    alerts.push({
      code: 'high-temp-derating',
      severity: 'warning',
      title: `Elevated Temperature Aging & Derating (${input.temperatureC.toFixed(0)}°C)`,
      detail: `Sustained operation above 45°C accelerates SEI growth and calendar aging. Derate charge/discharge current and verify thermal management airflow or chiller setpoint.`,
    });
  }

  if (socEstimate.isFlatPlateau) {
    alerts.push({
      code: 'lfp-plateau-ambiguity',
      severity: 'warning',
      title: `Flat OCV Plateau — Voltage-Only SOC Uncertainty ±${socEstimate.uncertaintyPlusMinusPct.toFixed(0)}%`,
      detail: `At ${socEstimate.cellVoltageV.toFixed(3)} V/cell, a realistic ±15 mV measurement/hysteresis error spans ${socEstimate.minSocPct.toFixed(0)}%–${socEstimate.maxSocPct.toFixed(0)}% SOC. Rely on BMS Coulomb counting + periodic top-of-charge (≥ 3.45 V/cell) recalibration rather than OCV lookup alone.`,
    });
  }

  if (input.chemistryId === 'sib') {
    const minPackV = input.seriesCount * CHEMISTRIES.sib.voltages.recommendedCutoffV;
    const maxPackV = input.seriesCount * CHEMISTRIES.sib.voltages.recommendedChargeV;
    alerts.push({
      code: 'sib-wide-voltage-window',
      severity: 'info',
      title: `Sodium-Ion Wide Operating Voltage Window (${minPackV.toFixed(1)} V – ${maxPackV.toFixed(1)} V)`,
      detail: `SIB excels in sub-zero operation and has a steep OCV slope for accurate voltage-based SOC, but its wide voltage swing (~2.0 V to 3.85 V/cell) requires confirming that your inverter/PCS DC input window can harvest the lower 20% of capacity.`,
    });
  }

  return alerts;
}

export function runSocOcvAnalysis(input: SocOcvInput): SocOcvAnalysisResult {
  const errors = validateSocOcvInput(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const cellOcvV = socToCellOcv(input.chemistryId, input.socPct);
  const packOcvV = cellOcvV * input.seriesCount;
  const socEstimate = cellOcvToSocEstimate(input.chemistryId, cellOcvV);
  const derating = calculateTemperatureDerating(input);
  const alerts = evaluateSocOcvAlerts(input, socEstimate, derating);

  return {
    ok: true,
    data: {
      cellOcvV,
      packOcvV,
      socEstimate,
      derating,
      alerts,
    },
  };
}

export function formatSocOcvSummary(
  input: SocOcvInput,
  data: SocOcvAnalysisData,
): string {
  const chem = CHEMISTRIES[input.chemistryId];
  const { derating, socEstimate, alerts } = data;

  const lines = [
    '====================================================',
    'PackLogic Lab — SOC-OCV & Temperature Derating Sheet',
    'https://packlogiclab.com/tools/soc-ocv-derating',
    '====================================================',
    '',
    '[1] CONFIGURATION & OPERATING POINT',
    `Chemistry:               ${chem.name}`,
    `Series String:           ${input.seriesCount}S (${input.packCapacityAh} Ah / ${derating.nominalEnergyKwh.toFixed(2)} kWh nom)`,
    `Selected SOC:            ${input.socPct.toFixed(0)}% → Cell OCV: ${data.cellOcvV.toFixed(3)} V | Pack OCV: ${data.packOcvV.toFixed(2)} V`,
    `±15 mV SOC Band:         ${socEstimate.minSocPct.toFixed(0)}% – ${socEstimate.maxSocPct.toFixed(0)}% (±${socEstimate.uncertaintyPlusMinusPct.toFixed(1)}%)`,
    '',
    `[2] TEMPERATURE DERATING AT ${derating.temperatureC.toFixed(1)} °C (${derating.temperatureF.toFixed(1)} °F)`,
    `Allowed Charge Limit:    ${derating.allowedChargeCurrentA.toFixed(1)} A (${derating.allowedChargeCRate.toFixed(2)}C / ${derating.allowedChargePowerKw.toFixed(2)} kW)`,
    `Allowed Discharge Limit: ${derating.allowedDischargeCurrentA.toFixed(1)} A (${derating.allowedDischargeCRate.toFixed(2)}C / ${derating.allowedDischargePowerKw.toFixed(2)} kW)`,
    `Usable Capacity Est.:    ${derating.usableCapacityPct.toFixed(0)}% (${derating.usableEnergyKwh.toFixed(2)} kWh)`,
    '',
    `[3] RESTED 25°C SOC-OCV REFERENCE TABLE (${input.seriesCount}S ${chem.shortName})`,
    'SOC %    | Cell OCV (V) | Pack OCV (V)',
    '---------|--------------|-------------',
  ];

  for (let soc = 100; soc >= 0; soc -= 10) {
    const cellV = socToCellOcv(input.chemistryId, soc);
    const packV = cellV * input.seriesCount;
    lines.push(
      `${String(soc).padStart(3)}%     | ${cellV.toFixed(3).padStart(12)} | ${packV.toFixed(2).padStart(11)}`,
    );
  }

  if (alerts.length > 0) {
    lines.push('', '[4] BMS ENGINEERING ALERTS');
    for (const alert of alerts) {
      lines.push(`- [${alert.severity.toUpperCase()}] ${alert.title}: ${alert.detail}`);
    }
  }

  lines.push(
    '',
    'Disclaimer: Typical rested 25°C OCV and generic cell thermal derating reference. Always verify exact cell datasheet limits and BMS calibration curves.',
  );

  return lines.join('\n');
}
