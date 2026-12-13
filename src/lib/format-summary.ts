import { CHEMISTRIES } from './chemistries';
import type { CalculatorInput, FullCalculationData } from './battery-math';

export function formatEngineeringSummary(
  input: CalculatorInput,
  data: FullCalculationData,
): string {
  const chemName =
    input.chemistryId === 'custom'
      ? 'Custom Chemistry'
      : CHEMISTRIES[input.chemistryId].name;

  const { pack, protection, precharge, warnings } = data;

  const lines = [
    '====================================================',
    'PackLogic Lab — Preliminary BMS & Pack Spec Summary',
    'https://packlogiclab.com/tools/pack-calculator',
    '====================================================',
    '',
    '[1] PACK ARCHITECTURE & VOLTAGE WINDOW',
    `Chemistry:                ${chemName}`,
    `Topology:                 ${input.seriesCount}S${input.parallelCount}P (${pack.totalCells} cells)`,
    `Pack Capacity / Energy:   ${pack.packCapacityAh.toFixed(1)} Ah / ${pack.nominalEnergyKwh.toFixed(2)} kWh`,
    `Nominal Voltage:          ${pack.nominalVoltageV.toFixed(1)} V (${pack.safetyClass})`,
    `Recommended Charge:       ${pack.recommendedChargeVoltageV.toFixed(1)} V (OVP Ceiling: ${pack.absoluteMaxVoltageV.toFixed(1)} V)`,
    `Balance Start Voltage:    ${pack.balanceStartVoltageV.toFixed(1)} V`,
    `Discharge Cutoff:         ${pack.recommendedCutoffVoltageV.toFixed(1)} V (UVP Floor: ${pack.absoluteMinVoltageV.toFixed(1)} V)`,
    `Cont. / Peak Current:     ${pack.continuousCurrentA.toFixed(1)} A / ${pack.peakCurrentA.toFixed(1)} A (${pack.continuousPowerKw.toFixed(2)} kW / ${pack.peakPowerKw.toFixed(2)} kW)`,
    `Cell-Only Pack IR:        ${pack.packResistanceMohm.toFixed(2)} mΩ (Drop @ Cont: ${pack.voltageDropAtContV.toFixed(2)} V, Loss: ${pack.jouleLossAtContW.toFixed(1)} W)`,
    '',
    '[2] OVERCURRENT PROTECTION & CONDUCTOR SIZING',
    `125% Design Current:      ${protection.designContinuousCurrentA.toFixed(1)} A`,
    `Recommended DC Fuse:      ${protection.fuseRatingLabel}`,
    `Fuse Class:               ${protection.fuseClassLabel}`,
    `Conductor Reference:      ${protection.cableSummary}`,
    '',
    '[3] PRE-CHARGE CIRCUIT (WORST-CASE BUS VOLTAGE)',
    `Bus Voltage Used:         ${precharge.busVoltageV.toFixed(1)} V (Bus Cap: ${input.busCapacitanceUf} µF)`,
    `Recommended Resistor:     ${precharge.standardResistanceOhm} Ω (Exact min: ${precharge.exactResistanceOhm.toFixed(2)} Ω)`,
    `Peak Inrush Current:      ${precharge.peakInrushCurrentA.toFixed(2)} A (Peak Power: ${precharge.peakInstantPowerW.toFixed(0)} W)`,
    `Time to 95% (3τ) / 99%:   ${precharge.timeTo95Ms.toFixed(0)} ms / ${precharge.timeTo99Ms.toFixed(0)} ms`,
    `Single-Pulse Energy:      ${precharge.pulseEnergyJ.toFixed(2)} J`,
    `Min Continuous Rating:    >= ${precharge.suggestedResistorRatingW} W (Verify pulse energy curve on datasheet)`,
  ];

  if (warnings.length > 0) {
    lines.push('', '[4] ENGINEERING WARNINGS');
    for (const w of warnings) {
      lines.push(`- [${w.severity.toUpperCase()}] ${w.title}: ${w.detail}`);
    }
  }

  lines.push(
    '',
    'Disclaimer: Preliminary engineering estimate only. Verify against component datasheets, UL 1973 / IEC 62619, and local electrical codes.',
  );

  return lines.join('\n');
}
