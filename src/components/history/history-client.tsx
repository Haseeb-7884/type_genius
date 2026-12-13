"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { getGuestResults } from "@/lib/typing/guest-storage";
import { useDashboardBase } from "@/lib/dashboard-base";
import { useIsClient } from "@/lib/use-is-client";
import { useConfirm } from "@/components/ui/confirm-dialog";
import type { TestMode, TestResult } from "@/lib/types";

// Mirrors the localStorage key guest-storage.ts uses for saved results.
// guest-storage.ts doesn't export a "clear" function (and is owned by a
// different part of this effort), so history-client.tsx clears the same
// key directly rather than adding one there.
const GUEST_RESULTS_KEY = "tg_guest_results_v1";

type ModeFilter = "all" | "text" | "words" | "benchmark";

const FILTERS: { key: ModeFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "text", label: "Timed Text" },
  { key: "words", label: "Word Mode" },
  { key: "benchmark", label: "Benchmark" },
];

function modeLabel(mode: TestMode): string {
  return mode === "words" ? "Word Mode" : "Timed Text";
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.round(seconds / 60)}m`;
}

function formatDate(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function matchesFilter(result: TestResult, filter: ModeFilter): boolean {
  if (filter === "all") return true;
  if (filter === "benchmark") return Boolean(result.isBenchmark);
  if (filter === "text") return result.mode === "text" && !result.isBenchmark;
  return result.mode === "words";
}

function csvEscape(value: string | number): string {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function buildCsv(rows: TestResult[]): string {
  const header = ["Date", "Mode", "WPM", "Accuracy", "Net WPM", "Duration (s)", "Benchmark"];
  const lines = rows.map((r) => [
    r.createdAt ?? "",
    modeLabel(r.mode),
    r.wpm,
    r.accuracy,
    r.netWpm,
    r.durationSeconds,
    r.isBenchmark ? "Yes" : "No",
  ]);
  return [header, ...lines]
    .map((row) => row.map(csvEscape).join(","))
    .join("\r\n");
}

export function HistoryClient() {
  // Saved results live in localStorage, which the server can't see: read
  // them only after hydration (useIsClient) so the first client render
  // matches the server HTML; `version` re-reads after the history is cleared.
  const base = useDashboardBase();
  const isClient = useIsClient();
  const [version, setVersion] = useState(0);
  const { confirm, dialog } = useConfirm();
  const results = useMemo<TestResult[]>(
    () => (isClient ? getGuestResults() : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isClient, version]
  );
  const [filter, setFilter] = useState<ModeFilter>("all");

  const filtered = results.filter((r) => matchesFilter(r, filter));

  function handleExport() {
    const csv = buildCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `typegenius-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleClear() {
    const confirmed = await confirm({
      title: "Clear your history?",
      message: "All saved results on this device will be removed. This can't be undone.",
      confirmLabel: "Clear history",
      tone: "danger",
    });
    if (!confirmed) return;
    try {
      localStorage.removeItem(GUEST_RESULTS_KEY);
    } catch {
      // Storage unavailable — nothing to clear.
    }
    setVersion((v) => v + 1);
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      {dialog}
      <div style={{ marginBottom: 18 }}>
        <span className="eyebrow">HISTORY</span>
        <h1 style={{ margin: "10px 0 6px" }}>Your Result History</h1>
        <p className="sub">
          Every typing test result saved on this device, newest first.
        </p>
      </div>

      {results.length === 0 ? (
        <div className="card" style={{ maxWidth: 640 }}>
          <h2 style={{ margin: "0 0 6px" }}>No results yet</h2>
          <p className="sub">
            Take a typing test and it&apos;ll show up here automatically —
            nothing to set up.
          </p>
          <div style={{ marginTop: 20 }}>
            <Link className="btn btn-primary" href={`${base}/test`}>
              Take a Typing Test →
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div
            className="card"
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  className={filter === f.key ? "btn btn-primary" : "btn"}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button className="btn" onClick={handleExport} disabled={filtered.length === 0}>
                Export CSV
              </button>
              <button className="btn" onClick={handleClear}>
                Clear History
              </button>
            </div>
          </div>

          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            {filtered.length === 0 ? (
              <p className="sub" style={{ padding: 22 }}>
                No results match this filter.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <Th>Date</Th>
                      <Th>Mode</Th>
                      <Th align="right">WPM</Th>
                      <Th align="right">Accuracy</Th>
                      <Th align="right">Net WPM</Th>
                      <Th align="right">Duration</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r, i) => (
                      <tr key={`${r.createdAt ?? "unknown"}-${i}`} style={{ borderBottom: "1px solid var(--line)" }}>
                        <Td>{formatDate(r.createdAt)}</Td>
                        <Td>
                          {modeLabel(r.mode)}
                          {r.isBenchmark && (
                            <span className="pill" style={{ marginLeft: 8 }}>
                              Benchmark
                            </span>
                          )}
                        </Td>
                        <Td align="right">{r.wpm}</Td>
                        <Td align="right">{r.accuracy}%</Td>
                        <Td align="right">{r.netWpm}</Td>
                        <Td align="right">{formatDuration(r.durationSeconds)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="sub" style={{ fontSize: 12, marginTop: 12 }}>
            Showing {filtered.length} of {results.length} saved result
            {results.length === 1 ? "" : "s"}. Export CSV downloads the
            results currently shown above.
          </p>
        </>
      )}
    </div>
  );
}

function Th({ children, align = "left" }: { children: ReactNode; align?: "left" | "right" }) {
  return (
    <th
      style={{
        textAlign: align,
        padding: "14px 16px",
        fontSize: 11,
        fontWeight: 800,
        letterSpacing: "0.03em",
        color: "var(--muted)",
        textTransform: "uppercase",
      }}
    >
      {children}
    </th>
  );
}

function Td({ children, align = "left" }: { children: ReactNode; align?: "left" | "right" }) {
  return (
    <td style={{ textAlign: align, padding: "12px 16px" }}>{children}</td>
  );
}
