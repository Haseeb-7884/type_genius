"use client";

import { useState } from "react";
import { getGuestResults } from "@/lib/typing/guest-storage";
import {
  getCertificates,
  getDisplayName,
  issueCertificate,
} from "@/lib/storage/certificates";
import { CERTIFICATE_WPM_THRESHOLD } from "@/lib/types";
import type { Certificate, TestResult } from "@/lib/types";

async function downloadCertificate(cert: Certificate, name: string) {
  const { default: jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  doc.setFillColor(11, 18, 32);
  doc.rect(0, 0, w, h, "F");
  doc.setDrawColor(180, 130, 45);
  doc.setLineWidth(3);
  doc.rect(24, 24, w - 48, h - 48);
  doc.setLineWidth(1);
  doc.rect(34, 34, w - 68, h - 68);

  doc.setTextColor(180, 130, 45);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("TYPEGENIUS", w / 2, 90, { align: "center" });

  doc.setTextColor(230, 236, 247);
  doc.setFontSize(28);
  doc.text("Certificate of Typing Proficiency", w / 2, 130, { align: "center" });

  doc.setFontSize(13);
  doc.setTextColor(147, 163, 189);
  doc.text("This certifies that", w / 2, 175, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(30);
  doc.text(name || "TypeGenius Student", w / 2, 215, { align: "center" });

  doc.setFontSize(14);
  doc.setTextColor(147, 163, 189);
  doc.text(
    `achieved ${cert.wpm} WPM at ${cert.accuracy}% accuracy (${cert.netWpm} net WPM)`,
    w / 2,
    250,
    { align: "center" }
  );
  doc.text(
    `on a ${cert.durationSeconds}-second ${cert.mode === "words" ? "Word Mode" : "Timed Text"} test`,
    w / 2,
    272,
    { align: "center" }
  );

  const issued = cert.issuedAt ? new Date(cert.issuedAt) : new Date();
  doc.setFontSize(11);
  doc.text(`Issued ${issued.toLocaleDateString()}`, 80, h - 70);
  doc.text(`Certificate Code: ${cert.certificateCode}`, w - 80, h - 70, { align: "right" });

  doc.setDrawColor(147, 163, 189);
  doc.line(w / 2 - 90, h - 100, w / 2 + 90, h - 100);
  doc.setFontSize(10);
  doc.text(`Threshold: ${CERTIFICATE_WPM_THRESHOLD}+ WPM`, w / 2, h - 85, { align: "center" });

  doc.save(`typegenius-certificate-${cert.certificateCode}.pdf`);
}

export function CertificatesClient() {
  const [certs, setCerts] = useState<Certificate[]>(() => getCertificates());
  const [name, setName] = useState("");
  const qualifying = getGuestResults().filter((r) => r.wpm >= CERTIFICATE_WPM_THRESHOLD);

  function handleIssue(result: TestResult) {
    const finalName = name.trim() || "TypeGenius Student";
    const cert = issueCertificate(result, finalName);
    setCerts(getCertificates());
    downloadCertificate(cert, finalName);
  }

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">CERTIFICATES</span>
      <h1 style={{ margin: "10px 0 6px" }}>Certificates</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 600 }}>
        Reach {CERTIFICATE_WPM_THRESHOLD}+ WPM on a test to qualify. No account needed — a
        certificate PDF generates right in your browser.
      </p>

      <div className="card" style={{ maxWidth: 420, marginBottom: 24 }}>
        <label className="sub" style={{ fontSize: 13, fontWeight: 700, display: "block", marginBottom: 6 }}>
          Name for your certificate
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          style={{ width: "100%", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)" }}
        />
      </div>

      <h2 style={{ fontSize: 16, marginBottom: 10 }}>Qualifying Results</h2>
      {qualifying.length === 0 ? (
        <p className="sub" style={{ marginBottom: 24 }}>
          No results at {CERTIFICATE_WPM_THRESHOLD}+ WPM yet — take a test to qualify.
        </p>
      ) : (
        <div style={{ display: "grid", gap: 10, marginBottom: 24, maxWidth: 640 }}>
          {qualifying.slice(0, 10).map((r, i) => (
            <div key={`${r.createdAt ?? "x"}-${i}`} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <span>
                <strong>{r.wpm} WPM</strong>
                <span className="sub"> · {r.accuracy}% accuracy · {r.netWpm} net WPM</span>
              </span>
              <button className="btn btn-primary" onClick={() => handleIssue(r)}>
                Generate Certificate
              </button>
            </div>
          ))}
        </div>
      )}

      <h2 style={{ fontSize: 16, marginBottom: 10 }}>Issued Certificates</h2>
      {certs.length === 0 ? (
        <p className="sub">None issued yet.</p>
      ) : (
        <div style={{ display: "grid", gap: 10, maxWidth: 640 }}>
          {certs.map((c) => (
            <div key={c.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <span>
                <strong>{c.wpm} WPM</strong>
                <span className="sub mono"> · code {c.certificateCode}</span>
              </span>
              <button className="btn" onClick={() => downloadCertificate(c, getDisplayName(c.certificateCode))}>
                Download again
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
