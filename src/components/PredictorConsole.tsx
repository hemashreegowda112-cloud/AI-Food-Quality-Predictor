import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  Eye,
  Hand,
  Loader2,
  ShieldAlert,
  Thermometer,
  Wind,
  XCircle,
} from 'lucide-react';
import {
  computeKineticBaseline,
  FOOD_CATEGORY_LABELS,
  FOOD_PROFILES,
  formatDuration,
  PACKAGING_LABELS,
} from '../lib/foodKinetics.ts';
import type {
  AIPredictionResponse,
  FoodCategory,
  PackagingType,
  PredictionInput,
  SafetyStatus,
} from '../types/prediction.ts';
import { DecayCurveChart } from './DecayCurveChart.tsx';

interface PredictorConsoleProps {
  input: PredictionInput;
  onChangeInput: (next: PredictionInput) => void;
  prediction: AIPredictionResponse | null;
  predictionInputSnapshot: PredictionInput | null;
  isLoading: boolean;
  error: string | null;
  onRunPrediction: (overrideInput?: PredictionInput) => void;
}

const ENV_PRESETS: Array<{ label: string; tempC: number; humidityPct: number }> = [
  { label: 'Fridge (4°C · 45%)', tempC: 4, humidityPct: 45 },
  { label: 'Room (22°C · 55%)', tempC: 22, humidityPct: 55 },
  { label: 'Warm (30°C · 75%)', tempC: 30, humidityPct: 75 },
  { label: 'Freezer (-18°C · 30%)', tempC: -18, humidityPct: 30 },
];

const QUICK_SCENARIOS: Array<{ label: string; input: PredictionInput }> = [
  {
    label: 'Milk on Counter (10h · 23°C)',
    input: {
      foodId: 'whole-milk',
      foodName: 'Fresh Whole Milk (Pasteurized)',
      category: 'dairy',
      temperatureC: 23,
      humidityPct: 58,
      durationHours: 10,
      packaging: 'opened_container',
      printedLabelDays: 10,
    },
  },
  {
    label: 'Chicken in Fridge (42h · 4°C)',
    input: {
      foodId: 'chicken-breast',
      foodName: 'Raw Chicken Breast',
      category: 'meat_poultry',
      temperatureC: 4,
      humidityPct: 78,
      durationHours: 42,
      packaging: 'sealed_original',
      printedLabelDays: 3,
    },
  },
  {
    label: 'Strawberries Humid (24h · 85% RH)',
    input: {
      foodId: 'strawberries',
      foodName: 'Fresh Strawberries',
      category: 'produce',
      temperatureC: 18,
      humidityPct: 85,
      durationHours: 24,
      packaging: 'opened_container',
      printedLabelDays: 5,
    },
  },
];

