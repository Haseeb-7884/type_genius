// Pure calculation for the admin Overview: no database access here, so it can
// be exercised with made-up rows. queries.ts fetches the raw rows and hands
// them to buildOverview().

export const RANGE_OPTIONS = [7, 30, 90] as const;
export type RangeDays = (typeof RANGE_OPTIONS)[number];

export function parseRange(value: string | undefined): RangeDays {
  const n = Number(value);
  return (RANGE_OPTIONS as readonly number[]).includes(n) ? (n as RangeDays) : 30;
}

export interface RawResult {
  created_at: string;
  net_wpm: number;
  duration_seconds: number;
  user_id: string | null;
  /** null / undefined when migration 0010 is not installed. */
  verified?: boolean | null;
}

export interface RawOverviewInput {
  now: Date;
  rangeDays: RangeDays;
  /** Results from the start of the previous period up to now. */
  results: RawResult[];
  /** Profile sign-up timestamps over the same span. */
  signups: string[];
  /** Certificate issue timestamps over the same span. */
  certificates: string[];
}

export interface Kpi {
  value: number;
  prev: number;
}

export interface DailyPoint {
  date: string;
  label: string;
  tests: number;
  signups: number;
}

export interface OverviewMetrics {
  rangeDays: RangeDays;
  newUsers: Kpi;
  tests: Kpi;
  avgNetWpm: Kpi;
  certificates: Kpi;
  activeTypists: Kpi;
  daily: DailyPoint[];
  lengths: { label: string; value: number }[];
  wpmBuckets: { label: string; value: number }[];
  failedCheck: number | null;
  insights: string[];
}

const DAY = 86_400_000;

function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

const labelFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** "+12%", "-8%", "New" (grew from zero) or "—" (nothing either period). */
export function formatDelta(cur: number, prev: number): { text: string; tone: "up" | "down" | "flat" } {
  if (prev === 0) return cur > 0 ? { text: "New", tone: "up" } : { text: "—", tone: "flat" };
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return { text: "0%", tone: "flat" };
  return { text: `${pct > 0 ? "+" : ""}${pct}%`, tone: pct > 0 ? "up" : "down" };
}

const LENGTH_BUCKETS: [number, string][] = [
  [30, "30s"],
  [60, "1 min"],
  [120, "2 min"],
  [180, "3 min"],
  [300, "5 min"],
  [600, "10 min"],
];

const WPM_BUCKETS: [number, number, string][] = [
  [0, 19, "0–19"],
  [20, 39, "20–39"],
  [40, 59, "40–59"],
  [60, 79, "60–79"],
  [80, 99, "80–99"],
  [100, Infinity, "100+"],
];

