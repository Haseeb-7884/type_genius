"use client";

import { useState } from "react";
import { findCertificateByCode, getDisplayName } from "@/lib/storage/certificates";
import type { Certificate } from "@/lib/types";

export function VerifyClient() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Certificate | null | undefined>(undefined);

  function handleCheck() {
    setResult(findCertificateByCode(code) ?? null);
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">VERIFY</span>
      <h1 style={{ margin: "10px 0 6px" }}>Verify a Certificate</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 560 }}>
        Enter a certificate code below. This only checks certificates issued on this same
        device and browser for now — public, cross-device verification arrives with accounts.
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
        <button className="btn btn-primary" onClick={handleCheck}>Verify</button>
      </div>

      {result === null && (
        <p style={{ color: "var(--bad)", marginTop: 16 }}>No certificate found with that code on this device.</p>
      )}
      {result && (
        <div className="card" style={{ maxWidth: 420, marginTop: 16 }}>
          <p style={{ color: "var(--good)", fontWeight: 700, margin: "0 0 10px" }}>✓ Certificate verified</p>
          <p style={{ margin: "4px 0" }}><strong>{getDisplayName(result.certificateCode)}</strong></p>
          <p className="sub" style={{ margin: "4px 0" }}>{result.wpm} WPM · {result.accuracy}% accuracy · {result.netWpm} net WPM</p>
          <p className="sub" style={{ margin: "4px 0", fontSize: 12 }}>
            Issued {result.issuedAt ? new Date(result.issuedAt).toLocaleDateString() : "—"}
          </p>
        </div>
      )}
    </div>
  );
}
