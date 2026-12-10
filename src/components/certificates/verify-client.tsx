"use client";

import { useState } from "react";
import { findCertificateByCode, getDisplayName } from "@/lib/storage/certificates";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Certificate } from "@/lib/types";

type CheckState = "idle" | "checking" | "found" | "not-found";

export function VerifyClient() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<CheckState>("idle");
  const [result, setResult] = useState<Certificate | null>(null);
  const [source, setSource] = useState<"device" | "account" | null>(null);

  async function handleCheck() {
    const trimmed = code.trim();
    if (!trimmed) return;
    setState("checking");

    const local = findCertificateByCode(trimmed);
    if (local) {
      setResult(local);
      setSource("device");
      setState("found");
      return;
    }

    // Not on this browser — certificates issued by a signed-in account are
    // publicly verifiable by code from any device (see the "certificates
    // are verifiable by code" RLS policy in supabase/migrations/0001_init.sql).
    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("certificates")
          .select("id, result_id, wpm, accuracy, net_wpm, duration_seconds, mode, certificate_code, holder_name, issued_at")
          .ilike("certificate_code", trimmed)
          .maybeSingle();
        if (data) {
          setResult({
            id: data.id,
            userId: "",
            resultId: data.result_id,
            wpm: data.wpm,
            accuracy: data.accuracy,
            netWpm: data.net_wpm,
            durationSeconds: data.duration_seconds,
            mode: data.mode,
            certificateCode: data.certificate_code,
            holderName: data.holder_name,
            issuedAt: data.issued_at,
          });
          setSource("account");
          setState("found");
          return;
        }
      } catch {
        // Network/lookup failure — fall through to "not found" below rather
        // than leaving the check spinning.
      }
    }

    setResult(null);
    setSource(null);
    setState("not-found");
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">VERIFY</span>
      <h1 style={{ margin: "10px 0 6px" }}>Verify a Certificate</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 560 }}>
        Enter a certificate code below. Certificates issued while signed in verify from any
        device — guest certificates only verify on the browser that issued them.
      </p>

      <div className="card" style={{ maxWidth: 420, display: "flex", gap: 8 }}>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCheck()}
          placeholder="e.g. A1B2C3D4"
          className="mono"
          style={{ flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)" }}
        />
        <button className="btn btn-primary" onClick={handleCheck} disabled={state === "checking"}>
          {state === "checking" ? "Checking…" : "Verify"}
        </button>
      </div>

      {state === "not-found" && (
        <p style={{ color: "var(--bad-text)", marginTop: 16 }}>No certificate found with that code.</p>
      )}
      {state === "found" && result && (
        <div className="card" style={{ maxWidth: 420, marginTop: 16 }}>
          <p style={{ color: "var(--good-text)", fontWeight: 700, margin: "0 0 10px" }}>
            ✓ Certificate verified{source === "device" ? " (this device)" : ""}
          </p>
          <p style={{ margin: "4px 0" }}>
            <strong>{result.holderName ?? getDisplayName(result.certificateCode)}</strong>
          </p>
          <p className="sub" style={{ margin: "4px 0" }}>{result.wpm} WPM · {result.accuracy}% accuracy · {result.netWpm} net WPM</p>
          <p className="sub" style={{ margin: "4px 0", fontSize: 12 }}>
            Issued {result.issuedAt ? new Date(result.issuedAt).toLocaleDateString() : "—"}
          </p>
        </div>
      )}
    </div>
  );
}
