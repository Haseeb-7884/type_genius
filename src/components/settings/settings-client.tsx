"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { useTheme } from "@/components/layout/theme-provider";
import { getSettings, updateSettings } from "@/lib/storage/settings";
import { AccountSection } from "./account-section";
import type { AppSettings } from "@/lib/types";

const FONT_SIZES = [16, 18, 20, 24, 28];

export function SettingsClient() {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<AppSettings>(() => getSettings());
  const [savedFlash, setSavedFlash] = useState(false);

  function apply(patch: Partial<AppSettings>) {
    setSettings(updateSettings(patch));
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1200);
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <div style={{ marginBottom: 18, display: "flex", alignItems: "center", gap: 10 }}>
        <span className="eyebrow">SETTINGS</span>
        {savedFlash && <span className="pill">✓ Saved</span>}
      </div>
      <h1 style={{ margin: "0 0 6px" }}>Settings</h1>
      <p className="sub" style={{ marginBottom: 24 }}>
        Everything here is saved to this device instantly — no save button needed.
      </p>

      <div style={{ display: "grid", gap: 16, maxWidth: 640 }}>
        <AccountSection />

        <Row title="Theme" desc="Light or dark appearance.">
          <div style={{ display: "flex", gap: 6 }}>
            <button className={theme === "light" ? "btn btn-primary" : "btn"} onClick={() => setTheme("light")}>
              ☀️ Light
            </button>
            <button className={theme === "dark" ? "btn btn-primary" : "btn"} onClick={() => setTheme("dark")}>
              🌙 Dark
            </button>
          </div>
        </Row>

        <Row title="High Contrast" desc="Stronger borders and darker muted text.">
          <Toggle checked={settings.highContrast} onChange={(v) => apply({ highContrast: v })} />
        </Row>

        <Row title="Typing Text Size" desc="Font size in the typing box.">
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {FONT_SIZES.map((size) => (
              <button
                key={size}
                className={settings.typingFontSize === size ? "btn btn-primary" : "btn"}
                onClick={() => apply({ typingFontSize: size })}
              >
                {size}px
              </button>
            ))}
          </div>
        </Row>

        <Row title="Typing Hints" desc={'Show the "click to begin" hint before a test starts.'}>
          <Toggle checked={settings.typingHints} onChange={(v) => apply({ typingHints: v })} />
        </Row>

        <Row title="Arcade Sound" desc="Sound effects in arcade games.">
          <Toggle checked={settings.soundEnabled} onChange={(v) => apply({ soundEnabled: v })} />
        </Row>
      </div>
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div
      className="card"
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}
    >
      <div>
        <div style={{ fontWeight: 700 }}>{title}</div>
        <div className="sub" style={{ fontSize: 13 }}>{desc}</div>
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="btn"
      style={{
        width: 52,
        height: 30,
        padding: 3,
        borderRadius: 999,
        background: checked ? "var(--brand)" : "var(--line)",
        border: "none",
        justifyContent: checked ? "flex-end" : "flex-start",
      }}
    >
      <span style={{ width: 22, height: 22, borderRadius: "50%", background: "#fff", display: "block" }} />
    </button>
  );
}
