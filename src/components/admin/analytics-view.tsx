import Link from "next/link";
import type { ComponentType } from "react";
import { GAMES_CATALOG } from "@/lib/games/catalog";
import { RANGE_OPTIONS, type AnalyticsData } from "@/lib/admin/analytics";
import { formatDelta } from "@/lib/admin/overview";
import type { ArticleTitles } from "@/lib/admin/analytics-queries";
import { BarList, GroupedBarChart, ViewsVisitorsChart } from "./analytics-charts";
import { DonutChart } from "./charts";
import { OwnVisitsToggle } from "./own-visits-toggle";
import { PrintButton } from "./print-button";
import { WorldMap } from "./world-map";
import { KpiCard } from "./overview-view";
import { formatNumber } from "./format";
import {
  ActivityIcon,
  EyeIcon,
  FlagIcon,
  GlobeIcon,
  MonitorIcon,
  RefreshIcon,
  SparkIcon,
  TrendingUpIcon,
  UsersIcon,
  type IconProps,
} from "./icons";

// Presentational only: every number comes in through `data`, so this renders
// the same from the live page and from a test with made-up data.

const PALETTE = [
  "var(--admin-c1)",
  "var(--admin-c2)",
  "var(--admin-c3)",
  "var(--admin-c4)",
  "var(--admin-c5)",
  "var(--admin-c6)",
  "var(--admin-border)",
];

const DEVICE_COLORS: Record<string, string> = {
  Desktop: "var(--admin-c1)",
  Mobile: "var(--admin-c2)",
  Tablet: "var(--admin-c3)",
};

function Stat({ icon: Icon, label, value, sub }: { icon: ComponentType<IconProps>; label: string; value: string; sub?: string }) {
  return (
    <div className="admin-total">
      <span className="admin-stat-icon" aria-hidden>
        <Icon width={16} height={16} />
      </span>
      <div className="an-stat-text">
        <div className="admin-total-value">{value}</div>
        <div className="admin-total-label">
          {label}
          {sub ? ` · ${sub}` : ""}
        </div>
      </div>
    </div>
  );
}

