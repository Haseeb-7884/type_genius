"use client";

import { RatingBadge } from "@/components/races/rating-badge";
import { countryName } from "@/lib/leaderboard/countries";
import type { BoardMeta, BoardRow } from "@/lib/leaderboard/types";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

interface BoardTableProps {
  meta: BoardMeta;
  rows: BoardRow[];
  /** What the table is about, for screen readers ("Typing speed, worldwide, all-time"). */
  caption: string;
}

/** The ranked list. Tied players share a rank number. */
export function BoardTable({ meta, rows, caption }: BoardTableProps) {
  const isSpeed = meta.id === "speed";
  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <table className="lb-table">
        <caption className="lb-sr">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" style={{ width: 56 }}>
              Rank
            </th>
            <th scope="col">Player</th>
            <th scope="col" className="lb-num">
              {meta.scoreHeader}
            </th>
            <th scope="col" className="lb-num lb-hide-sm">
              {meta.detailHeader}
            </th>
            {isSpeed && (
              <th scope="col" className="lb-num lb-hide-sm">
                Set on
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.rank}-${r.nickname}-${r.country}-${r.achievedAt}`} className={r.isMe ? "lb-me" : undefined} aria-current={r.isMe ? "true" : undefined}>
              <td>
                <span className="lb-rank" data-podium={r.rank <= 3 ? r.rank : undefined}>
                  {r.rank}
                </span>
              </td>
              <td style={{ fontWeight: 700, overflowWrap: "anywhere" }}>
                {r.nickname}{" "}
                <span className="lb-cc" title={countryName(r.country)}>
                  {r.country}
                </span>
                {r.isMe && (
                  <span className="pill" style={{ marginLeft: 8 }}>
                    YOU
                  </span>
                )}
              </td>
              <td className="lb-num" style={{ fontWeight: 900 }}>
                {isSpeed ? (
                  <>
                    {r.score} <span className="sub" style={{ fontSize: 12, fontWeight: 700 }}>WPM</span>
                  </>
                ) : (
                  <RatingBadge rating={r.score} games={r.detail} />
                )}
              </td>
              <td className="lb-num lb-hide-sm">{isSpeed ? `${r.detail}%` : r.detail}</td>
              {isSpeed && (
                <td className="lb-num lb-hide-sm sub" style={{ fontSize: 13 }}>
                  {formatDate(r.achievedAt)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Placeholder rows while a board loads. */
export function BoardSkeleton() {
  return (
    <div className="card" style={{ display: "grid", gap: 14 }} aria-busy="true" aria-label="Loading leaderboard">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="lb-skeleton" style={{ width: `${92 - i * 9}%` }} />
      ))}
    </div>
  );
}
