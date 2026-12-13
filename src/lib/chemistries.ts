export type ChemistryId = 'lfp' | 'nmc' | 'sib' | 'custom';

export interface CellVoltageProfile {
  nominalV: number;
  recommendedChargeV: number;
  absoluteMaxV: number;
  balanceStartV: number;
  recommendedCutoffV: number;
  absoluteMinV: number;
}

export interface ChemistryPreset {
  id: Exclude<ChemistryId, 'custom'>;
  name: string;
  shortName: string;
  description: string;
  maxRecommendedContCRate: number;
  voltages: CellVoltageProfile;
}

export const CHEMISTRIES: Record<Exclude<ChemistryId, 'custom'>, ChemistryPreset> = {
  lfp: {
    id: 'lfp',
    name: 'LiFePO4 (LFP)',
    shortName: 'LFP',
    description: 'Flat OCV plateau, high cycle life, dominant in residential & utility BESS.',
    maxRecommendedContCRate: 2.0,
    voltages: {
      nominalV: 3.2,
      recommendedChargeV: 3.5,
      absoluteMaxV: 3.65,
      balanceStartV: 3.4,
      recommendedCutoffV: 2.8,
      absoluteMinV: 2.5,
    },
  },
  nmc: {
    id: 'nmc',
    name: 'NMC / NCA Lithium-Ion',
    shortName: 'NMC',
    description: 'Higher energy density and steeper OCV slope, common in mobility & compact ESS.',
    maxRecommendedContCRate: 3.0,
    voltages: {
      nominalV: 3.65,
      recommendedChargeV: 4.15,
      absoluteMaxV: 4.2,
      balanceStartV: 4.05,
      recommendedCutoffV: 3.0,
      absoluteMinV: 2.75,
    },
  },
  sib: {
    id: 'sib',
    name: 'Sodium-Ion (SIB)',
    shortName: 'Sodium-Ion',
    description: 'Wide operating voltage window and superior cold-weather discharge resilience.',
    maxRecommendedContCRate: 3.0,
    voltages: {
      nominalV: 3.0,
      recommendedChargeV: 3.85,
      absoluteMaxV: 3.95,
      balanceStartV: 3.6,
      recommendedCutoffV: 2.0,
      absoluteMinV: 1.5,
    },
  },
};
