import { useMemo, useState } from 'react';
import { CHEMISTRIES } from '../lib/chemistries';
import type { WarningSeverity } from '../lib/battery-math';
import {
  OCV_CURVES,
  TEMP_DERATING_CURVES,
  cToF,
  cellOcvToSocEstimate,
  formatSocOcvSummary,
  runSocOcvAnalysis,
  socToCellOcv,
  type SocOcvInput,
  type SupportedOcvChemistry,
} from '../lib/soc-ocv';

const SERIES_QUICK_OPTIONS = [
  { label: '1S Cell', ns: 1 },
  { label: '4S (12V)', ns: 4 },
  { label: '16S (48V)', ns: 16 },
  { label: '128S (400V)', ns: 128 },
  { label: '240S (800V)', ns: 240 },
];

const TEMP_QUICK_OPTIONS = [
  { label: '-20°C', tempC: -20 },
  { label: '-5°C', tempC: -5 },
  { label: '0°C', tempC: 0 },
  { label: '25°C', tempC: 25 },
  { label: '50°C', tempC: 50 },
  { label: '60°C', tempC: 60 },
];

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

function OcvComparisonChart({
  activeChem,
  socPct,
  cellOcvV,
}: {
  activeChem: SupportedOcvChemistry;
  socPct: number;
  cellOcvV: number;
}) {
  const width = 560;
  const height = 220;
  const pad = { top: 18, right: 20, bottom: 32, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minV = 1.4;
  const maxV = 4.3;

  const xScale = (soc: number) => pad.left + (soc / 100) * plotW;
  const yScale = (v: number) => pad.top + ((maxV - v) / (maxV - minV)) * plotH;

  const curvePath = (chem: SupportedOcvChemistry) =>
    OCV_CURVES[chem]
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(pt.socPct).toFixed(1)} ${yScale(pt.ocvV).toFixed(1)}`)
      .join(' ');

  const styles: Record<SupportedOcvChemistry, { stroke: string; label: string }> = {
    lfp: { stroke: '#2563eb', label: 'LFP' },
    nmc: { stroke: '#7c3aed', label: 'NMC' },
    sib: { stroke: '#0d9488', label: 'Sodium-Ion' },
  };

  const activeX = xScale(socPct);
  const activeY = yScale(cellOcvV);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Rested 25°C cell OCV versus SOC comparison chart for LFP, NMC, and Sodium-Ion"
      >
        {/* Horizontal grid lines */}
        {[1.5, 2.0, 2.5, 3.0, 3.5, 4.0].map((v) => (
          <g key={v}>
            <line
              x1={pad.left}
              y1={yScale(v)}
              x2={width - pad.right}
              y2={yScale(v)}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
            <text
              x={pad.left - 8}
              y={yScale(v) + 4}
              textAnchor="end"
              fontSize="10"
              fill="#64748b"
              fontFamily="monospace"
            >
              {v.toFixed(1)}V
            </text>
          </g>
        ))}

        {/* Vertical SOC grid lines */}
        {[0, 20, 40, 60, 80, 100].map((s) => (
          <g key={s}>
            <line
              x1={xScale(s)}
              y1={pad.top}
              x2={xScale(s)}
              y2={height - pad.bottom}
              stroke="#f1f5f9"
              strokeWidth="1"
            />
            <text
              x={xScale(s)}
              y={height - 10}
              textAnchor="middle"
              fontSize="10"
              fill="#64748b"
              fontFamily="monospace"
            >
              {s}%
            </text>
          </g>
        ))}

        {/* LFP flat plateau highlight band */}
        {activeChem === 'lfp' && (
          <rect
            x={xScale(20)}
            y={pad.top}
            width={xScale(85) - xScale(20)}
            height={plotH}
            fill="#fef3c7"
            opacity="0.45"
          />
        )}

        {/* Inactive curves first */}
        {(['lfp', 'nmc', 'sib'] as const)
          .filter((c) => c !== activeChem)
          .map((chem) => (
            <path
              key={chem}
              d={curvePath(chem)}
              fill="none"
              stroke={styles[chem].stroke}
              strokeWidth="1.5"
              strokeDasharray="4 4"
              opacity="0.45"
            />
          ))}

        {/* Active curve */}
        <path
          d={curvePath(activeChem)}
          fill="none"
          stroke={styles[activeChem].stroke}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active operating crosshair */}
        <line
          x1={activeX}
          y1={pad.top}
          x2={activeX}
          y2={height - pad.bottom}
          stroke={styles[activeChem].stroke}
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.7"
        />
        <circle
          cx={activeX}
          cy={activeY}
          r="5.5"
          fill="#ffffff"
          stroke={styles[activeChem].stroke}
          strokeWidth="3"
        />
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          {(['lfp', 'nmc', 'sib'] as const).map((chem) => (
            <span
              key={chem}
              className={`inline-flex items-center gap-1.5 ${
                chem === activeChem ? 'font-bold text-slate-900' : 'opacity-65'
              }`}
            >
              <span
                className="inline-block h-2 w-4 rounded-full"
                style={{ backgroundColor: styles[chem].stroke }}
              />
              {styles[chem].label}
            </span>
          ))}
        </div>
        {activeChem === 'lfp' && (
          <span className="text-amber-700 font-medium">
            Shaded band = LFP flat plateau (20%–85% SOC)
          </span>
        )}
      </div>
    </div>
  );
}

function TemperatureDeratingChart({
  chemistryId,
  temperatureC,
}: {
  chemistryId: SupportedOcvChemistry;
  temperatureC: number;
}) {
  const width = 560;
  const height = 210;
  const pad = { top: 16, right: 20, bottom: 32, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minT = -30;
  const maxT = 65;

  const xScale = (t: number) => pad.left + ((t - minT) / (maxT - minT)) * plotW;
  const yScale = (pct: number) => pad.top + ((100 - pct) / 100) * plotH;

  const pts = TEMP_DERATING_CURVES[chemistryId];
  const makePath = (getter: (p: (typeof pts)[number]) => number) =>
    pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(p.tempC).toFixed(1)} ${yScale(getter(p)).toFixed(1)}`)
      .join(' ');

  const cursorX = xScale(temperatureC);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Temperature charge, discharge, and usable capacity derating chart"
      >
        {/* Sub-zero lithium plating zone for LFP & NMC */}
        {chemistryId !== 'sib' && (
          <rect
            x={xScale(-30)}
            y={pad.top}
            width={xScale(0) - xScale(-30)}
            height={plotH}
            fill="#fee2e2"
            opacity="0.55"
          />
        )}

        {/* Horizontal % grid lines */}
        {[0, 25, 50, 75, 100].map((pct) => (
          <g key={pct}>
            <line
              x1={pad.left}
              y1={yScale(pct)}
              x2={width - pad.right}
              y2={yScale(pct)}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
            <text
              x={pad.left - 8}
              y={yScale(pct) + 4}
              textAnchor="end"
              fontSize="10"
              fill="#64748b"
              fontFamily="monospace"
            >
              {pct}%
            </text>
          </g>
        ))}

        {/* Vertical Temp grid lines */}
        {[-30, -20, -10, 0, 10, 25, 45, 60].map((t) => (
          <g key={t}>
            <line
              x1={xScale(t)}
              y1={pad.top}
              x2={xScale(t)}
              y2={height - pad.bottom}
              stroke={t === 0 ? '#cbd5e1' : '#f1f5f9'}
              strokeWidth={t === 0 ? '1.5' : '1'}
            />
            <text
              x={xScale(t)}
              y={height - 10}
              textAnchor="middle"
              fontSize="10"
              fill="#64748b"
              fontFamily="monospace"
            >
              {t}°C
            </text>
          </g>
        ))}

        {/* Usable Capacity */}
        <path
          d={makePath((p) => p.usableCapacityPct)}
          fill="none"
          stroke="#d97706"
          strokeWidth="2"
          strokeDasharray="5 3"
        />
        {/* Discharge Limit */}
        <path
          d={makePath((p) => p.dischargeFactor * 100)}
          fill="none"
          stroke="#059669"
          strokeWidth="2.5"
        />
        {/* Charge Limit */}
        <path
          d={makePath((p) => p.chargeFactor * 100)}
          fill="none"
          stroke="#2563eb"
          strokeWidth="2.8"
        />

        {/* Current temperature marker */}
        <line
          x1={cursorX}
          y1={pad.top}
          x2={cursorX}
          y2={height - pad.bottom}
          stroke="#0f172a"
          strokeWidth="2"
        />
        <rect
          x={Math.min(Math.max(cursorX - 24, pad.left), width - pad.right - 48)}
          y={pad.top - 1}
          width="48"
          height="16"
          rx="4"
          fill="#0f172a"
        />
        <text
          x={Math.min(Math.max(cursorX, pad.left + 24), width - pad.right - 24)}
          y={pad.top + 10.5}
          textAnchor="middle"
          fontSize="9.5"
          fill="#ffffff"
          fontFamily="monospace"
          fontWeight="bold"
        >
          {temperatureC}°C
        </text>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="inline-block h-2 w-4 rounded-full bg-blue-600" />
            Charge Limit
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="inline-block h-2 w-4 rounded-full bg-emerald-600" />
            Discharge Limit
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-600" />
            Usable Capacity
          </span>
        </div>
        {chemistryId !== 'sib' && (
          <span className="text-red-700 font-medium">
            Red zone (≤ 0°C) = Lithium-plating charge lockout
          </span>
        )}
      </div>
    </div>
  );
}

