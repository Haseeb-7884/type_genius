import { countryName } from "@/lib/geo/country-name";
import { formatDelta, type Kpi, type RangeDays } from "./overview";

// Pure calculation for the admin Analytics page (no database access), the same
// split as overview.ts: analytics-queries.ts fetches the two reports and the
// monthly series, and buildAnalytics() turns them into what the page shows.

export { RANGE_OPTIONS, parseRange, type RangeDays } from "./overview";

// ─── What the database functions return (0013_analytics.sql) ────────────

export interface RawReport {
  views: number;
  visitors: number;
  tests: number;
  signups: number;
  unknown_country_visitors: number;
  daily: { day: string; views: number; visitors: number }[];
  countries: { code: string; visitors: number; views: number; tests: number }[];
  devices: { name: string; visitors: number; views: number }[];
  browsers: { name: string; visitors: number }[];
  systems: { name: string; visitors: number }[];
  channels: { name: string; visits: number }[];
  referrers: { name: string; visits: number }[];
  pages: { path: string; views: number; visitors: number }[];
  landing: { path: string; visits: number }[];
}

export interface RawMonth {
  month: string;
  views: number;
  visitors: number;
  tests: number;
  signups: number;
}

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const arr = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : [];

/** Makes a database answer safe to use even if a field is missing. */
export function normalizeReport(raw: unknown): RawReport {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    views: num(r.views),
    visitors: num(r.visitors),
    tests: num(r.tests),
    signups: num(r.signups),
    unknown_country_visitors: num(r.unknown_country_visitors),
    daily: arr(r.daily).map((x) => ({ day: str(x.day), views: num(x.views), visitors: num(x.visitors) })),
    countries: arr(r.countries).map((x) => ({
      code: str(x.code),
      visitors: num(x.visitors),
      views: num(x.views),
      tests: num(x.tests),
    })),
    devices: arr(r.devices).map((x) => ({ name: str(x.name), visitors: num(x.visitors), views: num(x.views) })),
    browsers: arr(r.browsers).map((x) => ({ name: str(x.name), visitors: num(x.visitors) })),
    systems: arr(r.systems).map((x) => ({ name: str(x.name), visitors: num(x.visitors) })),
    channels: arr(r.channels).map((x) => ({ name: str(x.name), visits: num(x.visits) })),
    referrers: arr(r.referrers).map((x) => ({ name: str(x.name), visits: num(x.visits) })),
    pages: arr(r.pages).map((x) => ({ path: str(x.path), views: num(x.views), visitors: num(x.visitors) })),
    landing: arr(r.landing).map((x) => ({ path: str(x.path), visits: num(x.visits) })),
  };
}

export function normalizeMonthly(raw: unknown): RawMonth[] {
  return arr(raw).map((x) => ({
    month: str(x.month),
    views: num(x.views),
    visitors: num(x.visitors),
    tests: num(x.tests),
    signups: num(x.signups),
  }));
}

// ─── What the page shows ────────────────────────────────────────────────

export interface CountryRow {
  code: string;
  name: string;
  visitors: number;
  share: number; // 0..1 of all visitors who have a country
  views: number;
  tests: number;
  prev: number; // visitors in the previous period
}

export interface NamedCount {
  name: string;
  value: number;
}

export interface PageRow {
  path: string;
  views: number;
  prev: number;
}

export interface AnalyticsData {
  rangeDays: RangeDays;
  hasData: boolean;
  visitors: Kpi;
  views: Kpi;
  tests: Kpi;
  signups: Kpi;
  countriesReached: Kpi;
  topCountry: { code: string; name: string; share: number } | null;
  mobileShare: number | null; // 0..1
  topSource: { name: string; share: number } | null;
  unknownCountryVisitors: number;
  daily: { label: string; views: number; visitors: number }[];
  countries: CountryRow[];
  devices: NamedCount[];
  browsers: NamedCount[];
  systems: NamedCount[];
  channels: NamedCount[];
  referrers: NamedCount[];
  topPages: { path: string; views: number }[];
  trendingPages: PageRow[];
  landing: NamedCount[];
  articles: { slug: string; views: number }[];
  games: { key: string; views: number }[];
  monthly: { label: string; views: number; visitors: number; tests: number; signups: number }[];
  insights: string[];
}

