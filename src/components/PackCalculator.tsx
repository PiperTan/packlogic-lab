import { useEffect, useMemo, useState } from 'react';
import { CHEMISTRIES, type CellVoltageProfile, type ChemistryId } from '../lib/chemistries';
import { SYSTEM_PRESETS, getPresetById, presetToInput } from '../lib/presets';
import { runFullCalculation, type CalculatorInput, type WarningSeverity } from '../lib/battery-math';
import { formatEngineeringSummary } from '../lib/format-summary';

interface NumericFieldProps {
  id: string;
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  step?: string;
  min?: string;
  hint?: string;
}

function NumericField({ id, label, unit, value, onChange, step = 'any', min = '0', hint }: NumericFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
        {label}
      </label>
      <div className="relative mt-1">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-14 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-slate-400">
          {unit}
        </span>
      </div>
      {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

interface FormState {
  activePresetId: string | null;
  chemistryId: ChemistryId;
  cellVoltages: {
    absoluteMinV: string;
    recommendedCutoffV: string;
    nominalV: string;
    balanceStartV: string;
    recommendedChargeV: string;
    absoluteMaxV: string;
  };
  seriesCount: string;
  parallelCount: string;
  cellCapacityAh: string;
  cellInternalResistanceMohm: string;
  continuousCRate: string;
  peakCRate: string;
  busCapacitanceUf: string;
  targetPrechargeTimeMs: string;
  maxInrushCurrentA: string;
  useCustomBusVoltage: boolean;
  busVoltageOverrideV: string;
}

function inputToFormState(presetId: string): FormState {
  const preset = getPresetById(presetId);
  const base = presetToInput(preset);
  return {
    activePresetId: preset.id,
    chemistryId: base.chemistryId,
    cellVoltages: {
      absoluteMinV: String(base.cellVoltages.absoluteMinV),
      recommendedCutoffV: String(base.cellVoltages.recommendedCutoffV),
      nominalV: String(base.cellVoltages.nominalV),
      balanceStartV: String(base.cellVoltages.balanceStartV),
      recommendedChargeV: String(base.cellVoltages.recommendedChargeV),
      absoluteMaxV: String(base.cellVoltages.absoluteMaxV),
    },
    seriesCount: String(base.seriesCount),
    parallelCount: String(base.parallelCount),
    cellCapacityAh: String(base.cellCapacityAh),
    cellInternalResistanceMohm: String(base.cellInternalResistanceMohm),
    continuousCRate: String(base.continuousCRate),
    peakCRate: String(base.peakCRate),
    busCapacitanceUf: String(base.busCapacitanceUf),
    targetPrechargeTimeMs: String(base.targetPrechargeTimeMs),
    maxInrushCurrentA: String(base.maxInrushCurrentA),
    useCustomBusVoltage: false,
    busVoltageOverrideV: String((base.seriesCount * base.cellVoltages.absoluteMaxV).toFixed(1)),
  };
}

function parseFormState(state: FormState): CalculatorInput {
  const parseNum = (s: string) => (s.trim() === '' ? Number.NaN : Number(s));
  return {
    chemistryId: state.chemistryId,
    cellVoltages: {
      absoluteMinV: parseNum(state.cellVoltages.absoluteMinV),
      recommendedCutoffV: parseNum(state.cellVoltages.recommendedCutoffV),
      nominalV: parseNum(state.cellVoltages.nominalV),
      balanceStartV: parseNum(state.cellVoltages.balanceStartV),
      recommendedChargeV: parseNum(state.cellVoltages.recommendedChargeV),
      absoluteMaxV: parseNum(state.cellVoltages.absoluteMaxV),
    },
    seriesCount: parseNum(state.seriesCount),
    parallelCount: parseNum(state.parallelCount),
    cellCapacityAh: parseNum(state.cellCapacityAh),
    cellInternalResistanceMohm: parseNum(state.cellInternalResistanceMohm),
    continuousCRate: parseNum(state.continuousCRate),
    peakCRate: parseNum(state.peakCRate),
    busCapacitanceUf: parseNum(state.busCapacitanceUf),
    targetPrechargeTimeMs: parseNum(state.targetPrechargeTimeMs),
    maxInrushCurrentA: parseNum(state.maxInrushCurrentA),
    busVoltageOverrideV: state.useCustomBusVoltage ? parseNum(state.busVoltageOverrideV) : null,
  };
}

const SEVERITY_STYLES: Record<WarningSeverity, string> = {
  danger: 'border-red-200 bg-red-50 text-red-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  info: 'border-blue-200 bg-blue-50 text-blue-900',
};

const SEVERITY_BADGE: Record<WarningSeverity, string> = {
  danger: 'bg-red-600 text-white',
  warning: 'bg-amber-500 text-white',
  info: 'bg-blue-600 text-white',
};

export default function PackCalculator() {
  const [form, setForm] = useState<FormState>(() => inputToFormState('48v-ess'));
  const [showCellVoltages, setShowCellVoltages] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const presetParam = params.get('preset');
    if (presetParam && SYSTEM_PRESETS.some((p) => p.id === presetParam)) {
      setForm(inputToFormState(presetParam));
    }
  }, []);

  const parsedInput = useMemo(() => parseFormState(form), [form]);
  const calculation = useMemo(() => runFullCalculation(parsedInput), [parsedInput]);

  const applyPreset = (presetId: string) => {
    setForm(inputToFormState(presetId));
    setShowCellVoltages(false);
    setCopied(false);
  };

  const applyChemistry = (chemId: ChemistryId) => {
    if (chemId === 'custom') {
      setForm((prev) => ({ ...prev, activePresetId: null, chemistryId: 'custom' }));
      setShowCellVoltages(true);
      return;
    }
    const profile: CellVoltageProfile = CHEMISTRIES[chemId].voltages;
    setForm((prev) => ({
      ...prev,
      activePresetId: null,
      chemistryId: chemId,
      cellVoltages: {
        absoluteMinV: String(profile.absoluteMinV),
        recommendedCutoffV: String(profile.recommendedCutoffV),
        nominalV: String(profile.nominalV),
        balanceStartV: String(profile.balanceStartV),
        recommendedChargeV: String(profile.recommendedChargeV),
        absoluteMaxV: String(profile.absoluteMaxV),
      },
    }));
  };

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, activePresetId: null, [key]: value }));
  };

  const updateCellVoltage = (key: keyof FormState['cellVoltages'], value: string) => {
    setForm((prev) => ({
      ...prev,
      activePresetId: null,
      chemistryId: 'custom',
      cellVoltages: { ...prev.cellVoltages, [key]: value },
    }));
  };

  const handleCopySummary = async () => {
    if (!calculation.ok) return;
    const summary = formatEngineeringSummary(parsedInput, calculation.data);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Preset Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Quick Architecture Presets
          </span>
          <span className="text-xs text-slate-400">
            Select a baseline, then fine-tune any parameter below
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {SYSTEM_PRESETS.map((preset) => {
            const isActive = form.activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50/60'
                }`}
              >
                {preset.label}
                <span className={`ml-1.5 font-mono text-[10px] ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                  {preset.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-column bench */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: INPUTS */}
        <div className="space-y-5 lg:col-span-5">
          {/* Card 1: Chemistry & Topology */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">1. Chemistry &amp; Topology</h2>
              <button
                type="button"
                onClick={() => setShowCellVoltages((v) => !v)}
                className="text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                {showCellVoltages ? 'Hide cell thresholds' : 'Edit cell thresholds'}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-lg bg-slate-100 p-1">
              {(['lfp', 'nmc', 'sib', 'custom'] as const).map((chemId) => {
                const active = form.chemistryId === chemId;
                const label = chemId === 'custom' ? 'Custom' : CHEMISTRIES[chemId].shortName;
                return (
                  <button
                    key={chemId}
                    type="button"
                    onClick={() => applyChemistry(chemId)}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3.5">
              <NumericField
                id="seriesCount"
                label="Series Cells (Ns)"
                unit="S"
                step="1"
                min="1"
                value={form.seriesCount}
                onChange={(v) => updateField('seriesCount', v)}
                hint="Sets pack voltage"
              />
              <NumericField
                id="parallelCount"
                label="Parallel Strings (Np)"
                unit="P"
                step="1"
                min="1"
                value={form.parallelCount}
                onChange={(v) => updateField('parallelCount', v)}
                hint="Multiplies Ah capacity"
              />
            </div>

            {showCellVoltages && (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-slate-700">Single-Cell Voltage Thresholds</p>
                <div className="mt-2.5 grid grid-cols-2 gap-3">
                  <NumericField
                    id="vAbsMin"
                    label="Absolute UVP"
                    unit="V"
                    step="0.05"
                    value={form.cellVoltages.absoluteMinV}
                    onChange={(v) => updateCellVoltage('absoluteMinV', v)}
                  />
                  <NumericField
                    id="vCutoff"
                    label="Rec. Cutoff"
                    unit="V"
                    step="0.05"
                    value={form.cellVoltages.recommendedCutoffV}
                    onChange={(v) => updateCellVoltage('recommendedCutoffV', v)}
                  />
                  <NumericField
                    id="vNom"
                    label="Nominal"
                    unit="V"
                    step="0.05"
                    value={form.cellVoltages.nominalV}
                    onChange={(v) => updateCellVoltage('nominalV', v)}
                  />
                  <NumericField
                    id="vBal"
                    label="Balance Start"
                    unit="V"
                    step="0.05"
                    value={form.cellVoltages.balanceStartV}
                    onChange={(v) => updateCellVoltage('balanceStartV', v)}
                  />
                  <NumericField
                    id="vCharge"
                    label="Rec. Charge"
                    unit="V"
                    step="0.05"
                    value={form.cellVoltages.recommendedChargeV}
                    onChange={(v) => updateCellVoltage('recommendedChargeV', v)}
                  />
                  <NumericField
                    id="vAbsMax"
                    label="Absolute OVP"
                    unit="V"
                    step="0.05"
                    value={form.cellVoltages.absoluteMaxV}
                    onChange={(v) => updateCellVoltage('absoluteMaxV', v)}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Card 2: Cell & C-Rate */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900">2. Cell Specs &amp; Load Profile</h2>
            <div className="mt-3.5 grid grid-cols-2 gap-3.5">
              <NumericField
                id="cellCapacityAh"
                label="Cell Capacity"
                unit="Ah"
                step="1"
                value={form.cellCapacityAh}
                onChange={(v) => updateField('cellCapacityAh', v)}
              />
              <NumericField
                id="cellIr"
                label="Cell AC/DC IR"
                unit="mΩ"
                step="0.05"
                value={form.cellInternalResistanceMohm}
                onChange={(v) => updateField('cellInternalResistanceMohm', v)}
                hint="Used for sag & Joule loss"
              />
              <NumericField
                id="contC"
                label="Continuous C-Rate"
                unit="C"
                step="0.1"
                value={form.continuousCRate}
                onChange={(v) => updateField('continuousCRate', v)}
              />
              <NumericField
                id="peakC"
                label="Peak C-Rate"
                unit="C"
                step="0.1"
                value={form.peakCRate}
                onChange={(v) => updateField('peakCRate', v)}
              />
            </div>
          </section>

          {/* Card 3: Pre-Charge Circuit */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900">3. Pre-Charge Circuit Inputs</h2>
            <p className="mt-1 text-xs text-slate-500">
              Defaults to worst-case pack OVP voltage for conservative resistor and energy sizing.
            </p>
            <div className="mt-3.5 grid grid-cols-2 gap-3.5">
              <NumericField
                id="busCap"
                label="Inverter / Bus Cap"
                unit="µF"
                step="100"
                value={form.busCapacitanceUf}
                onChange={(v) => updateField('busCapacitanceUf', v)}
                hint="Total DC-link capacitance"
              />
              <NumericField
                id="prechargeTime"
                label="Target 95% Time (3τ)"
                unit="ms"
                step="50"
                value={form.targetPrechargeTimeMs}
                onChange={(v) => updateField('targetPrechargeTimeMs', v)}
              />
              <NumericField
                id="maxInrush"
                label="Max Inrush Current"
                unit="A"
                step="1"
                value={form.maxInrushCurrentA}
                onChange={(v) => updateField('maxInrushCurrentA', v)}
                hint="Pre-charge relay / FET limit"
              />
              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.useCustomBusVoltage}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setForm((prev) => ({
                        ...prev,
                        useCustomBusVoltage: checked,
                        busVoltageOverrideV:
                          checked && calculation.ok
                            ? calculation.data.pack.absoluteMaxVoltageV.toFixed(1)
                            : prev.busVoltageOverrideV,
                      }));
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Override bus voltage
                </label>
                {form.useCustomBusVoltage && (
                  <div className="mt-2">
                    <NumericField
                      id="busVoltageOverride"
                      label="Custom Bus Voltage"
                      unit="V"
                      step="1"
                      value={form.busVoltageOverrideV}
                      onChange={(v) => updateField('busVoltageOverrideV', v)}
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: LIVE RESULTS */}
        <div className="space-y-5 lg:col-span-7 lg:sticky lg:top-20">
          {!calculation.ok ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6">
              <h3 className="text-sm font-bold text-red-900">Input Validation Required</h3>
              <ul className="mt-2 list-disc pl-5 space-y-1 text-sm text-red-800">
                {calculation.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              {/* Top Action & Safety Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-900 px-5 py-4 text-white">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-bold">
                    {parsedInput.seriesCount}S{parsedInput.parallelCount}P
                  </span>
                  <span className="text-slate-500">|</span>
                  <span className="font-mono text-sm text-blue-300 tabular-nums">
                    {calculation.data.pack.nominalVoltageV.toFixed(1)} V ·{' '}
                    {calculation.data.pack.nominalEnergyKwh.toFixed(2)} kWh
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                      calculation.data.pack.safetyClass === 'LV'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-red-500/20 text-red-200 border border-red-400/50'
                    }`}
                  >
                    {calculation.data.pack.safetyClass === 'LV'
                      ? 'LV SELV ≤ 60V'
                      : calculation.data.pack.safetyClass === 'HV-1500'
                        ? 'HV 1500V Utility'
                        : 'HV > 60V DC'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    copied
                      ? 'bg-emerald-500 text-white'
                      : 'bg-blue-600 text-white hover:bg-blue-500'
                  }`}
                >
                  {copied ? 'Copied Spec Summary' : 'Copy Engineering Summary'}
                </button>
              </div>

              {/* Result Card 1: Voltage Window & Pack Specs */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Pack Architecture &amp; BMS Voltage Window
                </h3>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <span className="text-[11px] font-medium text-slate-500">Nominal Energy</span>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {calculation.data.pack.nominalEnergyKwh.toFixed(2)} kWh
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {calculation.data.pack.packCapacityAh.toFixed(0)} Ah · {calculation.data.pack.totalCells} cells
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <span className="text-[11px] font-medium text-slate-500">Cont. / Peak Current</span>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {calculation.data.pack.continuousCurrentA.toFixed(0)} A
                      <span className="text-xs font-normal text-slate-500">
                        {' '}
                        / {calculation.data.pack.peakCurrentA.toFixed(0)} A
                      </span>
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {calculation.data.pack.continuousPowerKw.toFixed(1)} kW /{' '}
                      {calculation.data.pack.peakPowerKw.toFixed(1)} kW
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 col-span-2 sm:col-span-1">
                    <span className="text-[11px] font-medium text-slate-500">Cell-Only IR &amp; Loss</span>
                    <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {calculation.data.pack.packResistanceMohm.toFixed(2)} mΩ
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      Sag {calculation.data.pack.voltageDropAtContV.toFixed(2)} V ·{' '}
                      {calculation.data.pack.jouleLossAtContW.toFixed(0)} W
                    </p>
                  </div>
                </div>

                {/* Voltage Window Strip */}
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 text-center">
                    {[
                      { label: 'Abs UVP', val: calculation.data.pack.absoluteMinVoltageV, tone: 'text-red-700' },
                      { label: 'Cutoff', val: calculation.data.pack.recommendedCutoffVoltageV, tone: 'text-amber-700' },
                      { label: 'Nominal', val: calculation.data.pack.nominalVoltageV, tone: 'text-slate-900' },
                      { label: 'Balance ≥', val: calculation.data.pack.balanceStartVoltageV, tone: 'text-blue-700' },
                      { label: 'Rec Charge', val: calculation.data.pack.recommendedChargeVoltageV, tone: 'text-emerald-700' },
                      { label: 'Abs OVP', val: calculation.data.pack.absoluteMaxVoltageV, tone: 'text-red-700' },
                    ].map((item) => (
                      <div key={item.label} className="rounded bg-white px-2 py-2 border border-slate-200/70">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          {item.label}
                        </span>
                        <span className={`mt-0.5 block font-mono text-sm font-bold tabular-nums ${item.tone}`}>
                          {item.val.toFixed(1)} V
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Result Card 2: Protection & Conductors */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Overcurrent Protection &amp; Copper Conductor Reference
                </h3>
                <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <span className="text-[11px] font-medium text-slate-500">
                      Recommended DC Fuse (≥ 125% Cont = {calculation.data.protection.designContinuousCurrentA.toFixed(0)} A)
                    </span>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {calculation.data.protection.fuseRatingLabel}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {calculation.data.protection.fuseClassLabel}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <span className="text-[11px] font-medium text-slate-500">
                      DC Cable Sizing (90°C Cu Reference)
                    </span>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {calculation.data.protection.parallelRuns > 1
                        ? `${calculation.data.protection.parallelRuns}× `
                        : ''}
                      {calculation.data.protection.cableAwg}
                      <span className="ml-1.5 text-sm font-semibold text-blue-700">
                        ({calculation.data.protection.cableMm2} mm²)
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Verify ambient temp derating, conduit fill &amp; voltage drop over cable length.
                    </p>
                  </div>
                </div>
              </section>

              {/* Result Card 3: Pre-Charge Resistor & Pulse Energy */}
              <section className="rounded-xl border border-blue-200 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Pre-Charge Resistor &amp; Transient Pulse Analysis
                  </h3>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    V_bus = {calculation.data.precharge.busVoltageV.toFixed(1)} V · C = {parsedInput.busCapacitanceUf} µF
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-blue-50/80 border border-blue-200 p-3">
                    <span className="text-[11px] font-semibold text-blue-800">Std E12 Resistor</span>
                    <p className="mt-1 font-mono text-xl font-extrabold text-blue-950 tabular-nums">
                      {calculation.data.precharge.standardResistanceOhm} Ω
                    </p>
                    <p className="font-mono text-[11px] text-blue-700 tabular-nums">
                      Min exact: {calculation.data.precharge.exactResistanceOhm.toFixed(1)} Ω
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <span className="text-[11px] font-medium text-slate-500">Peak Inrush</span>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {calculation.data.precharge.peakInrushCurrentA.toFixed(2)} A
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      Peak P: {calculation.data.precharge.peakInstantPowerW.toFixed(0)} W
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <span className="text-[11px] font-medium text-slate-500">95% / 99% Time</span>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {calculation.data.precharge.timeTo95Ms.toFixed(0)} ms
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      5τ (99%): {calculation.data.precharge.timeTo99Ms.toFixed(0)} ms
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <span className="text-[11px] font-medium text-slate-500">Pulse Energy</span>
                    <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {calculation.data.precharge.pulseEnergyJ.toFixed(1)} J
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                      Rating ≥ {calculation.data.precharge.suggestedResistorRatingW} W
                    </p>
                  </div>
                </div>
              </section>

              {/* Result Card 4: Engineering Warnings */}
              {calculation.data.warnings.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    BMS &amp; System Engineering Alerts ({calculation.data.warnings.length})
                  </h3>
                  {calculation.data.warnings.map((w) => (
                    <div
                      key={w.code}
                      className={`rounded-xl border p-4 text-sm ${SEVERITY_STYLES[w.severity]}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${SEVERITY_BADGE[w.severity]}`}
                        >
                          {w.severity}
                        </span>
                        <span className="font-bold">{w.title}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed opacity-90">{w.detail}</p>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