function Shift({ cur, prev }: { cur: number; prev: number }) {
  const d = formatDelta(cur, prev);
  return <span className={`admin-delta is-${d.tone}`}>{d.text}</span>;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function AnalyticsView({ data, articleTitles }: { data: AnalyticsData; articleTitles: ArticleTitles }) {
  const range = data.rangeDays;
  const gameTitle = new Map(GAMES_CATALOG.map((g) => [g.key, g.title]));
  const mapCountries = data.countries.map((c) => ({ code: c.code, name: c.name, visitors: c.visitors, share: c.share }));

  return (
    <div className="an-page">
      <div className="admin-page-header admin-page-header-row">
        <div>
          <h1 className="admin-page-title">Analytics</h1>
          <p className="admin-page-sub">Who visits TypeGenius, from where and on what device, compared with the period before.</p>
        </div>
        <div className="admin-actions an-no-print">
          <nav className="admin-tabs" aria-label="Time range">
            {RANGE_OPTIONS.map((n) => (
              <Link key={n} href={`/admin/analytics?range=${n}`} className="admin-tab" aria-current={n === range ? "page" : undefined}>
                {n} days
              </Link>
            ))}
          </nav>
          <Link href={`/admin/analytics?range=${range}`} className="admin-btn" aria-label="Refresh data">
            <RefreshIcon aria-hidden width={15} height={15} />
            Refresh
          </Link>
          <PrintButton />
        </div>
      </div>

      {!data.hasData && (
        <div className="admin-notice">
          No visits have been recorded yet. Counting starts as soon as this version is live. To see the first numbers, open the site
          in another browser (or untick &ldquo;Don&apos;t count my own visits&rdquo; at the bottom of this page).
        </div>
      )}

      <div className="admin-kpi-grid">
        <KpiCard icon={UsersIcon} label="Visitors" kpi={data.visitors} value={formatNumber(data.visitors.value)} range={range} />
        <KpiCard icon={EyeIcon} label="Page views" kpi={data.views} value={formatNumber(data.views.value)} range={range} />
        <KpiCard icon={ActivityIcon} label="Tests completed" kpi={data.tests} value={formatNumber(data.tests.value)} range={range} />
        <KpiCard icon={TrendingUpIcon} label="Sign-ups" kpi={data.signups} value={formatNumber(data.signups.value)} range={range} />
      </div>

      <div className="admin-totals" aria-label="Audience at a glance">
        <Stat icon={GlobeIcon} label="Countries reached" value={formatNumber(data.countriesReached.value)} />
        <Stat
          icon={FlagIcon}
          label="Top country"
          value={data.topCountry ? data.topCountry.name : "—"}
          sub={data.topCountry ? pct(data.topCountry.share) : undefined}
        />
        <Stat icon={MonitorIcon} label="Mobile visitors" value={data.mobileShare === null ? "—" : pct(data.mobileShare)} />
        <Stat icon={TrendingUpIcon} label="Top source" value={data.topSource ? data.topSource.name : "—"} sub={data.topSource ? pct(data.topSource.share) : undefined} />
      </div>

      <section className="admin-panel" aria-labelledby="an-shifting">
        <div className="admin-panel-header">
          <div>
            <span className="admin-panel-title" id="an-shifting">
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

      <section className="admin-panel admin-spaced" aria-labelledby="an-geo">
        <div className="admin-panel-header">
          <div>
            <span className="admin-panel-title" id="an-geo">
              Audience by country
            </span>
            <div className="admin-panel-sub">
              Visitors in the last {range} days. {data.unknownCountryVisitors > 0 ? `${data.unknownCountryVisitors.toLocaleString()} visitors have no country and are not shown.` : "Darker means more visitors."}
            </div>
          </div>
          <span className="admin-stat-icon" aria-hidden>
            <GlobeIcon />
          </span>
        </div>
        <div className="an-geo">
          <WorldMap countries={mapCountries} />
          <div className="an-geo-table">
            {data.countries.length === 0 ? (
              <div className="admin-empty">No countries yet.</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Country</th>
                    <th className="num">Visitors</th>
                    <th className="num">Share</th>
                    <th className="num">Tests</th>
                    <th className="num">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {data.countries.map((c, i) => (
                    <tr key={c.code}>
                      <td>
                        <span className="an-rank">{i + 1}</span>
                        <span className="an-cc">{c.code}</span>
                        {c.name}
                      </td>
                      <td className="num">
                        <strong>{c.visitors.toLocaleString()}</strong>
                      </td>
                      <td className="num">{pct(c.share)}</td>
                      <td className="num">{c.tests.toLocaleString()}</td>
                      <td className="num">
                        <Shift cur={c.visitors} prev={c.prev} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      <div className="admin-grid-2 admin-spaced">
        <section className="admin-panel" aria-labelledby="an-devices">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-devices">
                Devices
              </span>
              <div className="admin-panel-sub">Which devices visitors use.</div>
            </div>
            <span className="admin-stat-icon" aria-hidden>
              <MonitorIcon />
            </span>
          </div>
          <div className="admin-chart-body">
            <DonutChart
              centerLabel="visitors"
              ariaLabel="Share of visitors by device"
              slices={data.devices.map((d, i) => ({ label: d.name, value: d.value, color: DEVICE_COLORS[d.name] ?? PALETTE[i % PALETTE.length] }))}
            />
          </div>
        </section>

        <section className="admin-panel" aria-labelledby="an-browsers">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-browsers">
                Browsers and systems
              </span>
              <div className="admin-panel-sub">Visitors by browser and by operating system.</div>
            </div>
          </div>
          <div className="admin-chart-body an-two-lists">
            <div>
              <div className="an-list-title">Browsers</div>
              <BarList items={data.browsers.slice(0, 5)} color="var(--admin-c5)" />
            </div>
            <div>
              <div className="an-list-title">Systems</div>
              <BarList items={data.systems.slice(0, 5)} color="var(--admin-c4)" />
            </div>
          </div>
        </section>
      </div>

      <div className="admin-grid-2 an-full">
        <section className="admin-panel" aria-labelledby="an-daily">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-daily">
                Visitors and page views per day
              </span>
              <div className="admin-panel-sub">Days are counted in UTC.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <ViewsVisitorsChart data={data.daily} ariaLabel={`Visitors and page views per day over the last ${range} days`} />
          </div>
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="admin-panel" aria-labelledby="an-sources">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-sources">
                Traffic sources
              </span>
              <div className="admin-panel-sub">How visits start, and the sites that send them.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <DonutChart
              centerLabel="visits"
              ariaLabel="Share of visits by source"
              slices={data.channels.map((c, i) => ({ label: c.name, value: c.value, color: PALETTE[i % PALETTE.length] }))}
            />
            {data.referrers.length > 0 && (
              <div className="an-referrers">
                <div className="an-list-title">Top referring sites</div>
                <BarList items={data.referrers.slice(0, 5)} color="var(--admin-c1)" unit="visits" />
              </div>
            )}
          </div>
        </section>
        <section className="admin-panel" aria-labelledby="an-pages">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-pages">
                Top pages
              </span>
              <div className="admin-panel-sub">Most viewed pages.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <BarList items={data.topPages.map((p) => ({ name: p.path, value: p.views }))} unit="views" empty="No page views yet." />
          </div>
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="admin-panel" aria-labelledby="an-trending">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-trending">
                Trending pages
              </span>
              <div className="admin-panel-sub">Views against the previous {range} days.</div>
            </div>
          </div>
          {data.trendingPages.length === 0 ? (
            <div className="admin-empty">No page views yet.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Page</th>
                    <th className="num">Views</th>
                    <th className="num">Before</th>
                    <th className="num">Shift</th>
                  </tr>
                </thead>
                <tbody>
                  {data.trendingPages.map((p) => (
                    <tr key={p.path}>
                      <td className="an-path">{p.path}</td>
                      <td className="num">
                        <strong>{p.views.toLocaleString()}</strong>
                      </td>
                      <td className="num">{p.prev.toLocaleString()}</td>
                      <td className="num">
                        <Shift cur={p.views} prev={p.prev} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="admin-panel" aria-labelledby="an-landing">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-landing">
                Top landing pages
              </span>
              <div className="admin-panel-sub">Where visits begin, the pages Google and others send people to.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <BarList items={data.landing.slice(0, 8)} color="var(--admin-c2)" unit="visits" empty="No visits yet." />
          </div>
        </section>
      </div>

      <div className="admin-grid-2">
        <section className="admin-panel" aria-labelledby="an-articles">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-articles">
                Most read articles
              </span>
              <div className="admin-panel-sub">Blog page views.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <BarList
              items={data.articles.map((a) => ({ name: articleTitles[a.slug] ?? a.slug, value: a.views }))}
              color="var(--admin-c3)"
              unit="reads"
              empty="No article reads yet."
            />
          </div>
        </section>

        <section className="admin-panel" aria-labelledby="an-games">
          <div className="admin-panel-header">
            <div>
              <span className="admin-panel-title" id="an-games">
                Most played games
              </span>
              <div className="admin-panel-sub">Game page views.</div>
            </div>
          </div>
          <div className="admin-chart-body">
            <BarList
              items={data.games.map((g) => ({ name: gameTitle.get(g.key) ?? g.key, value: g.views }))}
              color="var(--admin-c4)"
              unit="views"
              empty="No game views yet."
            />
          </div>
        </section>
      </div>

      <section className="admin-panel" aria-labelledby="an-monthly">
        <div className="admin-panel-header">
          <div>
            <span className="admin-panel-title" id="an-monthly">
              Month by month
            </span>
            <div className="admin-panel-sub">Last 6 months, to see which way things are moving.</div>
          </div>
        </div>
        <div className="admin-chart-body">
          <GroupedBarChart
            ariaLabel="Page views, visitors, tests and sign-ups for each of the last 6 months"
            series={[
              { name: "Page views", color: "var(--admin-c1)" },
              { name: "Visitors", color: "var(--admin-c2)" },
              { name: "Tests completed", color: "var(--admin-c3)" },
              { name: "Sign-ups", color: "var(--admin-c4)" },
            ]}
            groups={data.monthly.map((m) => ({ label: m.label, values: [m.views, m.visitors, m.tests, m.signups] }))}
          />
        </div>
      </section>

      <section className="admin-panel admin-spaced an-no-print" aria-labelledby="an-notes">
        <div className="admin-panel-header">
          <span className="admin-panel-title" id="an-notes">
            How these numbers are counted
          </span>
        </div>
        <div className="admin-note-body">
          <ul className="an-notes">
            <li>
              TypeGenius counts its own visits: no cookies, no IP address stored. The country comes from your host (Vercel) and the
              device from the browser.
            </li>
            <li>
              <strong>Visitors</strong> are unique per day: a person who comes back on three different days counts three times,
              because nothing follows people from one day to the next. <strong>Page views</strong> count every page opened.
            </li>
            <li>Search-engine bots, monitors and browsers that send Do Not Track are left out. Days are in UTC.</li>
            <li>Events older than 400 days are removed automatically.</li>
          </ul>
          <OwnVisitsToggle />
        </div>
      </section>
    </div>
  );
}