export function buildOverview({ now, rangeDays, results, signups, certificates }: RawOverviewInput): OverviewMetrics {
  const start = startOfUtcDay(now) - (rangeDays - 1) * DAY;
  const prevStart = start - rangeDays * DAY;
  const end = start + rangeDays * DAY;

  const inCur = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= start && t < end;
  };
  const inPrev = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= prevStart && t < start;
  };

  const curResults = results.filter((r) => inCur(r.created_at));
  const prevResults = results.filter((r) => inPrev(r.created_at));

  const avg = (rows: RawResult[]) =>
    rows.length ? Math.round((rows.reduce((sum, r) => sum + r.net_wpm, 0) / rows.length) * 10) / 10 : 0;
  const distinctUsers = (rows: RawResult[]) => new Set(rows.map((r) => r.user_id).filter(Boolean)).size;

  // Daily series (zero-filled so the chart has no gaps).
  const daily: DailyPoint[] = Array.from({ length: rangeDays }, (_, i) => {
    const t = start + i * DAY;
    return { date: new Date(t).toISOString().slice(0, 10), label: labelFmt.format(new Date(t)), tests: 0, signups: 0 };
  });
  const byDate = new Map(daily.map((d) => [d.date, d]));
  for (const r of curResults) {
    const d = byDate.get(r.created_at.slice(0, 10));
    if (d) d.tests += 1;
  }
  for (const iso of signups.filter(inCur)) {
    const d = byDate.get(new Date(iso).toISOString().slice(0, 10));
    if (d) d.signups += 1;
  }

  // Test length split.
  const lengthCounts = new Map<string, number>(LENGTH_BUCKETS.map(([, label]) => [label, 0]));
  let other = 0;
  for (const r of curResults) {
    const hit = LENGTH_BUCKETS.find(([secs]) => secs === r.duration_seconds);
    if (hit) lengthCounts.set(hit[1], (lengthCounts.get(hit[1]) ?? 0) + 1);
    else other += 1;
  }
  const lengths = [...lengthCounts.entries()].map(([label, value]) => ({ label, value }));
  if (other > 0) lengths.push({ label: "Other", value: other });

  // Net WPM distribution.
  const wpmBuckets = WPM_BUCKETS.map(([lo, hi, label]) => ({
    label,
    value: curResults.filter((r) => r.net_wpm >= lo && r.net_wpm <= hi).length,
  }));

  const hasVerdicts = curResults.some((r) => typeof r.verified === "boolean");
  const failedCheck = hasVerdicts ? curResults.filter((r) => r.verified === false).length : null;

  const tests: Kpi = { value: curResults.length, prev: prevResults.length };
  const newUsers: Kpi = { value: signups.filter(inCur).length, prev: signups.filter(inPrev).length };
  const certs: Kpi = { value: certificates.filter(inCur).length, prev: certificates.filter(inPrev).length };
  const avgNetWpm: Kpi = { value: avg(curResults), prev: avg(prevResults) };
  const activeTypists: Kpi = { value: distinctUsers(curResults), prev: distinctUsers(prevResults) };

  // "What's shifting": plain sentences, only the ones that are true.
  const insights: string[] = [];
  const word = `last ${rangeDays} days`;
  const tDelta = formatDelta(tests.value, tests.prev);
  insights.push(
    tests.value === 0
      ? `No typing tests were saved in the ${word}.`
      : `${tests.value.toLocaleString()} typing ${tests.value === 1 ? "test was" : "tests were"} saved in the ${word} (${tDelta.text} vs the period before).`
  );
  const uDelta = formatDelta(newUsers.value, newUsers.prev);
  insights.push(
    `${newUsers.value.toLocaleString()} new ${newUsers.value === 1 ? "account" : "accounts"} (${uDelta.text} vs the period before).`
  );
  const topLength = [...lengths].sort((a, b) => b.value - a.value)[0];
  if (topLength && topLength.value > 0 && tests.value > 0) {
    insights.push(
      `Most popular test length: ${topLength.label} (${Math.round((topLength.value / tests.value) * 100)}% of tests).`
    );
  }
  const busiest = [...daily].sort((a, b) => b.tests - a.tests)[0];
  if (busiest && busiest.tests > 0) insights.push(`Busiest day: ${busiest.label} with ${busiest.tests} ${busiest.tests === 1 ? "test" : "tests"}.`);
  if (activeTypists.value > 0) insights.push(`${activeTypists.value.toLocaleString()} signed-in ${activeTypists.value === 1 ? "typist" : "typists"} took at least one test.`);
  if (failedCheck !== null) {
    insights.push(
      failedCheck === 0
        ? "Every saved result passed the keystroke check."
        : `${failedCheck.toLocaleString()} ${failedCheck === 1 ? "result" : "results"} (${Math.round((failedCheck / Math.max(1, tests.value)) * 100)}%) failed the keystroke check. Review them under Typing Results.`
    );
  }
  if (certs.value > 0) insights.push(`${certs.value.toLocaleString()} ${certs.value === 1 ? "certificate was" : "certificates were"} issued.`);

  return {
    rangeDays,
    newUsers,
    tests,
    avgNetWpm,
    certificates: certs,
    activeTypists,
    daily,
    lengths,
    wpmBuckets,
    failedCheck,
    insights,
  };
}