export default function SocOcvTool() {
  const [chemistryId, setChemistryId] = useState<SupportedOcvChemistry>('lfp');
  const [seriesCountStr, setSeriesCountStr] = useState('16');
  const [packCapacityStr, setPackCapacityStr] = useState('280');
  const [nomChargeCStr, setNomChargeCStr] = useState('0.5');
  const [nomDischargeCStr, setNomDischargeCStr] = useState('1.0');
  const [socPct, setSocPct] = useState(50);
  const [temperatureC, setTemperatureC] = useState(25);
  const [reverseInputMode, setReverseInputMode] = useState<'pack' | 'cell'>('pack');
  const [measuredVoltageStr, setMeasuredVoltageStr] = useState('52.80');
  const [copied, setCopied] = useState(false);

  const parsedInput = useMemo<SocOcvInput>(() => {
    const num = (s: string) => (s.trim() === '' ? Number.NaN : Number(s));
    return {
      chemistryId,
      seriesCount: num(seriesCountStr),
      packCapacityAh: num(packCapacityStr),
      nominalChargeCRate: num(nomChargeCStr),
      nominalDischargeCRate: num(nomDischargeCStr),
      socPct,
      temperatureC,
    };
  }, [chemistryId, seriesCountStr, packCapacityStr, nomChargeCStr, nomDischargeCStr, socPct, temperatureC]);

  const analysis = useMemo(() => runSocOcvAnalysis(parsedInput), [parsedInput]);

  const syncMeasuredVoltageFor = (
    nextChem: SupportedOcvChemistry,
    nextNs: number,
    nextSoc: number,
    mode: 'pack' | 'cell',
  ) => {
    const cellV = socToCellOcv(nextChem, nextSoc);
    const displayV = mode === 'pack' ? cellV * nextNs : cellV;
    setMeasuredVoltageStr(displayV.toFixed(mode === 'pack' ? 2 : 3));
  };

  const handleChemistryChange = (nextChem: SupportedOcvChemistry) => {
    setChemistryId(nextChem);
    const ns = Number(seriesCountStr) || 1;
    syncMeasuredVoltageFor(nextChem, ns, socPct, reverseInputMode);
    setCopied(false);
  };

  const handleSeriesChange = (nextNsStr: string) => {
    setSeriesCountStr(nextNsStr);
    const ns = Number(nextNsStr);
    if (Number.isInteger(ns) && ns > 0) {
      syncMeasuredVoltageFor(chemistryId, ns, socPct, reverseInputMode);
    }
  };

  const handleSocSliderChange = (nextSoc: number) => {
    setSocPct(nextSoc);
    const ns = Number(seriesCountStr) || 1;
    syncMeasuredVoltageFor(chemistryId, ns, nextSoc, reverseInputMode);
  };

  const handleMeasuredVoltageChange = (valStr: string) => {
    setMeasuredVoltageStr(valStr);
    const v = Number(valStr);
    const ns = Number(seriesCountStr);
    if (!Number.isFinite(v) || v <= 0 || !Number.isInteger(ns) || ns <= 0) return;
    const cellV = reverseInputMode === 'pack' ? v / ns : v;
    const est = cellOcvToSocEstimate(chemistryId, cellV);
    setSocPct(Math.round(est.estimatedSocPct));
  };

  const handleReverseModeSwitch = (mode: 'pack' | 'cell') => {
    setReverseInputMode(mode);
    const ns = Number(seriesCountStr) || 1;
    syncMeasuredVoltageFor(chemistryId, ns, socPct, mode);
  };

  const handleCopySummary = async () => {
    if (!analysis.ok) return;
    const text = formatSocOcvSummary(parsedInput, analysis.data);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const validNs = Number.isInteger(parsedInput.seriesCount) && parsedInput.seriesCount > 0 ? parsedInput.seriesCount : 1;

  return (
    <div className="space-y-6">
      {/* Top Chemistry + String Selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1">
            {(['lfp', 'nmc', 'sib'] as const).map((chem) => {
              const active = chemistryId === chem;
              return (
                <button
                  key={chem}
                  type="button"
                  onClick={() => handleChemistryChange(chem)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {CHEMISTRIES[chem].name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mr-1">
              String:
            </span>
            {SERIES_QUICK_OPTIONS.map((opt) => {
              const active = seriesCountStr === String(opt.ns);
              return (
                <button
                  key={opt.ns}
                  type="button"
                  onClick={() => handleSeriesChange(String(opt.ns))}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-column bench */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: CONTROLS */}
        <div className="space-y-5 lg:col-span-5">
          {/* Card 1: Bidirectional SOC <-> OCV */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">1. SOC ↔ Rested OCV Lookup (25°C)</h2>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="socSlider" className="font-semibold text-slate-700">
                  State of Charge (SOC)
                </label>
                <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">{socPct}%</span>
              </div>
              <input
                id="socSlider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={socPct}
                onChange={(e) => handleSocSliderChange(Number(e.target.value))}
                className="mt-2 w-full accent-blue-600 cursor-pointer"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="measuredV" className="text-xs font-semibold text-slate-700">
                  Reverse Lookup: Measured Rested Voltage
                </label>
                <div className="inline-flex rounded bg-white border border-slate-200 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleReverseModeSwitch('pack')}
                    className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                      reverseInputMode === 'pack' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    Pack ({validNs}S)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReverseModeSwitch('cell')}
                    className={`rounded px-2 py-0.5 font-semibold cursor-pointer ${
                      reverseInputMode === 'cell' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    1S Cell
                  </button>
                </div>
              </div>
              <div className="relative mt-2">
                <input
                  id="measuredV"
                  type="number"
                  step="0.01"
                  value={measuredVoltageStr}
                  onChange={(e) => handleMeasuredVoltageChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-10 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-slate-400">
                  V
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Type a rested voltage (after ≥ 30 min zero load) to estimate SOC and see the ±15 mV error band.
              </p>
            </div>
          </section>

          {/* Card 2: Temperature Derating Controls */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">2. Cell Temperature &amp; Pack Ratings</h2>
              <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                {temperatureC}°C / {cToF(temperatureC).toFixed(0)}°F
              </span>
            </div>

            <div>
              <input
                aria-label="Cell Temperature Celsius"
                type="range"
                min={-30}
                max={65}
                step={1}
                value={temperatureC}
                onChange={(e) => setTemperatureC(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TEMP_QUICK_OPTIONS.map((t) => (
                  <button
                    key={t.tempC}
                    type="button"
                    onClick={() => setTemperatureC(t.tempC)}
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] font-medium cursor-pointer ${
                      temperatureC === t.tempC
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="nsInput" className="block text-xs font-semibold text-slate-700">
                  Series Count (Ns)
                </label>
                <input
                  id="nsInput"
                  type="number"
                  min="1"
                  step="1"
                  value={seriesCountStr}
                  onChange={(e) => handleSeriesChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="capInput" className="block text-xs font-semibold text-slate-700">
                  Pack Capacity (Ah)
                </label>
                <input
                  id="capInput"
                  type="number"
                  min="1"
                  step="1"
                  value={packCapacityStr}
                  onChange={(e) => setPackCapacityStr(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="chgCInput" className="block text-xs font-semibold text-slate-700">
                  25°C Charge C-Rate
                </label>
                <input
                  id="chgCInput"
                  type="number"
                  min="0.05"
                  step="0.1"
                  value={nomChargeCStr}
                  onChange={(e) => setNomChargeCStr(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="disCInput" className="block text-xs font-semibold text-slate-700">
                  25°C Discharge C-Rate
                </label>
                <input
                  id="disCInput"
                  type="number"
                  min="0.05"
                  step="0.1"
                  value={nomDischargeCStr}
                  onChange={(e) => setNomDischargeCStr(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Card 3: Quick Clickable SOC-OCV Table */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-slate-900">
              3. Quick {validNs}S {CHEMISTRIES[chemistryId].shortName} Reference Table
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">Click any row to inspect that operating point.</p>
            <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-left font-mono text-xs tabular-nums">
                <thead className="bg-slate-50 text-[11px] text-slate-500">
                  <tr>
                    <th className="px-3 py-2">SOC</th>
                    <th className="px-3 py-2">Cell OCV</th>
                    <th className="px-3 py-2 text-right">Pack ({validNs}S)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0].map((s) => {
                    const cellV = socToCellOcv(chemistryId, s);
                    const packV = cellV * validNs;
                    const isSelected = Math.abs(socPct - s) <= 2;
                    return (
                      <tr
                        key={s}
                        onClick={() => handleSocSliderChange(s)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50 font-bold text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <td className="px-3 py-1.5">{s}%</td>
                        <td className="px-3 py-1.5">{cellV.toFixed(3)} V</td>
                        <td className="px-3 py-1.5 text-right">{packV.toFixed(2)} V</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: LIVE CHARTS, KPIS & ALERTS */}
        <div className="space-y-5 lg:col-span-7">
          {!analysis.ok ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6">
              <h3 className="text-sm font-bold text-red-900">Input Validation Required</h3>
              <ul className="mt-2 list-disc pl-5 space-y-1 text-sm text-red-800">
                {analysis.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          ) : (
            <>
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-900 px-5 py-4 text-white">
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-sm tabular-nums">
                  <span className="font-bold">{CHEMISTRIES[chemistryId].shortName}</span>
                  <span className="text-slate-500">|</span>
                  <span className="text-blue-300">
                    {socPct}% SOC → {analysis.data.packOcvV.toFixed(2)} V ({analysis.data.cellOcvV.toFixed(3)} V/cell)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    copied ? 'bg-emerald-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-500'
                  }`}
                >
                  {copied ? 'Copied Reference Sheet' : 'Copy Reference Table'}
                </button>
              </div>

              {/* SOC-OCV Chart & Uncertainty KPI */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Rested 25°C OCV vs. SOC Comparison
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                      analysis.data.socEstimate.isFlatPlateau
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    ±15 mV SOC Band: {analysis.data.socEstimate.minSocPct.toFixed(0)}%–
                    {analysis.data.socEstimate.maxSocPct.toFixed(0)}% (±
                    {analysis.data.socEstimate.uncertaintyPlusMinusPct.toFixed(1)}%)
                  </span>
                </div>
                <div className="mt-4">
                  <OcvComparisonChart
                    activeChem={chemistryId}
                    socPct={socPct}
                    cellOcvV={analysis.data.cellOcvV}
                  />
                </div>
              </section>

              {/* Temperature Derating KPIs + Chart */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    BMS Thermal Derating at {temperatureC}°C ({analysis.data.derating.temperatureF.toFixed(0)}°F)
                  </h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    Nom: {analysis.data.derating.nominalEnergyKwh.toFixed(1)} kWh
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div
                    className={`rounded-lg border p-3.5 ${
                      analysis.data.derating.allowedChargeCurrentA === 0
                        ? 'border-red-200 bg-red-50'
                        : 'border-blue-200 bg-blue-50/60'
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-slate-600">Allowed Charge (CCL)</span>
                    <p
                      className={`mt-1 font-mono text-xl font-extrabold tabular-nums ${
                        analysis.data.derating.allowedChargeCurrentA === 0 ? 'text-red-700' : 'text-blue-950'
                      }`}
                    >
                      {analysis.data.derating.allowedChargeCurrentA.toFixed(0)} A
                    </p>
                    <p className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {analysis.data.derating.allowedChargeCRate.toFixed(2)}C ·{' '}
                      {analysis.data.derating.allowedChargePowerKw.toFixed(1)} kW
                    </p>
                  </div>

                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
                    <span className="text-[11px] font-semibold text-slate-600">Allowed Discharge (DCL)</span>
                    <p className="mt-1 font-mono text-xl font-extrabold text-emerald-950 tabular-nums">
                      {analysis.data.derating.allowedDischargeCurrentA.toFixed(0)} A
                    </p>
                    <p className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {analysis.data.derating.allowedDischargeCRate.toFixed(2)}C ·{' '}
                      {analysis.data.derating.allowedDischargePowerKw.toFixed(1)} kW
                    </p>
                  </div>

                  <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3.5">
                    <span className="text-[11px] font-semibold text-slate-600">Usable Capacity Est.</span>
                    <p className="mt-1 font-mono text-xl font-extrabold text-amber-950 tabular-nums">
                      {analysis.data.derating.usableCapacityPct.toFixed(0)}%
                    </p>
                    <p className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {analysis.data.derating.usableEnergyKwh.toFixed(1)} kWh available
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <TemperatureDeratingChart chemistryId={chemistryId} temperatureC={temperatureC} />
                </div>
              </section>

              {/* BMS Engineering Alerts */}
              {analysis.data.alerts.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    BMS Thermal &amp; Estimation Alerts ({analysis.data.alerts.length})
                  </h3>
                  {analysis.data.alerts.map((alert) => (
                    <div
                      key={alert.code}
                      className={`rounded-xl border p-4 text-sm ${SEVERITY_STYLES[alert.severity]}`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${SEVERITY_BADGE[alert.severity]}`}
                        >
                          {alert.severity}
                        </span>
                        <span className="font-bold">{alert.title}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed opacity-90">{alert.detail}</p>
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
