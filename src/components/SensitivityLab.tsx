import React, { useMemo } from 'react';
import { computeKineticBaseline, formatDuration, PACKAGING_LABELS } from '../lib/foodKinetics.ts';
import type { PredictionInput } from '../types/prediction.ts';

interface SensitivityLabProps {
  input: PredictionInput;
  onChangeInput: (next: PredictionInput) => void;
  onRunInPredictor: () => void;
}

const TEMP_COLUMNS = [-18, 0, 4, 8, 15, 22, 30];
const RH_ROWS = [35, 55, 75, 90];

export const SensitivityLab: React.FC<SensitivityLabProps> = ({
  input,
  onChangeInput,
  onRunInPredictor,
}) => {
  const matrix = useMemo(() => {
    return RH_ROWS.map((rh) => ({
      rh,
      cells: TEMP_COLUMNS.map((tempC) => {
        const res = computeKineticBaseline({
          ...input,
          temperatureC: tempC,
          humidityPct: rh,
        });
        return {
          tempC,
          rh,
          remainingHours: res.remainingHours,
          totalHours: res.estimatedTotalHours,
          quality: res.currentQualityPct,
          inDangerZone: res.inDangerZone,
        };
      }),
    }));
  }, [input]);

  const currentBaseline = useMemo(() => computeKineticBaseline(input), [input]);

  const getCellTone = (quality: number, remainingHours: number) => {
    if (remainingHours <= 0 || quality < 40) {
      return 'bg-rose-50 text-rose-900 border-rose-200';
    }
    if (quality < 70) {
      return 'bg-amber-50 text-amber-900 border-amber-200';
    }
    return 'bg-emerald-50 text-emerald-900 border-emerald-200';
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Temperature &amp; Humidity Sensitivity Matrix
          </h1>
          <p className="text-sm text-slate-600">
            Inspect how storage temperature and relative humidity shift remaining shelf life for{' '}
            <span className="font-medium text-slate-900">{input.foodName}</span> ({PACKAGING_LABELS[input.packaging]} ·{' '}
            <span className="font-mono tabular-nums">{input.durationHours}h</span> elapsed). Click any cell to test those conditions.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunInPredictor}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Analyze Active Cell with AI
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
          <div className="text-xs font-medium text-slate-500">Current Reference Item</div>
          <div className="font-display text-lg font-semibold text-slate-900">{input.foodName}</div>
          <div className="text-xs text-slate-600">
            Optimal Storage: <span className="font-mono tabular-nums text-slate-900">{currentBaseline.profile.optimalTempC}°C</span> at{' '}
            <span className="font-mono tabular-nums text-slate-900">{currentBaseline.profile.optimalHumidityPct}% RH</span>
          </div>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
            Primary Mechanism: {currentBaseline.profile.primaryPathway}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
          <div className="text-xs font-medium text-slate-500">Selected Environment</div>
          <div className="flex items-baseline gap-4">
            <div>
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">{input.temperatureC}°C</span>
              <span className="ml-1.5 text-xs font-mono text-slate-500">TEMP</span>
            </div>
            <div>
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">{input.humidityPct}%</span>
              <span className="ml-1.5 text-xs font-mono text-slate-500">RH</span>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
            Kinetic Decay Multiplier:{' '}
            <span className="font-mono font-medium tabular-nums text-slate-900">
              {currentBaseline.accelerationFactor}×
            </span>{' '}
            vs. optimal storage
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
          <div className="text-xs font-medium text-slate-500">Modeled Remaining Shelf Life</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatDuration(currentBaseline.remainingHours)}
          </div>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
            Quality Index:{' '}
            <span className="font-mono font-medium tabular-nums text-slate-900">
              {currentBaseline.currentQualityPct.toFixed(1)}%
            </span>{' '}
            · Optimal Remaining: {formatDuration(currentBaseline.optimalRemainingHours)}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Remaining Shelf-Life Matrix (Hours &amp; Quality %)
            </h2>
            <p className="text-xs text-slate-500">
              Columns represent storage temperature (°C); rows represent relative humidity (% RH)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span>Fresh (≥70% Quality)</span>
            <span>·</span>
            <span>Caution (40–69%)</span>
            <span>·</span>
            <span>Spoiled / Expired (&lt;40%)</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1.5 text-left">
            <thead>
              <tr>
                <th className="px-3 py-2 text-xs font-medium text-slate-500">RH \ Temp</th>
                {TEMP_COLUMNS.map((t) => (
                  <th
                    key={t}
                    className="px-3 py-2 text-center font-mono text-xs font-semibold tabular-nums text-slate-700"
                  >
                    {t}°C ({Math.round((t * 9) / 5 + 32)}°F)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row) => (
                <tr key={row.rh}>
                  <td className="px-3 py-2 font-mono text-xs font-semibold tabular-nums text-slate-700 whitespace-nowrap">
                    {row.rh}% RH
                  </td>
                  {row.cells.map((cell) => {
                    const isSelected =
                      Math.abs(input.temperatureC - cell.tempC) < 0.5 &&
                      Math.abs(input.humidityPct - cell.rh) < 0.5;
                    return (
                      <td key={`${row.rh}-${cell.tempC}`} className="p-0">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeInput({
                              ...input,
                              temperatureC: cell.tempC,
                              humidityPct: cell.rh,
                            })
                          }
                          className={`w-full rounded-md border p-2.5 text-left transition-colors cursor-pointer ${getCellTone(
                            cell.quality,
                            cell.remainingHours
                          )} ${isSelected ? 'ring-2 ring-slate-900 ring-offset-1' : 'hover:brightness-95'}`}
                        >
                          <div className="font-mono text-sm font-semibold tabular-nums">
                            {cell.remainingHours <= 0
                              ? '0h'
                              : cell.remainingHours >= 72
                                ? `${(cell.remainingHours / 24).toFixed(1)}d`
                                : `${cell.remainingHours.toFixed(0)}h`}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] tabular-nums opacity-85">
                            Q: {cell.quality.toFixed(0)}%
                          </div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