export const PredictorConsole: React.FC<PredictorConsoleProps> = ({
  input,
  onChangeInput,
  prediction,
  predictionInputSnapshot,
  isLoading,
  error,
  onRunPrediction,
}) => {
  const [foodMode, setFoodMode] = useState<'catalog' | 'custom'>(
    input.foodId === 'custom-food' ? 'custom' : 'catalog'
  );
  const [durationUnit, setDurationUnit] = useState<'hours' | 'days'>('hours');

  const liveBaseline = useMemo(() => computeKineticBaseline(input), [input]);

  const isStale = useMemo(() => {
    if (!prediction || !predictionInputSnapshot) return false;
    return JSON.stringify(input) !== JSON.stringify(predictionInputSnapshot);
  }, [input, prediction, predictionInputSnapshot]);

  const activeQuality = prediction && !isStale ? prediction.qualityScore : liveBaseline.currentQualityPct;
  const activeRemainingHours =
    prediction && !isStale ? prediction.estimatedRemainingHours : liveBaseline.remainingHours;
  const activeTotalHours =
    prediction && !isStale ? prediction.estimatedTotalShelfLifeHours : liveBaseline.estimatedTotalHours;

  const derivedStatus: SafetyStatus = useMemo(() => {
    if (prediction && !isStale) return prediction.safetyStatus;
    if (activeQuality < 40 || activeRemainingHours <= 0) return 'discard';
    if (activeQuality < 70 || liveBaseline.inDangerZone) return 'caution';
    return 'safe';
  }, [prediction, isStale, activeQuality, activeRemainingHours, liveBaseline.inDangerZone]);

  const derivedLabel = useMemo(() => {
    if (prediction && !isStale) return prediction.safetyLabel;
    if (derivedStatus === 'discard') return 'Spoiled / Safety Risk — Discard';
    if (derivedStatus === 'caution') return 'Inspect Before Consuming';
    return 'Estimated Safe to Consume';
  }, [prediction, isStale, derivedStatus]);

  const handleSelectCatalogFood = (foodId: string) => {
    const found = FOOD_PROFILES.find((f) => f.id === foodId);
    if (!found) return;
    onChangeInput({
      ...input,
      foodId: found.id,
      foodName: found.name,
      category: found.category,
      printedLabelDays: found.typicalLabelDays,
    });
  };

  const handleToggleFoodMode = (mode: 'catalog' | 'custom') => {
    setFoodMode(mode);
    if (mode === 'custom') {
      onChangeInput({
        ...input,
        foodId: 'custom-food',
        foodName: input.foodId === 'custom-food' ? input.foodName : '',
      });
    } else {
      const fallback = FOOD_PROFILES[0];
      onChangeInput({
        ...input,
        foodId: fallback.id,
        foodName: fallback.name,
        category: fallback.category,
        printedLabelDays: fallback.typicalLabelDays,
      });
    }
  };

  const displayDurationValue =
    durationUnit === 'days'
      ? Number((input.durationHours / 24).toFixed(2))
      : input.durationHours;

  const handleDurationChange = (val: number) => {
    const safeVal = Number.isFinite(val) ? Math.max(0, val) : 0;
    const hours = durationUnit === 'days' ? Math.round(safeVal * 24 * 10) / 10 : safeVal;
    onChangeInput({
      ...input,
      durationHours: Math.min(8760, hours),
    });
  };

  const renderStatusBadge = (status: SafetyStatus, label: string) => {
    if (status === 'safe') {
      return (
        <div className="inline-flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="text-sm font-semibold">{label}</span>
        </div>
      );
    }
    if (status === 'caution') {
      return (
        <div className="inline-flex items-center gap-2 text-amber-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span className="text-sm font-semibold">{label}</span>
        </div>
      );
    }
    return (
      <div className="inline-flex items-center gap-2 text-rose-700">
        <XCircle className="h-4 w-4 shrink-0" />
        <span className="text-sm font-semibold">{label}</span>
      </div>
    );
  };

  const tempF = ((input.temperatureC * 9) / 5 + 32).toFixed(1);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start">
        {/* LEFT CONTROL COLUMN */}
        <aside className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                1. Food Item &amp; Packaging
              </h2>
              <div className="flex items-center rounded-md bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleToggleFoodMode('catalog')}
                  className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    foodMode === 'catalog'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Catalog
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFoodMode('custom')}
                  className={`rounded px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    foodMode === 'custom'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Custom
                </button>
              </div>
            </div>

            {foodMode === 'catalog' ? (
              <div className="space-y-1.5">
                <label htmlFor="food-select" className="block text-xs font-medium text-slate-600">
                  Select Food Profile
                </label>
                <select
                  id="food-select"
                  value={input.foodId}
                  onChange={(e) => handleSelectCatalogFood(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  {FOOD_PROFILES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500">
                  {liveBaseline.profile.categoryLabel} · Optimal {liveBaseline.profile.optimalTempC}°C / {liveBaseline.profile.optimalHumidityPct}% RH
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label htmlFor="custom-food-name" className="block text-xs font-medium text-slate-600">
                    Food Name
                  </label>
                  <input
                    id="custom-food-name"
                    type="text"
                    value={input.foodName}
                    onChange={(e) =>
                      onChangeInput({ ...input, foodId: 'custom-food', foodName: e.target.value })
                    }
                    placeholder="e.g., Leftover Salmon Sushi, Oat Milk..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="custom-food-cat" className="block text-xs font-medium text-slate-600">
                    Food Category
                  </label>
                  <select
                    id="custom-food-cat"
                    value={input.category}
                    onChange={(e) =>
                      onChangeInput({ ...input, category: e.target.value as FoodCategory })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    {Object.entries(FOOD_CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="space-y-1.5">
                <label htmlFor="packaging-select" className="block text-xs font-medium text-slate-600">
                  Packaging / Exposure
                </label>
                <select
                  id="packaging-select"
                  value={input.packaging}
                  onChange={(e) =>
                    onChangeInput({ ...input, packaging: e.target.value as PackagingType })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  {Object.entries(PACKAGING_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="printed-days" className="block text-xs font-medium text-slate-600">
                  Printed Expiry Window (Days, Optional)
                </label>
                <input
                  id="printed-days"
                  type="number"
                  min={1}
                  max={1825}
                  value={input.printedLabelDays ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? null : Number(e.target.value);
                    onChangeInput({ ...input, printedLabelDays: val });
                  }}
                  placeholder="e.g., 7"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                2. Storage Environment
              </h2>
              <span className="text-xs text-slate-500">Quick Presets</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {ENV_PRESETS.map((preset) => {
                const active =
                  Math.abs(input.temperatureC - preset.tempC) < 0.5 &&
                  Math.abs(input.humidityPct - preset.humidityPct) < 2;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChangeInput({
                        ...input,
                        temperatureC: preset.tempC,
                        humidityPct: preset.humidityPct,
                      })
                    }
                    className={`rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Temperature Control */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label htmlFor="temp-input" className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Thermometer className="h-3.5 w-3.5 text-slate-400" />
                  <span>Temperature</span>
                </label>
                <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
                  <input
                    id="temp-input"
                    type="number"
                    min={-25}
                    max={50}
                    step={0.5}
                    value={input.temperatureC}
                    onChange={(e) =>
                      onChangeInput({
                        ...input,
                        temperatureC: Math.max(-25, Math.min(50, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  <span className="text-slate-500">°C ({tempF}°F)</span>
                </div>
              </div>
              <input
                type="range"
                min={-20}
                max={45}
                step={0.5}
                value={input.temperatureC}
                onChange={(e) =>
                  onChangeInput({ ...input, temperatureC: Number(e.target.value) })
                }
                aria-label="Storage temperature in Celsius"
                className="w-full accent-sky-600 cursor-pointer"
              />
              <div className="flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                <span>-20°C</span>
                <span>4°C Fridge</span>
                <span>22°C Room</span>
                <span>45°C</span>
              </div>

              {liveBaseline.inDangerZone && (
                <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>
                    In USDA Danger Zone (4.5°C–60°C): bacterial proliferation accelerates rapidly for this perishable food.
                  </span>
                </div>
              )}
            </div>

            {/* Humidity Control */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <label htmlFor="rh-input" className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Droplets className="h-3.5 w-3.5 text-slate-400" />
                  <span>Relative Humidity</span>
                </label>
                <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
                  <input
                    id="rh-input"
                    type="number"
                    min={10}
                    max={98}
                    step={1}
                    value={input.humidityPct}
                    onChange={(e) =>
                      onChangeInput({
                        ...input,
                        humidityPct: Math.max(10, Math.min(98, Number(e.target.value) || 10)),
                      })
                    }
                    className="w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  <span className="text-slate-500">% RH</span>
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={98}
                step={1}
                value={input.humidityPct}
                onChange={(e) =>
                  onChangeInput({ ...input, humidityPct: Number(e.target.value) })
                }
                aria-label="Relative humidity percentage"
                className="w-full accent-sky-600 cursor-pointer"
              />
              <div className="flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                <span>10% Dry</span>
                <span>50% Moderate</span>
                <span>98% Saturated</span>
              </div>
            </div>

            {/* Storage Duration Control */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <label htmlFor="duration-input" className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Elapsed Storage Duration</span>
                </label>
                <div className="flex items-center rounded bg-slate-100 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDurationUnit('hours')}
                    className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                      durationUnit === 'hours' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Hours
                  </button>
                  <button
                    type="button"
                    onClick={() => setDurationUnit('days')}
                    className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                      durationUnit === 'days' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Days
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="duration-input"
                  type="number"
                  min={0}
                  max={durationUnit === 'days' ? 365 : 8760}
                  step={durationUnit === 'days' ? 0.5 : 1}
                  value={displayDurationValue}
                  onChange={(e) => handleDurationChange(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-semibold tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
                />
                <span className="w-16 shrink-0 font-mono text-xs text-slate-500">
                  {durationUnit === 'days' ? 'days' : 'hours'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={durationUnit === 'days' ? 30 : 240}
                step={durationUnit === 'days' ? 0.5 : 1}
                value={Math.min(displayDurationValue, durationUnit === 'days' ? 30 : 240)}
                onChange={(e) => handleDurationChange(Number(e.target.value))}
                aria-label="Elapsed storage duration"
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="p-5 bg-slate-50/70">
            <button
              type="button"
              disabled={isLoading || !input.foodName.trim()}
              onClick={() => onRunPrediction()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Spoilage Kinetics...</span>
                </>
              ) : (
                <span>Predict Quality &amp; Shelf Life</span>
              )}
            </button>
            <p className="mt-2 text-center text-xs text-slate-500">
              Combines Q10 kinetic modeling with AI food-safety analysis
            </p>
          </div>
        </aside>

        {/* RIGHT ANALYTICAL VIEWPORT */}
        <section className="space-y-6 min-w-0">
          {/* Header & Sample Scenario Bar */}
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1 max-w-2xl">
              <h1
                className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                {input.foodName.trim() || 'Food Quality & Shelf-Life Analysis'}
              </h1>
              <p className="text-sm text-slate-600">
                {FOOD_CATEGORY_LABELS[input.category]} · {PACKAGING_LABELS[input.packaging]} · Stored{' '}
                <span className="font-mono tabular-nums text-slate-900">{input.durationHours}h</span> at{' '}
                <span className="font-mono tabular-nums text-slate-900">{input.temperatureC}°C</span> &amp;{' '}
                <span className="font-mono tabular-nums text-slate-900">{input.humidityPct}% RH</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {QUICK_SCENARIOS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => {
                    setFoodMode('catalog');
                    onChangeInput(sc.input);
                    onRunPrediction(sc.input);
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                <div>
                  <div className="font-semibold">AI Prediction Unavailable</div>
                  <div className="text-xs text-rose-800">{error}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRunPrediction()}
                className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-100 shrink-0 cursor-pointer"
              >
                Retry Prediction
              </button>
            </div>
          )}

          {/* Stale / Preview Notice */}
          {(!prediction || isStale) && !isLoading && (
            <div className="flex flex-col gap-3 rounded-lg border border-sky-200 bg-sky-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-700">
                <strong className="font-semibold text-slate-900">
                  {prediction ? 'Parameters updated since last AI assessment.' : 'Live Kinetic Preview active.'}
                </strong>{' '}
                Run AI prediction for food-specific microbiology, sensory inspection cues, and preservation actions.
              </div>
              <button
                type="button"
                onClick={() => onRunPrediction()}
                disabled={!input.foodName.trim()}
                className="rounded-md bg-sky-700 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sky-800 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                Run AI Assessment
              </button>
            </div>
          )}

          {/* Primary KPI Strip */}
          <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 sm:divide-x xl:grid-cols-4">
            <div className="p-5 space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Estimated Quality Score</div>
              <div className="flex items-baseline">
                <span className="font-mono text-3xl font-bold tabular-nums text-slate-900">
                  {Math.round(activeQuality)}
                </span>
                <span className="ml-1.5 font-mono text-xs text-slate-400">/ 100</span>
              </div>
              <div className="text-xs text-slate-600">
                {prediction && !isStale ? prediction.qualityGrade : 'Kinetic Freshness Index'}
              </div>
            </div>

            <div className="p-5 space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Consumption Safety Verdict</div>
              <div className="pt-1">{renderStatusBadge(derivedStatus, derivedLabel)}</div>
              <div className="text-xs text-slate-500">
                {prediction && !isStale
                  ? `Confidence: ${prediction.confidenceLevel}`
                  : liveBaseline.inDangerZone
                    ? 'Active thermal danger zone'
                    : 'Modeled kinetic status'}
              </div>
            </div>

            <div className="p-5 space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Remaining Shelf Life</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {formatDuration(activeRemainingHours)}
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                Total window: {formatDuration(activeTotalHours)}
              </div>
            </div>

            <div className="p-5 space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Decay Rate vs. Optimal</div>
              <div className="flex items-baseline">
                <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                  {liveBaseline.accelerationFactor.toFixed(1)}×
                </span>
                <span className="ml-1.5 font-mono text-xs text-slate-400">RATE</span>
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                Optimal life: {formatDuration(liveBaseline.optimalRemainingHours)} left
              </div>
            </div>
          </div>

          {/* Decay Curve Chart */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <DecayCurveChart
              points={liveBaseline.curvePoints}
              elapsedHours={input.durationHours}
              horizonHours={liveBaseline.curveHorizonHours}
              estimatedTotalHours={activeTotalHours}
              optimalTotalHours={liveBaseline.optimalTotalHours}
              currentTempC={input.temperatureC}
              optimalTempC={liveBaseline.profile.optimalTempC}
            />
          </div>

          {/* AI Microbiological & Environmental Analysis */}
          {prediction && !isStale ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Why Expiry Dates Differ From Reality
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {prediction.expiryVsRealityAnalysis}
                  </p>
                  <div className="border-t border-slate-100 pt-3">
                    <div className="text-xs font-medium text-slate-500">
                      Dominant Spoilage Mechanism
                    </div>
                    <div className="mt-1 text-sm font-medium text-slate-900">
                      {prediction.dominantSpoilageMechanism}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Environmental Impact Breakdown
                  </h3>
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-slate-500">
                      Temperature Effect ({input.temperatureC}°C)
                    </div>
                    <p className="text-sm text-slate-700">{prediction.temperatureImpactSummary}</p>
                  </div>
                  <div className="border-t border-slate-100 pt-3 space-y-1">
                    <div className="text-xs font-medium text-slate-500">
                      Humidity &amp; Moisture Effect ({input.humidityPct}% RH)
                    </div>
                    <p className="text-sm text-slate-700">{prediction.humidityImpactSummary}</p>
                  </div>
                </div>
              </div>

              {/* Sensory Checkpoints */}
              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Consumer Sensory Checkpoints Before Eating
                  </h3>
                  <p className="text-xs text-slate-500">
                    Note: Pathogens like Bacillus cereus or Salmonella can be present without visible spoilage if held in warm temperatures.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:divide-x sm:divide-slate-200">
                  <div className="space-y-1.5 sm:pr-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <Eye className="h-3.5 w-3.5 text-slate-500" />
                      <span>Visual Inspection</span>
                    </div>
                    <p className="text-sm text-slate-700">{prediction.sensoryCheckpoints.visual}</p>
                  </div>
                  <div className="space-y-1.5 sm:px-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <Wind className="h-3.5 w-3.5 text-slate-500" />
                      <span>Odor Assessment</span>
                    </div>
                    <p className="text-sm text-slate-700">{prediction.sensoryCheckpoints.odor}</p>
                  </div>
                  <div className="space-y-1.5 sm:pl-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <Hand className="h-3.5 w-3.5 text-slate-500" />
                      <span>Texture &amp; Surface</span>
                    </div>
                    <p className="text-sm text-slate-700">{prediction.sensoryCheckpoints.texture}</p>
                  </div>
                </div>
              </div>

              {/* Storage Optimization & Scenario Matrix */}
              <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      Preservation Recommendation
                    </h3>
                    <p className="mt-1 text-sm text-slate-700">
                      {prediction.storageRecommendation.actionSummary}
                    </p>
                  </div>
                  <div className="flex items-center gap-5 shrink-0 rounded-md border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs tabular-nums">
                    <div>
                      <div className="text-slate-500">Target Temp</div>
                      <div className="font-semibold text-slate-900">
                        {prediction.storageRecommendation.targetTempC}°C
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Target RH</div>
                      <div className="font-semibold text-slate-900">
                        {prediction.storageRecommendation.targetHumidityPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Est. Gain</div>
                      <div className="font-semibold text-emerald-700">
                        +{formatDuration(prediction.storageRecommendation.potentialGainHours)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto border-t border-slate-200 pt-4">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                        <th className="pb-2.5">Storage Scenario</th>
                        <th className="pb-2.5 text-right">Conditions</th>
                        <th className="pb-2.5 text-right">Total Window</th>
                        <th className="pb-2.5 text-right">Remaining From Now</th>
                        <th className="pb-2.5 text-right">Difference vs. Current</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                      {liveBaseline.scenarios.map((sc) => (
                        <tr key={sc.label}>
                          <td className="py-2.5 font-sans text-sm font-medium text-slate-900">
                            {sc.label}
                          </td>
                          <td className="py-2.5 text-right text-slate-600">
                            {sc.temperatureC}°C · {sc.humidityPct}% RH
                          </td>
                          <td className="py-2.5 text-right text-slate-700">
                            {formatDuration(sc.totalShelfLifeHours)}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-slate-900">
                            {formatDuration(sc.remainingHours)}
                          </td>
                          <td
                            className={`py-2.5 text-right font-semibold ${
                              sc.deltaVsCurrentHours > 0.5
                                ? 'text-emerald-700'
                                : sc.deltaVsCurrentHours < -0.5
                                  ? 'text-rose-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {sc.deltaVsCurrentHours > 0
                              ? `+${sc.deltaVsCurrentHours.toFixed(1)}h`
                              : sc.deltaVsCurrentHours < 0
                                ? `${sc.deltaVsCurrentHours.toFixed(1)}h`
                                : 'Baseline'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : isLoading ? (
            <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
              <div className="h-4 w-56 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                <div className="h-20 animate-pulse rounded bg-slate-100" />
                <div className="h-20 animate-pulse rounded bg-slate-100" />
                <div className="h-20 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
};
