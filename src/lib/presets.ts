import { CHEMISTRIES, type ChemistryId } from './chemistries';

export interface SystemPreset {
  id: string;
  label: string;
  badge: string;
  summary: string;
  chemistryId: Exclude<ChemistryId, 'custom'>;
  seriesCount: number;
  parallelCount: number;
  cellCapacityAh: number;
  cellInternalResistanceMohm: number;
  continuousCRate: number;
  peakCRate: number;
  busCapacitanceUf: number;
  targetPrechargeTimeMs: number;
  maxInrushCurrentA: number;
}

export const SYSTEM_PRESETS: SystemPreset[] = [
  {
    id: '12v-rv',
    label: '12V Off-Grid / RV',
    badge: '4S1P LFP',
    summary: '4S1P 280Ah · 3.6 kWh · Low-Voltage DC',
    chemistryId: 'lfp',
    seriesCount: 4,
    parallelCount: 1,
    cellCapacityAh: 280,
    cellInternalResistanceMohm: 0.25,
    continuousCRate: 0.5,
    peakCRate: 1.0,
    busCapacitanceUf: 2000,
    targetPrechargeTimeMs: 300,
    maxInrushCurrentA: 40,
  },
  {
    id: '48v-ess',
    label: '48V Residential ESS',
    badge: '16S1P LFP',
    summary: '16S1P 280Ah · 14.3 kWh · Hybrid Inverter',
    chemistryId: 'lfp',
    seriesCount: 16,
    parallelCount: 1,
    cellCapacityAh: 280,
    cellInternalResistanceMohm: 0.25,
    continuousCRate: 0.5,
    peakCRate: 1.0,
    busCapacitanceUf: 4700,
    targetPrechargeTimeMs: 500,
    maxInrushCurrentA: 50,
  },
  {
    id: '400v-rack',
    label: '400V Commercial Rack',
    badge: '128S1P LFP',
    summary: '128S1P 280Ah · 114.7 kWh · HV Rack',
    chemistryId: 'lfp',
    seriesCount: 128,
    parallelCount: 1,
    cellCapacityAh: 280,
    cellInternalResistanceMohm: 0.25,
    continuousCRate: 0.5,
    peakCRate: 1.0,
    busCapacitanceUf: 2000,
    targetPrechargeTimeMs: 500,
    maxInrushCurrentA: 15,
  },
  {
    id: '800v-bess',
    label: '800V C&I BESS Cluster',
    badge: '240S1P LFP',
    summary: '240S1P 280Ah · 215.0 kWh · C&I Cabinet',
    chemistryId: 'lfp',
    seriesCount: 240,
    parallelCount: 1,
    cellCapacityAh: 280,
    cellInternalResistanceMohm: 0.25,
    continuousCRate: 0.5,
    peakCRate: 1.0,
    busCapacitanceUf: 3000,
    targetPrechargeTimeMs: 600,
    maxInrushCurrentA: 12,
  },
  {
    id: '1500v-string',
    label: '1500V Utility String',
    badge: '416S1P LFP',
    summary: '416S1P 314Ah · 418.0 kWh · Utility Container',
    chemistryId: 'lfp',
    seriesCount: 416,
    parallelCount: 1,
    cellCapacityAh: 314,
    cellInternalResistanceMohm: 0.22,
    continuousCRate: 0.5,
    peakCRate: 0.75,
    busCapacitanceUf: 4000,
    targetPrechargeTimeMs: 800,
    maxInrushCurrentA: 10,
  },
];

export function getPresetById(id: string | null | undefined): SystemPreset {
  return SYSTEM_PRESETS.find((p) => p.id === id) ?? SYSTEM_PRESETS[1];
}

export function presetToInput(preset: SystemPreset) {
  return {
    chemistryId: preset.chemistryId,
    cellVoltages: { ...CHEMISTRIES[preset.chemistryId].voltages },
    seriesCount: preset.seriesCount,
    parallelCount: preset.parallelCount,
    cellCapacityAh: preset.cellCapacityAh,
    cellInternalResistanceMohm: preset.cellInternalResistanceMohm,
    continuousCRate: preset.continuousCRate,
    peakCRate: preset.peakCRate,
    busCapacitanceUf: preset.busCapacitanceUf,
    targetPrechargeTimeMs: preset.targetPrechargeTimeMs,
    maxInrushCurrentA: preset.maxInrushCurrentA,
  };
}
