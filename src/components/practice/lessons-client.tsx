"use client";

import { useState } from "react";
import { LESSONS, type Lesson } from "@/lib/practice/lessons";
import { TypingTest } from "@/components/typing/typing-test";

const PROGRESS_KEY = "tg_guest_lessons_progress_v1";

function getCompleted(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markCompleted(id: string): string[] {
  const next = Array.from(new Set([...getCompleted(), id]));
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable — progress just won't persist.
  }
  return next;
}

// A real checkbox glyph, not the ⬜/✅ emoji pair — those render as a plain,
// inconsistent square across platforms (and look unstyled next to the rest
// of the UI). Same stroke-based construction as components/dashboard/icons.tsx
// so it reads as part of the same design system rather than a one-off.
function LessonCheck({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 22,
        height: 22,
        marginTop: 1,
        borderRadius: 6,
        border: `1.5px solid ${done ? "var(--good)" : "var(--line)"}`,
        background: done ? "var(--good)" : "var(--card)",
        transition: "background 0.15s ease, border-color 0.15s ease",
      }}
    >
      {done && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <polyline points="4 12.5 9.5 18 20 6" />
        </svg>
      )}
    </span>
  );
}

export function LessonsClient() {
  const [completed, setCompleted] = useState<string[]>(() => getCompleted());
  const [active, setActive] = useState<Lesson | null>(null);

  if (active) {
    return (
      <div>
        <div className="wrap" style={{ paddingTop: 24 }}>
          <button className="btn" onClick={() => setActive(null)}>
            ← Back to Lessons
          </button>
        </div>
        <TypingTest
          variant="custom"
          customText={active.text}
          customLabel={active.blurb}
          heading={active.title}
          subheading={active.blurb}
          onComplete={() => setCompleted(markCompleted(active.id))}
        />
      </div>
    );
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">LESSONS</span>
      <h1 style={{ margin: "10px 0 6px" }}>Structured Lessons</h1>
      <p className="sub" style={{ marginBottom: 8, maxWidth: 560 }}>
        Eight lessons, easiest to hardest. Go in order for the smoothest ramp, or jump
        around — nothing is locked.
      </p>
      <p className="sub" style={{ marginBottom: 22, fontSize: 13 }}>
        {completed.length} / {LESSONS.length} completed
      </p>
      <div style={{ display: "grid", gap: 12, maxWidth: 640 }}>
        {LESSONS.map((l) => {
          const done = completed.includes(l.id);
          return (
            <button
              key={l.id}
              className="card"
              onClick={() => setActive(l)}
              style={{ textAlign: "left", cursor: "pointer", display: "flex", gap: 14, alignItems: "flex-start" }}
            >
              <LessonCheck done={done} />
              <div>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{l.title}</div>
                <div className="sub" style={{ fontSize: 13 }}>{l.blurb}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