const DAY = 86_400_000;
const labelFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

const DEVICE_LABEL: Record<string, string> = { desktop: "Desktop", mobile: "Mobile", tablet: "Tablet" };
const pct = (n: number) => `${Math.round(n * 100)}%`;
const plural = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

export function buildAnalytics(input: {
  now: Date;
  rangeDays: RangeDays;
  cur: RawReport;
  prev: RawReport;
  monthly: RawMonth[];
}): AnalyticsData {
  const { now, rangeDays, cur, prev } = input;
  const start = startOfUtcDay(now) - (rangeDays - 1) * DAY;

  // Zero-filled daily series so the chart has no gaps.
  const byDay = new Map(cur.daily.map((d) => [d.day.slice(0, 10), d]));
  const daily = Array.from({ length: rangeDays }, (_, i) => {
    const t = start + i * DAY;
    const hit = byDay.get(new Date(t).toISOString().slice(0, 10));
    return { label: labelFmt.format(new Date(t)), views: hit?.views ?? 0, visitors: hit?.visitors ?? 0 };
  });

  // Countries.
  const countryVisitorsTotal = cur.countries.reduce((s, c) => s + c.visitors, 0);
  const prevByCountry = new Map(prev.countries.map((c) => [c.code, c.visitors]));
  const countries: CountryRow[] = cur.countries.map((c) => ({
    code: c.code,
    name: countryName(c.code),
    visitors: c.visitors,
    share: countryVisitorsTotal > 0 ? c.visitors / countryVisitorsTotal : 0,
    views: c.views,
    tests: c.tests,
    prev: prevByCountry.get(c.code) ?? 0,
  }));
  const topCountry = countries[0]
    ? { code: countries[0].code, name: countries[0].name, share: countries[0].share }
    : null;

  // Devices, browsers, systems, sources.
  const devices = cur.devices.map((d) => ({ name: DEVICE_LABEL[d.name] ?? d.name, value: d.visitors }));
  const deviceTotal = devices.reduce((s, d) => s + d.value, 0);
  const mobile = devices.find((d) => d.name === "Mobile");
  const mobileShare = deviceTotal > 0 ? (mobile?.value ?? 0) / deviceTotal : null;
  const channels = cur.channels.map((c) => ({ name: c.name, value: c.visits }));
  const channelTotal = channels.reduce((s, c) => s + c.value, 0);
  const topChannel = channels[0];
  const topSource = topChannel && channelTotal > 0 ? { name: topChannel.name, share: topChannel.value / channelTotal } : null;

  // Pages.
  const prevViews = new Map(prev.pages.map((p) => [p.path, p.views]));
  const trendingPages: PageRow[] = cur.pages.slice(0, 10).map((p) => ({ path: p.path, views: p.views, prev: prevViews.get(p.path) ?? 0 }));
  const articles = cur.pages
    .filter((p) => p.path.startsWith("/blog/") && p.path.split("/").length === 3)
    .slice(0, 5)
    .map((p) => ({ slug: p.path.slice("/blog/".length), views: p.views }));
  const games = cur.pages
    .filter((p) => p.path.startsWith("/games/") && p.path.split("/").length === 3)
    .slice(0, 5)
    .map((p) => ({ key: p.path.slice("/games/".length), views: p.views }));

  // Month by month: the last 6 calendar months, zero-filled.
  const monthByKey = new Map(input.monthly.map((m) => [m.month.slice(0, 7), m]));
  const monthly = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
    const hit = monthByKey.get(d.toISOString().slice(0, 7));
    return { label: monthFmt.format(d), views: hit?.views ?? 0, visitors: hit?.visitors ?? 0, tests: hit?.tests ?? 0, signups: hit?.signups ?? 0 };
  });

  const visitors: Kpi = { value: cur.visitors, prev: prev.visitors };
  const views: Kpi = { value: cur.views, prev: prev.views };
  const tests: Kpi = { value: cur.tests, prev: prev.tests };
  const signups: Kpi = { value: cur.signups, prev: prev.signups };
  const countriesReached: Kpi = { value: cur.countries.length, prev: prev.countries.length };

  const hasData =
    cur.views + prev.views + cur.tests + cur.signups > 0 || input.monthly.some((m) => m.views + m.tests + m.signups > 0);

  // "What's shifting": plain sentences, only the ones that are true.
  const insights: string[] = [];
  const word = `last ${rangeDays} days`;
  if (cur.views === 0) {
    insights.push(`No visits were recorded in the ${word}.`);
  } else {
    const vd = formatDelta(visitors.value, visitors.prev);
    insights.push(
      `${plural(cur.visitors, "visitor", "visitors")} and ${plural(cur.views, "page view", "page views")} in the ${word} (visitors ${vd.text} vs the period before).`
    );
  }
  if (topCountry && countries.length > 0) {
    const second = countries[1];
    insights.push(
      `Top country: ${topCountry.name} (${pct(topCountry.share)} of visitors)${second ? `, then ${second.name} (${pct(second.share)})` : ""}. Visitors came from ${plural(cur.countries.length, "country", "countries")}.`
    );
    const fresh = countries.filter((c) => c.prev === 0).slice(0, 3);
    if (prev.countries.length > 0 && fresh.length > 0) {
      const more = countries.filter((c) => c.prev === 0).length - fresh.length;
      insights.push(`New countries this period: ${fresh.map((c) => c.name).join(", ")}${more > 0 ? ` and ${more} more` : ""}.`);
    }
    const rising = countries
      .filter((c) => c.prev >= 5 && c.visitors - c.prev >= 3 && c.visitors >= c.prev * 1.5)
      .sort((a, b) => b.visitors / b.prev - a.visitors / a.prev)[0];
    if (rising) insights.push(`Rising country: ${rising.name} (${formatDelta(rising.visitors, rising.prev).text} visitors).`);
  }
  if (deviceTotal > 0) {
    const lead = devices[0];
    const rest = devices
      .slice(1)
      .map((d) => `${d.name.toLowerCase()} ${pct(d.value / deviceTotal)}`)
      .join(", ");
    insights.push(`Most visitors use ${lead.name.toLowerCase()} (${pct(lead.value / deviceTotal)})${rest ? `; ${rest}` : ""}.`);
  }
  if (topSource) insights.push(`Top source: ${topSource.name} (${pct(topSource.share)} of visits).`);
  if (trendingPages[0]) insights.push(`Most viewed page: ${trendingPages[0].path} (${plural(trendingPages[0].views, "view", "views")}).`);
  const risingPage = trendingPages
    .filter((p) => p.views >= 5 && (p.prev === 0 || p.views >= p.prev * 1.5))
    .sort((a, b) => b.views - a.views)
    .find((p) => p.path !== trendingPages[0]?.path);
  if (risingPage) {
    insights.push(
      risingPage.prev === 0
        ? `New in the top pages: ${risingPage.path} (${plural(risingPage.views, "view", "views")}).`
        : `Rising page: ${risingPage.path} (${formatDelta(risingPage.views, risingPage.prev).text} views).`
    );
  }
  if (cur.tests > 0 && cur.visitors > 0) {
    insights.push(
      `${plural(cur.tests, "typing test was", "typing tests were")} completed, about ${Math.round((cur.tests / cur.visitors) * 100)} per 100 visitors.`
    );
  }
  if (cur.visitors > 0 && cur.unknown_country_visitors / cur.visitors >= 0.25) {
    insights.push(
      `${pct(cur.unknown_country_visitors / cur.visitors)} of visitors have no country, so they are missing from the map. That is normal on local or non-Vercel hosting.`
    );
  }

  return {
    rangeDays,
    hasData,
    visitors,
    views,
    tests,
    signups,
    countriesReached,
    topCountry,
    mobileShare,
    topSource,
    unknownCountryVisitors: cur.unknown_country_visitors,
    daily,
    countries,
    devices,
    browsers: cur.browsers.map((b) => ({ name: b.name, value: b.visitors })),
    systems: cur.systems.map((b) => ({ name: b.name, value: b.visitors })),
    channels,
    referrers: cur.referrers.map((r) => ({ name: r.name, value: r.visits })),
    topPages: cur.pages.slice(0, 10).map((p) => ({ path: p.path, views: p.views })),
    trendingPages,
    landing: cur.landing.map((l) => ({ name: l.path, value: l.visits })),
    articles,
    games,
    monthly,
    insights,
  };
}
