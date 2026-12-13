import Link from "next/link";
import type { ComponentType } from "react";
import type { OverviewData } from "@/lib/admin/queries";
import { formatDelta, RANGE_OPTIONS, type Kpi, type RangeDays } from "@/lib/admin/overview";
import { AreaChart, BarChart, DonutChart } from "./charts";
import { formatDuration, formatNumber, formatShortDate } from "./format";
import {
  ActivityIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  AwardIcon,
  FileTextIcon,
  GamepadIcon,
  RefreshIcon,
  ShieldIcon,
  SparkIcon,
  TrendingUpIcon,
  UsersIcon,
  type IconProps,
} from "./icons";

// Presentational only: every number comes in through `data`, so this renders
// the same from the live page and from a test with made-up data.

const DONUT_COLORS = [
  "var(--admin-c1)",
  "var(--admin-c2)",
  "var(--admin-c3)",
  "var(--admin-c4)",
  "var(--admin-c5)",
  "var(--admin-c6)",
  "var(--admin-border)",
];

export function Delta({ kpi }: { kpi: Kpi }) {
  const d = formatDelta(kpi.value, kpi.prev);
  return (
    <span className={`admin-delta is-${d.tone}`}>
      {d.tone === "up" && <ArrowUpIcon aria-hidden width={11} height={11} strokeWidth={2.6} />}
      {d.tone === "down" && <ArrowDownIcon aria-hidden width={11} height={11} strokeWidth={2.6} />}
      {d.text}
    </span>
  );
}

export function KpiCard({
  icon: Icon,
  label,
  kpi,
  value,
  range,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  kpi: Kpi;
  value: string;
  range: RangeDays;
}) {
  return (
    <div className="admin-kpi">
      <div className="admin-kpi-top">
        <span className="admin-kpi-label">{label}</span>
        <span className="admin-stat-icon" aria-hidden>
          <Icon />
        </span>
      </div>
      <div className="admin-kpi-value">{value}</div>
      <div className="admin-kpi-foot">
        <Delta kpi={kpi} />
        <span>vs previous {range} days</span>
      </div>
    </div>
  );
}

function Total({ icon: Icon, label, value }: { icon: ComponentType<IconProps>; label: string; value: number }) {
  return (
    <div className="admin-total">
      <span className="admin-stat-icon" aria-hidden>
        <Icon width={16} height={16} />
      </span>
      <div>
        <div className="admin-total-value">{formatNumber(value)}</div>
        <div className="admin-total-label">{label}</div>
      </div>
    </div>
  );
}

