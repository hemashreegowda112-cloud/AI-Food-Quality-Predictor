import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, RotateCcw, Search, Trash2, XCircle } from 'lucide-react';
import { formatDuration } from '../lib/foodKinetics.ts';
import type { SafetyStatus, SavedPredictionLog } from '../types/prediction.ts';

interface SavedLogsViewProps {
  logs: SavedPredictionLog[];
  onReloadLog: (log: SavedPredictionLog) => void;
  onDeleteLog: (id: string) => void;
  onClearAll: () => void;
  onGoToPredictor: () => void;
}

export const SavedLogsView: React.FC<SavedLogsViewProps> = ({
  logs,
  onReloadLog,
  onDeleteLog,
  onClearAll,
  onGoToPredictor,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<SafetyStatus | 'all'>('all');

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesStatus = statusFilter === 'all' || log.result.safetyStatus === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        log.input.foodName.toLowerCase().includes(q) ||
        log.result.dominantSpoilageMechanism.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [logs, search, statusFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Timestamp',
      'Food Item',
      'Category',
      'Temperature (C)',
      'Humidity (%)',
      'Elapsed Hours',
      'Quality Score',
      'Safety Status',
      'Remaining Hours',
      'Dominant Mechanism',
    ];
    const rows = filteredLogs.map((l) => [
      l.createdAt,
      `"${l.input.foodName.replace(/"/g, '""')}"`,
      l.input.category,
      l.input.temperatureC,
      l.input.humidityPct,
      l.input.durationHours,
      l.result.qualityScore,
      l.result.safetyLabel,
      l.result.estimatedRemainingHours,
      `"${l.result.dominantSpoilageMechanism.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shelflab-assessments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderStatus = (status: SafetyStatus, label: string) => {
    if (status === 'safe') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    if (status === 'caution') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Saved Quality Assessments
          </h1>
          <p className="text-sm text-slate-600">
            Inspection logs stored locally in your browser. Reload any past scenario to update elapsed duration or export records as CSV.
          </p>
        </div>

        {logs.length > 0 && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV</span>
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          </div>
        )}
      </div>

      {logs.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            No saved assessments yet
          </h2>
          <p className="mx-auto max-w-md text-sm text-slate-500">
            Run an AI food quality prediction in the Predictor workspace and every completed assessment will appear here for comparison and export.
          </p>
          <button
            type="button"
            onClick={onGoToPredictor}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 cursor-pointer"
          >
            Go to Predictor
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
              {(['all', 'safe', 'caution', 'discard'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status === 'all' ? `All (${logs.length})` : status}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter saved foods..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Food &amp; Timestamp</th>
                  <th className="px-4 py-3 text-right">Conditions</th>
                  <th className="px-4 py-3 text-right">Elapsed</th>
                  <th className="px-4 py-3 text-right">Quality</th>
                  <th className="px-4 py-3">Safety Verdict</th>
                  <th className="px-4 py-3 text-right">Remaining Life</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-medium text-slate-900">{log.input.foodName}</div>
                      <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                        {new Date(log.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {log.input.temperatureC}°C · {log.input.humidityPct}% RH
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {log.input.durationHours}h
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {log.result.qualityScore}/100
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      {renderStatus(log.result.safetyStatus, log.result.safetyLabel)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatDuration(log.result.estimatedRemainingHours)}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onReloadLog(log)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reload</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLog(log.id)}
                          aria-label={`Delete log for ${log.input.foodName}`}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
