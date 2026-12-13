import { useId } from "react";

// Small dependency-free SVG charts for the admin overview. They render on
// the server (no client JS), scale to the width of their panel through the
// viewBox, take every colour from the --admin-c* / --admin-* tokens in
// admin.css so light and dark both work, and give each data point a
// <title> so hovering shows the exact value.

export interface SeriesPoint {
  label: string;
  value: number;
}

export interface Slice {
  label: string;
  value: number;
  color: string;
}

/** Round a max value up to a "nice" axis top (e.g. 37 -> 40, 130 -> 150). */
export function niceMax(max: number): number {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  const n = max / pow;
  const step = n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 3 ? 3 : n <= 5 ? 5 : 10;
  return Math.ceil((step * pow) / 4) * 4;
}

export function compact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

const W = 640;
const H = 220;
const PAD = { top: 12, right: 12, bottom: 26, left: 36 };

export function AreaChart({
  data,
  ariaLabel,
  color = "var(--admin-c1)",
  unit = "",
}: {
  data: SeriesPoint[];
  ariaLabel: string;
  color?: string;
  unit?: string;
}) {
  const gradId = useId();
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (data.length === 0 || total === 0) {
    return <div className="admin-chart-empty">Nothing to chart in this period yet.</div>;
  }

  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1).toFixed(1)},${PAD.top + innerH} L${x(0).toFixed(1)},${PAD.top + innerH} Z`;

  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const labelIdx = Array.from(new Set([0, Math.round((data.length - 1) / 3), Math.round(((data.length - 1) * 2) / 3), data.length - 1]));

  return (
    <svg className="admin-chart admin-chart-wide" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <line className="admin-chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
          <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end">
            {compact(Math.round(t))}
          </text>
        </g>
      ))}
      <path d={area} fill={`url(#${gradId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" />
      {labelIdx.map((i) => (
        <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}>
          {data[i].label}
        </text>
      ))}
      {data.map((d, i) => (
        <circle key={i} cx={x(i)} cy={y(d.value)} r={data.length > 40 ? 5 : 8} fill="transparent">
          <title>{`${d.label}: ${d.value.toLocaleString()}${unit}`}</title>
        </circle>
      ))}
    </svg>
  );
}

export function BarChart({
  data,
  ariaLabel,
  color = "var(--admin-c1)",
}: {
  data: SeriesPoint[];
  ariaLabel: string;
  color?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (data.length === 0 || total === 0) {
    return <div className="admin-chart-empty">Nothing to chart in this period yet.</div>;
  }

  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / data.length;
  const barW = Math.min(56, slot * 0.62);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);

  return (
    <svg className="admin-chart admin-chart-wide" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
      {ticks.map((t) => (
        <g key={t}>
          <line className="admin-chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
          <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end">
            {compact(Math.round(t))}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = PAD.left + slot * i + slot / 2;
        const top = y(d.value);
        return (
          <g key={d.label}>
            <rect
              x={cx - barW / 2}
              y={top}
              width={barW}
              height={Math.max(0, PAD.top + innerH - top)}
              rx={5}
              fill={color}
            >
              <title>{`${d.label}: ${d.value.toLocaleString()}`}</title>
            </rect>
            {d.value > 0 && (
              <text x={cx} y={top - 5} textAnchor="middle">
                {compact(d.value)}
              </text>
            )}
            <text x={cx} y={H - 6} textAnchor="middle">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function DonutChart({
  slices,
  ariaLabel,
  centerLabel,
}: {
  slices: Slice[];
  ariaLabel: string;
  centerLabel: string;
}) {
  const live = slices.filter((s) => s.value > 0);
  const total = live.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) {
    return <div className="admin-chart-empty">Nothing to chart in this period yet.</div>;
  }

  const R = 70;
  const C = 2 * Math.PI * R;
  // Where each slice starts along the ring (running total of the slices before it).
  const starts = live.map((_, i) => live.slice(0, i).reduce((sum, s) => sum + (s.value / total) * C, 0));

  return (
    <div className="admin-donut-wrap">
      <svg className="admin-chart" viewBox="0 0 190 190" role="img" aria-label={ariaLabel}>
        <g transform="rotate(-90 95 95)">
          <circle cx="95" cy="95" r={R} fill="none" stroke="var(--admin-border-soft)" strokeWidth="22" />
          {live.map((s, i) => {
            const len = (s.value / total) * C;
            return (
              <circle
                key={s.label}
                cx="95"
                cy="95"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth="22"
                strokeDasharray={`${Math.max(0, len - 1.5)} ${C - Math.max(0, len - 1.5)}`}
                strokeDashoffset={-starts[i]}
              >
                <title>{`${s.label}: ${s.value.toLocaleString()} (${Math.round((s.value / total) * 100)}%)`}</title>
              </circle>
            );
          })}
        </g>
        <text className="admin-donut-center" x="95" y="97" textAnchor="middle">
          {total.toLocaleString()}
        </text>
        <text className="admin-donut-center-sub" x="95" y="115" textAnchor="middle">
          {centerLabel}
        </text>
      </svg>
      <div className="admin-legend">
        {live.map((s) => (
          <span key={s.label} className="admin-legend-item">
            <span className="admin-swatch" style={{ background: s.color }} />
            {s.label} · {Math.round((s.value / total) * 100)}%
          </span>
        ))}
      </div>
    </div>
  );
}
