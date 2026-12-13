import { useId } from "react";
import { compact, niceMax } from "./charts";

// Chart pieces for the Analytics page. Same approach as charts.tsx: no
// dependencies, drawn on the server, colours from the --admin-c* tokens so
// light and dark both work, and a <title> on every mark for exact values.

const W = 1040;
const H = 300;
const PAD = { top: 14, right: 14, bottom: 30, left: 48 };

/** Page views as a filled area with visitors as a line on top (same scale). */
export function ViewsVisitorsChart({
  data,
  ariaLabel,
}: {
  data: { label: string; views: number; visitors: number }[];
  ariaLabel: string;
}) {
  const gradId = useId();
  const total = data.reduce((sum, d) => sum + d.views + d.visitors, 0);
  if (data.length === 0 || total === 0) {
    return <div className="admin-chart-empty">Nothing to chart in this period yet.</div>;
  }

  const max = niceMax(Math.max(...data.map((d) => Math.max(d.views, d.visitors))));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const path = (key: "views" | "visitors") =>
    data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(" ");
  const area = `${path("views")} L${x(data.length - 1).toFixed(1)},${PAD.top + innerH} L${x(0).toFixed(1)},${PAD.top + innerH} Z`;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const labelIdx = Array.from(
    new Set([0, Math.round((data.length - 1) / 3), Math.round(((data.length - 1) * 2) / 3), data.length - 1])
  );

  return (
    <div>
      <svg className="admin-chart an-chart-wide" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--admin-c1)" stopOpacity="0.26" />
            <stop offset="100%" stopColor="var(--admin-c1)" stopOpacity="0.02" />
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
        <path d={path("views")} fill="none" stroke="var(--admin-c1)" strokeWidth={2.25} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        <path d={path("visitors")} fill="none" stroke="var(--admin-c2)" strokeWidth={2.25} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
        {labelIdx.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}>
            {data[i].label}
          </text>
        ))}
        {data.map((d, i) => (
          <circle key={i} cx={x(i)} cy={y(Math.max(d.views, d.visitors))} r={data.length > 40 ? 5 : 8} fill="transparent">
            <title>{`${d.label}: ${d.visitors.toLocaleString()} visitors, ${d.views.toLocaleString()} page views`}</title>
          </circle>
        ))}
      </svg>
      <div className="admin-legend">
        <span className="admin-legend-item">
          <span className="admin-swatch" style={{ background: "var(--admin-c1)" }} />
          Page views
        </span>
        <span className="admin-legend-item">
          <span className="admin-swatch" style={{ background: "var(--admin-c2)" }} />
          Visitors
        </span>
      </div>
    </div>
  );
}

/** Several bars per label (e.g. each month: page views, visitors, tests, sign-ups). */
export function GroupedBarChart({
  groups,
  series,
  ariaLabel,
}: {
  groups: { label: string; values: number[] }[];
  series: { name: string; color: string }[];
  ariaLabel: string;
}) {
  const total = groups.reduce((sum, g) => sum + g.values.reduce((a, b) => a + b, 0), 0);
  if (groups.length === 0 || total === 0) {
    return <div className="admin-chart-empty">Nothing to chart yet.</div>;
  }

  const max = niceMax(Math.max(...groups.flatMap((g) => g.values)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / groups.length;
  const barW = Math.min(26, (slot * 0.78) / series.length);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);

  return (
    <div>
      <svg className="admin-chart an-chart-wide" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="admin-chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end">
              {compact(Math.round(t))}
            </text>
          </g>
        ))}
        {groups.map((g, gi) => {
          const cx = PAD.left + slot * gi + slot / 2;
          const left = cx - (barW * series.length) / 2;
          return (
            <g key={g.label}>
              {g.values.map((v, si) => (
                <rect
                  key={series[si].name}
                  x={left + si * barW}
                  y={y(v)}
                  width={Math.max(2, barW - 3)}
                  height={Math.max(0, PAD.top + innerH - y(v))}
                  rx={3}
                  fill={series[si].color}
                >
                  <title>{`${g.label} · ${series[si].name}: ${v.toLocaleString()}`}</title>
                </rect>
              ))}
              <text x={cx} y={H - 8} textAnchor="middle">
                {g.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="admin-legend">
        {series.map((s) => (
          <span key={s.name} className="admin-legend-item">
            <span className="admin-swatch" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/** A ranked list with a bar behind each row, like "Top words typed into site search". */
export function BarList({
  items,
  color = "var(--admin-c1)",
  unit,
  empty = "Nothing here yet.",
}: {
  items: { name: string; value: number; href?: string }[];
  color?: string;
  unit?: string;
  empty?: string;
}) {
  if (items.length === 0) return <div className="admin-chart-empty">{empty}</div>;
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((sum, i) => sum + i.value, 0);
  return (
    <ul className="an-bars">
      {items.map((item) => (
        <li key={item.name} className="an-bar-row">
          <div className="an-bar-head">
            <span className="an-bar-name" title={item.name}>
              {item.name}
            </span>
            <span className="an-bar-val">
              {item.value.toLocaleString()}
              {unit ? ` ${unit}` : ""}
              <span className="an-bar-share"> · {Math.round((item.value / Math.max(total, 1)) * 100)}%</span>
            </span>
          </div>
          <div className="an-bar-track" aria-hidden>
            <div className="an-bar-fill" style={{ width: `${Math.max(2, (item.value / max) * 100)}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
