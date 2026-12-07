"use client";

import Link from "next/link";
import { useState } from "react";
import { useDashboardBase } from "@/lib/dashboard-base";
import { DRILL_CATEGORIES, type Drill, type DrillCategory } from "@/lib/practice/drills";
import { TypingTest } from "@/components/typing/typing-test";

export function PracticeClient() {
  const base = useDashboardBase();
  const [category, setCategory] = useState<DrillCategory | null>(null);
  const [drill, setDrill] = useState<Drill | null>(null);

  if (drill && category) {
    return (
      <div>
        <div className="wrap" style={{ paddingTop: 24 }}>
          <button className="btn" onClick={() => setDrill(null)}>
            ← Back to {category.title}
          </button>
        </div>
        <TypingTest
          variant="custom"
          customText={drill.text}
          customLabel={`${category.title} · ${drill.title}`}
          heading={drill.title}
          subheading="Type the drill below. Accuracy first — speed follows."
        />
      </div>
    );
  }

  if (category) {
    return (
      <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
        <button className="btn" onClick={() => setCategory(null)} style={{ marginBottom: 16 }}>
          ← All Categories
        </button>
        <span className="eyebrow">{category.title.toUpperCase()}</span>
        <h1 style={{ margin: "10px 0 6px" }}>{category.title}</h1>
        <p className="sub" style={{ marginBottom: 22 }}>{category.blurb}</p>
        <div style={{ display: "grid", gap: 12, maxWidth: 560 }}>
          {category.drills.map((d) => (
            <button
              key={d.id}
              className="card"
              onClick={() => setDrill(d)}
              style={{ textAlign: "left", cursor: "pointer" }}
            >
              <div style={{ fontWeight: 700, marginBottom: 6 }}>{d.title}</div>
              <div className="sub mono" style={{ fontSize: 13 }}>{d.text}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">PRACTICE</span>
      <h1 style={{ margin: "10px 0 6px" }}>Practice Drills</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 560 }}>
        Short, focused drills by category — pick one, type it, and move to the next.
        Results still save to your history.
      </p>
      <Link
        href={`${base}/smart-practice`}
        className="card"
        style={{ display: "block", maxWidth: 560, marginBottom: "var(--space-4)", textDecoration: "none", color: "inherit" }}
      >
        <span className="pill">✨ NEW</span>
        <h3 style={{ margin: "8px 0 6px" }}>Smart Practice</h3>
        <p className="sub" style={{ margin: 0, fontSize: 14 }}>
          Drills built from your own weak spots — the keys, letter pairs and words you miss or type slowly. →
        </p>
      </Link>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "var(--space-4)",
        }}
      >
        {DRILL_CATEGORIES.map((c) => (
          <button
            key={c.key}
            className="card"
            onClick={() => setCategory(c)}
            style={{ textAlign: "left", cursor: "pointer" }}
          >
            <h3 style={{ margin: "0 0 6px" }}>{c.title}</h3>
            <p className="sub" style={{ margin: 0, fontSize: 14 }}>{c.blurb}</p>
            <p className="sub" style={{ margin: "10px 0 0", fontSize: 12 }}>
              {c.drills.length} drills
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
