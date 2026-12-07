"use client";

import Link from "next/link";
import { getGuestResults } from "@/lib/typing/guest-storage";
import { useDashboardBase } from "@/lib/dashboard-base";
import { reasonText } from "@/lib/anticheat/verdict";

/**
 * The visitor's own best runs on this device (synced across their devices when
 * signed in) — this was the whole leaderboard before the public boards existed,
 * and it still works for guests who haven't joined anything.
 */
export function PersonalBests() {
  const base = useDashboardBase();
  const top = [...getGuestResults()].sort((a, b) => b.wpm - a.wpm).slice(0, 10);

  return (
    <section style={{ marginTop: 40 }} aria-labelledby="lb-personal">
      <h2 id="lb-personal" style={{ margin: "0 0 4px", fontSize: 20 }}>
        Your personal bests
      </h2>
      <p className="sub" style={{ margin: "0 0 14px", fontSize: 14, maxWidth: 560 }}>
        Your own top runs, ranked against each other. Only you see this list.
      </p>

      {top.length === 0 ? (
        <div className="card" style={{ maxWidth: 520 }}>
          <h3 style={{ margin: "0 0 6px" }}>No runs yet</h3>
          <p className="sub" style={{ margin: 0 }}>
            Take a test to claim rank #1 on your own list.
          </p>
          <div style={{ marginTop: 16 }}>
            <Link className="btn btn-primary" href={`${base}/test`}>
              Take a Typing Test →
            </Link>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden", maxWidth: 640 }}>
          {top.map((r, i) => (
            <div
              key={`${r.createdAt ?? "x"}-${i}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 18px",
                borderBottom: i === top.length - 1 ? "none" : "1px solid var(--line)",
              }}
            >
              <span className="lb-rank" data-podium={i < 3 ? i + 1 : undefined}>
                {i + 1}
              </span>
              <span style={{ fontWeight: 700, flex: 1 }}>
                You
                {r.verified === false && (
                  <span
                    className="sub"
                    style={{ fontSize: 11, fontWeight: 700, marginLeft: 8 }}
                    title={(r.flags ?? []).map(reasonText).join("; ") || "Not verified"}
                  >
                    not ranked
                  </span>
                )}
              </span>
              <span className="sub" style={{ fontSize: 13 }}>
                {r.accuracy}% acc
              </span>
              <span style={{ fontWeight: 900, width: 70, textAlign: "right" }}>{r.wpm} WPM</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
