"use client";

import { useState } from "react";
import { TypingTest } from "@/components/typing/typing-test";
import { useConfirm } from "@/components/ui/confirm-dialog";
import {
  MIN_BODY_LENGTH,
  createCustomTest,
  deleteCustomTest,
  getCustomTestStats,
  getCustomTests,
  recordCustomTestPlay,
  updateCustomTest,
} from "@/lib/storage/custom-tests";
import type { CustomTest, TestResult } from "@/lib/types";

type View = { mode: "list" } | { mode: "form"; editing: CustomTest | null } | { mode: "play"; test: CustomTest };

export function CustomTestsClient() {
  const [tests, setTests] = useState<CustomTest[]>(() => getCustomTests());
  const [view, setView] = useState<View>({ mode: "list" });
  const { confirm, dialog } = useConfirm();

  function refresh() {
    setTests(getCustomTests());
  }

  if (view.mode === "play") {
    const test = view.test;
    return (
      <div>
        <div className="wrap" style={{ paddingTop: 24 }}>
          <button className="btn" onClick={() => setView({ mode: "list" })}>
            ← Back to My Tests
          </button>
        </div>
        <TypingTest
          variant="custom"
          customText={test.body}
          customLabel={test.title}
          heading={test.title}
          subheading="Playing your custom test."
          onComplete={(r: TestResult) => recordCustomTestPlay(test.id!, r.wpm)}
        />
      </div>
    );
  }

  if (view.mode === "form") {
    return (
      <CustomTestForm
        editing={view.editing}
        onCancel={() => setView({ mode: "list" })}
        onSaved={() => {
          refresh();
          setView({ mode: "list" });
        }}
      />
    );
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      {dialog}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 18 }}>
        <div>
          <span className="eyebrow">CUSTOM TESTS</span>
          <h1 style={{ margin: "10px 0 0" }}>My Custom Tests</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setView({ mode: "form", editing: null })}>
          + New Test
        </button>
      </div>

      {tests.length === 0 ? (
        <div className="card" style={{ maxWidth: 560 }}>
          <h2 style={{ margin: "0 0 6px" }}>No custom tests yet</h2>
          <p className="sub">
            Paste in your own text — an essay, code snippet, or speech — and turn it into
            a typing test you can replay any time.
          </p>
          <div style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={() => setView({ mode: "form", editing: null })}>
              Create Your First Test
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "var(--space-4)" }}>
          {tests.map((t) => {
            const stats = getCustomTestStats(t.id!);
            return (
              <div key={t.id} className="card">
                <h3 style={{ margin: "0 0 6px" }}>{t.title}</h3>
                <p className="sub" style={{ fontSize: 13, margin: "0 0 10px" }}>
                  {t.body.length} characters
                  {stats.playCount > 0 && ` · played ${stats.playCount}× · best ${stats.bestWpm} WPM`}
                </p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button className="btn btn-primary" onClick={() => setView({ mode: "play", test: t })}>
                    Play
                  </button>
                  <button className="btn" onClick={() => setView({ mode: "form", editing: t })}>
                    Edit
                  </button>
                  <button
                    className="btn"
                    onClick={async () => {
                      const ok = await confirm({
                        title: "Delete this test?",
                        message: `"${t.title}" will be removed. This can't be undone.`,
                        confirmLabel: "Delete",
                        tone: "danger",
                      });
                      if (ok) {
                        deleteCustomTest(t.id!);
                        refresh();
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CustomTestForm({
  editing,
  onCancel,
  onSaved,
}: {
  editing: CustomTest | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit() {
    const result = editing
      ? updateCustomTest(editing.id!, { title, body })
      : createCustomTest({ title, body });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSaved();
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60, maxWidth: 640 }}>
      <span className="eyebrow">{editing ? "EDIT TEST" : "NEW TEST"}</span>
      <h1 style={{ margin: "10px 0 18px" }}>{editing ? "Edit Custom Test" : "New Custom Test"}</h1>
      <div className="card" style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="sub" style={{ fontSize: 13, fontWeight: 700, display: "block", marginBottom: 6 }}>
            Title
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. My Speech Draft"
            style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)" }}
          />
        </div>
        <div>
          <label className="sub" style={{ fontSize: 13, fontWeight: 700, display: "block", marginBottom: 6 }}>
            Text to type
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={8}
            placeholder="Paste or write the text you want to practice…"
            style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)", fontFamily: "inherit", resize: "vertical" }}
          />
          <p className="sub" style={{ fontSize: 12, marginTop: 6 }}>
            {body.length} characters (minimum {MIN_BODY_LENGTH})
          </p>
        </div>
        {error && <p style={{ color: "var(--bad-text)", fontSize: 13, margin: 0 }}>{error}</p>}
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-primary" onClick={handleSubmit}>
            {editing ? "Save Changes" : "Create Test"}
          </button>
          <button className="btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
