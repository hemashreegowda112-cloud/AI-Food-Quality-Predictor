import React, { useMemo, useState } from 'react';
import type { DecayCurvePoint } from '../types/prediction.ts';

interface DecayCurveChartProps {
  points: DecayCurvePoint[];
  elapsedHours: number;
  horizonHours: number;
  estimatedTotalHours: number;
  optimalTotalHours: number;
  currentTempC: number;
  optimalTempC: number;
}

export const DecayCurveChart: React.FC<DecayCurveChartProps> = ({
  points,
  elapsedHours,
  horizonHours,
  estimatedTotalHours,
  optimalTotalHours,
  currentTempC,
  optimalTempC,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 760;
  const height = 280;
  const pad = { top: 24, right: 24, bottom: 38, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const useDays = horizonHours >= 72;

  const xScale = (hour: number) => {
    const ratio = horizonHours > 0 ? Math.min(1, Math.max(0, hour / horizonHours)) : 0;
    return pad.left + ratio * plotW;
  };

  const yScale = (quality: number) => {
    const clamped = Math.min(100, Math.max(0, quality));
    return pad.top + ((100 - clamped) / 100) * plotH;
  };

  const { currentPath, optimalPath, currentArea } = useMemo(() => {
    if (points.length === 0) {
      return { currentPath: '', optimalPath: '', currentArea: '' };
    }
    const currCoords = points.map((p) => `${xScale(p.hour).toFixed(1)},${yScale(p.currentQuality).toFixed(1)}`);
    const optCoords = points.map((p) => `${xScale(p.hour).toFixed(1)},${yScale(p.optimalQuality).toFixed(1)}`);
    const cPath = `M ${currCoords.join(' L ')}`;
    const oPath = `M ${optCoords.join(' L ')}`;
    const lastX = xScale(points[points.length - 1].hour).toFixed(1);
    const firstX = xScale(points[0].hour).toFixed(1);
    const baseY = yScale(0).toFixed(1);
    const area = `${cPath} L ${lastX},${baseY} L ${firstX},${baseY} Z`;
    return { currentPath: cPath, optimalPath: oPath, currentArea: area };
  }, [points, horizonHours]);

  const xTicks = useMemo(() => {
    const count = 5;
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      ticks.push((horizonHours * i) / count);
    }
    return ticks;
  }, [horizonHours]);

  const yTicks = [0, 20, 40, 60, 80, 100];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(pad.left, Math.min(width - pad.right, relX));
    const targetHour = ((clampedX - pad.left) / plotW) * horizonHours;

    let closestIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < points.length; i++) {
      const diff = Math.abs(points[i].hour - targetHour);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    }
    setHoverIndex(closestIdx);
  };

  const activePoint = hoverIndex !== null ? points[hoverIndex] : null;
  const elapsedX = xScale(Math.min(elapsedHours, horizonHours));
  const thresholdY = yScale(40);

  const formatTimeTick = (h: number) => {
    if (useDays) {
      const d = h / 24;
      return d % 1 === 0 ? `${d.toFixed(0)}d` : `${d.toFixed(1)}d`;
    }
    return `${Math.round(h)}h`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Projected Quality Decay Curve
          </h3>
          <p className="text-xs text-slate-500">
            Hover across timeline to inspect projected freshness index against optimal storage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-5 bg-sky-600" />
            <span>Current ({currentTempC}°C)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-emerald-600" />
            <span>Optimal ({optimalTempC}°C)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-5 border-t border-dashed border-rose-500" />
            <span>Spoilage Threshold (40%)</span>
          </div>
        </div>
      </div>

      <div className="relative rounded-lg border border-slate-200 bg-white p-3">
        {activePoint && (
          <div className="mb-2 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-2 text-xs font-mono tabular-nums">
            <span className="text-slate-600">
              Time: <strong className="text-slate-900">{activePoint.hour.toFixed(1)} hrs</strong> ({(activePoint.hour / 24).toFixed(1)} days)
            </span>
            <div className="flex items-center gap-5">
              <span className="text-sky-700">
                Current Quality: <strong>{activePoint.currentQuality.toFixed(1)}%</strong>
              </span>
              <span className="text-emerald-700">
                Optimal Quality: <strong>{activePoint.optimalQuality.toFixed(1)}%</strong>
              </span>
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIndex(null)}
          role="img"
          aria-label="Quality decay curve comparing current storage conditions against optimal storage"
        >
          <defs>
            <linearGradient id="currentDecayGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {yTicks.map((tick) => {
            const y = yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke={tick === 40 ? '#fecdd3' : '#e2e8f0'}
                  strokeWidth={tick === 40 ? 1.25 : 1}
                  strokeDasharray={tick === 40 ? '4 4' : undefined}
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Vertical Grid Lines & X-axis labels */}
          {xTicks.map((tick, idx) => {
            const x = xScale(tick);
            return (
              <g key={idx}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={height - pad.bottom}
                  stroke="#f1f5f9"
                  strokeWidth={1}
                />
                <text
                  x={x}
                  y={height - pad.bottom + 16}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {formatTimeTick(tick)}
                </text>
              </g>
            );
          })}

          {/* Spoilage Threshold Label */}
          <text
            x={width - pad.right - 4}
            y={thresholdY - 5}
            textAnchor="end"
            className="fill-rose-600 text-[10px] font-mono"
          >
            40% Spoilage Limit
          </text>

          {/* Current Area & Curves */}
          {currentArea && <path d={currentArea} fill="url(#currentDecayGrad)" />}
          {optimalPath && (
            <path
              d={optimalPath}
              fill="none"
              stroke="#059669"
              strokeWidth={1.75}
              strokeDasharray="5 4"
            />
          )}
          {currentPath && (
            <path
              d={currentPath}
              fill="none"
              stroke="#0284c7"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Elapsed Storage Marker */}
          <g>
            <line
              x1={elapsedX}
              y1={pad.top}
              x2={elapsedX}
              y2={height - pad.bottom}
              stroke="#0f172a"
              strokeWidth={1.25}
              strokeDasharray="3 3"
            />
            <rect
              x={Math.min(elapsedX - 38, width - pad.right - 84)}
              y={pad.top - 16}
              width={78}
              height={16}
              rx={3}
              fill="#0f172a"
            />
            <text
              x={Math.min(elapsedX - 38, width - pad.right - 84) + 39}
              y={pad.top - 5}
              textAnchor="middle"
              className="fill-white text-[9px] font-mono tabular-nums"
            >
              Now ({elapsedHours.toFixed(0)}h)
            </text>
          </g>

          {/* Threshold Intersection Annotations */}
          {estimatedTotalHours <= horizonHours && (
            <circle
              cx={xScale(estimatedTotalHours)}
              cy={thresholdY}
              r={4}
              fill="#dc2626"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          )}
          {optimalTotalHours <= horizonHours && (
            <circle
              cx={xScale(optimalTotalHours)}
              cy={thresholdY}
              r={3.5}
              fill="#059669"
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          )}

          {/* Interactive Crosshair Probe */}
          {activePoint && (
            <g>
              <line
                x1={xScale(activePoint.hour)}
                y1={pad.top}
                x2={xScale(activePoint.hour)}
                y2={height - pad.bottom}
                stroke="#64748b"
                strokeWidth={1}
              />
              <circle
                cx={xScale(activePoint.hour)}
                cy={yScale(activePoint.currentQuality)}
                r={4.5}
                fill="#0284c7"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
              <circle
                cx={xScale(activePoint.hour)}
                cy={yScale(activePoint.optimalQuality)}
                r={4}
                fill="#059669"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            </g>
          )}

          {/* Axis Caption */}
          <text
            x={pad.left + plotW / 2}
            y={height - 4}
            textAnchor="middle"
            className="fill-slate-400 text-[10px]"
          >
            Storage Duration ({useDays ? 'Days' : 'Hours'})
          </text>
        </svg>
      </div>
    </div>
  );
};