export function OverviewView({ data }: { data: OverviewData }) {
  const range = data.rangeDays;
  const tests = data.daily.map((d) => ({ label: d.label, value: d.tests }));
  const signups = data.daily.map((d) => ({ label: d.label, value: d.signups }));

  return (
    <div>
      <div className="admin-page-header admin-page-header-row">
        <div>
          <h1 className="admin-page-title">Overview</h1>
          <p className="admin-page-sub">What people are doing on TypeGenius, compared with the period before.</p>
        </div>
        <div className="admin-actions">
          <nav className="admin-tabs" aria-label="Time range">
            {RANGE_OPTIONS.map((n) => (
              <Link
                key={n}
                href={`/admin?range=${n}`}
                className="admin-tab"
                aria-current={n === range ? "page" : undefined}
              >
                {n} days
              </Link>
            ))}
          </nav>
          <Link href={`/admin?range=${range}`} className="admin-btn" aria-label="Refresh data">
            <RefreshIcon aria-hidden width={15} height={15} />
            Refresh
          </Link>
        </div>
      </div>

      {data.truncated && (
        <div className="admin-notice">
          This period has more rows than the dashboard reads at once (10,000), so the figures are approximate.
        </div>
      )}

      <div className="admin-kpi-grid">
        <KpiCard icon={UsersIcon} label="New accounts" kpi={data.newUsers} value={formatNumber(data.newUsers.value)} range={range} />
        <KpiCard icon={ActivityIcon} label="Tests saved" kpi={data.tests} value={formatNumber(data.tests.value)} range={range} />
        <KpiCard
          icon={TrendingUpIcon}
          label="Average net WPM"
          kpi={data.avgNetWpm}
          value={data.tests.value === 0 ? "—" : data.avgNetWpm.value.toFixed(1)}
          range={range}
        />
        <KpiCard icon={AwardIcon} label="Certificates issued" kpi={data.certificates} value={formatNumber(data.certificates.value)} range={range} />
      </div>

      <div className="admin-totals" aria-label="All-time totals">
        <Total icon={UsersIcon} label="Accounts" value={data.totals.users} />
        <Total icon={ActivityIcon} label="Saved results" value={data.totals.results} />
        <Total icon={AwardIcon} label="Certificates" value={data.totals.certificates} />
        <Total icon={FileTextIcon} label="Custom tests" value={data.totals.customTests} />
        <Total icon={GamepadIcon} label="Game sessions" value={data.totals.gameSessions} />
        <Total icon={ShieldIcon} label="Admin accounts" value={data.totals.admins} />
      </div>

      <section className="admin-panel" aria-labelledby="ov-shifting">
        <div className="admin-panel-header">
          <div>
            <span className="admin-panel-title" id="ov-shifting">
              What&apos;s shifting
            </span>
            <div className="admin-panel-sub">Compared with the previous {range} days.</div>
          </div>
          <span className="admin-stat-icon" aria-hidden>
            <SparkIcon />
          </span>
        </div>
        <ul className="admin-insights-list">
          {data.insights.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <div className="admin-grid-2 admin-spaced">
        <section className="admin-panel" aria-labelledby="ov-tests">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="ov-tests">
                Tests per day
              </span>
              <div className="admin-panel-sub">Saved results from signed-in accounts.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <AreaChart data={tests} ariaLabel={`Tests saved per day over the last ${range} days`} unit=" tests" />
          </div>
        </section>

        <section className="admin-panel" aria-labelledby="ov-signups">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="ov-signups">
                New accounts per day
              </span>
              <div className="admin-panel-sub">Sign-ups over the same days.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <AreaChart
              data={signups}
              color="var(--admin-c2)"
              ariaLabel={`New accounts per day over the last ${range} days`}
              unit=" accounts"
            />
          </div>
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="admin-panel" aria-labelledby="ov-lengths">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="ov-lengths">
                Test length
              </span>
              <div className="admin-panel-sub">Which durations people choose.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <DonutChart
              centerLabel="tests"
              ariaLabel="Share of tests by length"
              slices={data.lengths.map((l, i) => ({ label: l.label, value: l.value, color: DONUT_COLORS[i % DONUT_COLORS.length] }))}
            />
          </div>
        </section>

        <section className="admin-panel" aria-labelledby="ov-wpm">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="ov-wpm">
                Net WPM spread
              </span>
              <div className="admin-panel-sub">How many tests landed in each speed band.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <BarChart data={data.wpmBuckets} color="var(--admin-c4)" ariaLabel="Tests by net WPM band" />
          </div>
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="admin-panel" aria-labelledby="ov-recent-results">
          <div className="admin-panel-header">
            <span className="admin-panel-title" id="ov-recent-results">
              Latest results
            </span>
            <Link href="/admin/results" className="sub" style={{ fontSize: 12.5, fontWeight: 700 }}>
              View all →
            </Link>
          </div>
          {data.recentResults.length === 0 ? (
            <div className="admin-empty">No signed-in results yet.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Player</th>
                    <th className="num">Net WPM</th>
                    <th className="num">Accuracy</th>
                    <th>Length</th>
                    <th>Check</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentResults.map((r) => (
                    <tr key={r.id}>
                      <td>{r.displayName || "—"}</td>
                      <td className="num">
                        <strong>{r.netWpm}</strong>
                      </td>
                      <td className="num">{r.accuracy}%</td>
                      <td>{formatDuration(r.durationSeconds)}</td>
                      <td>
                        {r.verified === null ? (
                          <span className="admin-pill">n/a</span>
                        ) : r.verified ? (
                          <span className="admin-pill is-ok">Ranked</span>
                        ) : (
                          <span className="admin-pill is-warn">Unranked</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-panel" aria-labelledby="ov-recent-users">
          <div className="admin-panel-header">
            <span className="admin-panel-title" id="ov-recent-users">
              Recently joined
            </span>
            <Link href="/admin/users" className="sub" style={{ fontSize: 12.5, fontWeight: 700 }}>
              View all →
            </Link>
          </div>
          {data.recentUsers.length === 0 ? (
            <div className="admin-empty">No one has signed up yet.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentUsers.map((u) => (
                    <tr key={u.id}>
                      <td>{u.displayName || "—"}</td>
                      <td>{u.email || "—"}</td>
                      <td>{formatShortDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
