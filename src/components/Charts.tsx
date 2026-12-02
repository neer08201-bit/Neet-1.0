import React from 'react';

export interface BarDatum {
  label: string;
  value: number;
  subLabel?: string;
}

export function SimpleBarChart({
  data,
  unit = 'h',
  height = 160,
  barColorClass = 'fill-[#1E3A5F] dark:fill-emerald-500',
  goalValue,
  emptyLabel = 'No activity logged in this window yet.',
}: {
  data: BarDatum[];
  unit?: string;
  height?: number;
  barColorClass?: string;
  goalValue?: number;
  emptyLabel?: string;
}) {
  const maxVal = Math.max(
    goalValue || 0,
    ...data.map((d) => d.value),
    1
  );
  const allZero = data.every((d) => d.value === 0);

  if (data.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <div
        className="w-full flex items-end gap-2 sm:gap-3 pt-4"
        style={{ height: `${height}px` }}
        role="img"
        aria-label="Bar chart showing study progress"
      >
        {data.map((d) => {
          const pct = Math.max(allZero ? 0 : d.value > 0 ? 6 : 0, Math.round((d.value / maxVal) * 100));
          return (
            <div key={d.label} className="flex-1 flex flex-col items-center justify-end h-full min-w-0 group">
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mb-1 truncate">
                {d.value > 0 ? `${d.value}${unit}` : '0'}
              </span>
              <div className="w-full max-w-[36px] flex-1 flex items-end bg-slate-100 dark:bg-slate-800/70 rounded-t-md overflow-hidden">
                <div
                  className={`w-full rounded-t-md transition-all duration-300 ${
                    d.value > 0
                      ? 'bg-[#1E3A5F] dark:bg-emerald-500 group-hover:bg-emerald-600 dark:group-hover:bg-emerald-400'
                      : 'bg-transparent'
                  }`}
                  style={{ height: `${pct}%` }}
                  title={`${d.label}: ${d.value}${unit}`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 sm:gap-3 border-t border-slate-200 dark:border-slate-800 pt-2">
        {data.map((d) => (
          <div key={d.label} className="flex-1 text-center min-w-0">
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block truncate">
              {d.label}
            </span>
          </div>
        ))}
      </div>
      {allZero && (
        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
          {emptyLabel}
        </p>
      )}
    </div>
  );
}

export interface LinePoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export function SimpleLineChart({
  data,
  maxY = 100,
  unit = '%',
  emptyLabel = 'Log tests to track score progression over time.',
}: {
  data: LinePoint[];
  maxY?: number;
  unit?: string;
  emptyLabel?: string;
}) {
  if (data.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        {emptyLabel}
      </div>
    );
  }

  const width = 560;
  const height = 180;
  const padX = 28;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const safeMax = Math.max(maxY, ...data.map((d) => d.value), 1);

  const coords = data.map((d, i) => {
    const x =
      data.length === 1
        ? padX + innerW / 2
        : padX + (i / (data.length - 1)) * innerW;
    const y = padY + innerH - (Math.max(0, d.value) / safeMax) * innerH;
    return { x, y, ...d };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPoints =
    coords.length > 1
      ? `${coords[0].x},${padY + innerH} ${polylinePoints} ${coords[coords.length - 1].x},${padY + innerH}`
      : '';

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height + 24}`}
        className="w-full h-48 min-w-[300px]"
        role="img"
        aria-label="Line chart showing performance trend"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padY + innerH * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padX - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
              >
                {Math.round(safeMax * ratio)}
              </text>
            </g>
          );
        })}

        {areaPoints && (
          <polygon
            points={areaPoints}
            className="fill-emerald-500/10 dark:fill-emerald-400/10"
          />
        )}

        {coords.length > 1 && (
          <polyline
            fill="none"
            className="stroke-[#1E3A5F] dark:stroke-emerald-400"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {coords.map((c, idx) => (
          <g key={`${c.label}_${idx}`}>
            <circle
              cx={c.x}
              cy={c.y}
              r="4.5"
              className="fill-white dark:fill-slate-900 stroke-[#1E3A5F] dark:stroke-emerald-400"
              strokeWidth="2.5"
            />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              className="fill-slate-700 dark:fill-slate-200 text-[10px] font-mono font-semibold"
            >
              {c.value}
              {unit}
            </text>
            <text
              x={c.x}
              y={height + 12}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[10px]"
            >
              {c.label.length > 10 ? `${c.label.slice(0, 9)}…` : c.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ProgressRing({
  percentage,
  size = 64,
  strokeWidth = 6,
  label,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="stroke-emerald-600 dark:stroke-emerald-400 transition-all duration-300"
        />
      </svg>
      <span className="absolute text-xs font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
}
