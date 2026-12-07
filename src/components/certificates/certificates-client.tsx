"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getGuestResults } from "@/lib/typing/guest-storage";
import { useIsClient } from "@/lib/use-is-client";
import {
  getCertificates,
  getDisplayName,
  issueCertificate,
} from "@/lib/storage/certificates";
import { CERTIFICATE_WPM_THRESHOLD } from "@/lib/types";
import type { Certificate, TestResult } from "@/lib/types";
import {
  ArrowRightIcon,
  AwardIcon,
  CheckIcon,
  DownloadIcon,
  KeyboardIcon,
  ShieldIcon,
  SparkIcon,
} from "@/components/dashboard/icons";
import "./certificates.css";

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
  // Long names shrink so they never run off the page.
  doc.setFontSize(name.length > 28 ? 22 : 30);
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

const NAME_FALLBACK = "TypeGenius Student";

function formatDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function modeLabel(mode: TestResult["mode"]) {
  return mode === "words" ? "Word Mode" : "Timed Text";
}

export function CertificatesClient() {
  // Results and certificates live in localStorage, which the server can't
  // see: read them only after hydration so the first client render matches
  // the server HTML; `version` re-reads after a certificate is issued.
  const isClient = useIsClient();
  const [version, setVersion] = useState(0);
  const certs = useMemo<Certificate[]>(
    () => (isClient ? getCertificates() : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isClient, version]
  );
  // Every saved result (for the "best speed" meter) and, best first, the
  // ones that reach the threshold (the list the user picks from).
  const allResults = useMemo<TestResult[]>(() => (isClient ? getGuestResults() : []), [isClient]);
  const qualifying = useMemo(
    () => allResults.filter((r) => r.wpm >= CERTIFICATE_WPM_THRESHOLD).sort((a, b) => b.wpm - a.wpm || b.netWpm - a.netWpm),
    [allResults]
  );
  const bestWpm = allResults.reduce((max, r) => Math.max(max, r.wpm), 0);
  const qualified = bestWpm >= CERTIFICATE_WPM_THRESHOLD;
  const progress = Math.min(100, Math.round((bestWpm / CERTIFICATE_WPM_THRESHOLD) * 100));

  const [name, setName] = useState("");
  const [picked, setPicked] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shown = qualifying.slice(0, 10);
  const selected: TestResult | undefined = shown[Math.min(picked, Math.max(0, shown.length - 1))];
  const displayName = name.trim();

  async function handleIssue() {
    if (!selected || busy) return;
    setBusy(true);
    setError(null);
    const finalName = displayName || NAME_FALLBACK;
    try {
      const cert = issueCertificate(selected, finalName);
      setVersion((v) => v + 1);
      await downloadCertificate(cert, finalName);
    } catch {
      setError("The PDF could not be created. Your certificate is saved below, try Download again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAgain(cert: Certificate) {
    setError(null);
    try {
      await downloadCertificate(cert, cert.holderName || getDisplayName(cert.certificateCode));
    } catch {
      setError("The PDF could not be created. Please try again.");
    }
  }

  return (
    <div className="cr-root">
      <div className="wrap">
        {/* Header + progress ───────────────────────────────────────── */}
        <header className="cr-head">
          <span className="cr-eyebrow">Progress · Certificates</span>
          <h1 className="cr-h1">Your typing certificate</h1>
          <p className="cr-lead">
            Reach {CERTIFICATE_WPM_THRESHOLD}+ WPM on any test and download a certificate PDF. It is made in
            your browser, no account needed.
          </p>
        </header>

        <section className="cr-card cr-status" aria-label="Progress to your certificate">
          <div className="cr-status-best">
            <span className="cr-label">Your best speed</span>
            {bestWpm > 0 ? (
              <span className="cr-big mono">
                {bestWpm}
                <small>WPM</small>
              </span>
            ) : (
              <span className="cr-none">No tests yet</span>
            )}
          </div>
          <div className="cr-progress">
            <div className="cr-progress-head">
              <span>Progress to {CERTIFICATE_WPM_THRESHOLD} WPM</span>
              <span className="mono">{progress}%</span>
            </div>
            <div
              className="cr-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label="Progress to the certificate speed"
            >
              <span className={`cr-fill${qualified ? " is-done" : ""}`} style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div className="cr-status-state">
            {qualified ? (
              <span className="cr-pill cr-pill-good">
                <CheckIcon aria-hidden width={16} height={16} /> You qualify
              </span>
            ) : (
              <span className="cr-pill">
                {Math.max(0, CERTIFICATE_WPM_THRESHOLD - bestWpm)} WPM to go
              </span>
            )}
          </div>
        </section>

        <div className="cr-grid">
          {/* 1 · Name ─────────────────────────────────────────────── */}
          <section className="cr-card cr-name">
            <div className="cr-step-head">
              <span className="cr-step-num" aria-hidden>
                1
              </span>
              <div>
                <h2 className="cr-h2">Name on the certificate</h2>
                <p className="cr-sub">Printed on the PDF. You can change it for each certificate.</p>
              </div>
            </div>
            <label htmlFor="cert-name" className="cr-visually-hidden">
              Name for your certificate
            </label>
            <input
              id="cert-name"
              className="cr-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              maxLength={40}
              autoComplete="name"
            />
          </section>

          {/* 2 · Pick a result ───────────────────────────────────── */}
          <section className="cr-card cr-pick">
            <div className="cr-step-head">
              <span className="cr-step-num" aria-hidden>
                2
              </span>
              <div>
                <h2 className="cr-h2">Choose a result</h2>
                <p className="cr-sub">
                  Results at {CERTIFICATE_WPM_THRESHOLD}+ WPM saved on this device, best first.
                </p>
              </div>
            </div>

            {shown.length === 0 ? (
              <div className="cr-empty">
                <span className="cr-empty-icon" aria-hidden>
                  <AwardIcon width={24} height={24} />
                </span>
                <p className="cr-empty-title">
                  {isClient && bestWpm > 0
                    ? `Your best is ${bestWpm} WPM. ${CERTIFICATE_WPM_THRESHOLD - bestWpm} to go.`
                    : `No result at ${CERTIFICATE_WPM_THRESHOLD}+ WPM yet`}
                </p>
                <p className="cr-sub">
                  Take a typing test and come back. Your results are saved on this device.
                </p>
                <div className="cr-actions">
                  <Link href="/test" className="tg-btn tg-btn-primary">
                    <KeyboardIcon aria-hidden width={16} height={16} /> Take a typing test
                  </Link>
                  <Link href="/smart-practice" className="tg-btn tg-btn-secondary">
                    <SparkIcon aria-hidden width={16} height={16} /> Smart Practice
                  </Link>
                </div>
              </div>
            ) : (
              <fieldset className="cr-results">
                <legend className="cr-visually-hidden">Choose a result for the certificate</legend>
                {shown.map((r, i) => (
                  <label key={`${r.id ?? r.createdAt ?? "x"}-${i}`} className="cr-result">
                    <input
                      type="radio"
                      name="cert-result"
                      className="cr-visually-hidden"
                      checked={selected === r}
                      onChange={() => setPicked(i)}
                    />
                    <span className="cr-radio" aria-hidden />
                    <span className="cr-result-main">
                      <strong className="mono">{r.wpm} WPM</strong>
                      <span>
                        {r.accuracy}% accuracy · {r.netWpm} net WPM
                      </span>
                    </span>
                    <span className="cr-result-meta">
                      {[formatDate(r.createdAt), `${r.durationSeconds}s ${modeLabel(r.mode)}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </section>

          {/* Preview + action ────────────────────────────────────── */}
          <aside className="cr-card cr-aside" aria-label="Certificate preview">
            <div className="cr-aside-head">
              <h2 className="cr-h2">Preview</h2>
              <span className="cr-tag">{selected ? "Your certificate" : "Sample"}</span>
            </div>

            {/* The box is the size container: the paper's padding and text
                are in cqw, which must resolve against an ancestor. */}
            <div className="cr-paper-box">
              <div className={`cr-paper${selected ? "" : " is-sample"}`}>
                <span className="cr-paper-kicker">TYPEGENIUS</span>
                <span className="cr-paper-title">Certificate of Typing Proficiency</span>
                <span className="cr-paper-small">This certifies that</span>
                <span className={`cr-paper-name${displayName ? "" : " is-empty"}`}>
                  {displayName || "Your name"}
                </span>
                <span className="cr-paper-small">
                  {selected
                    ? `achieved ${selected.wpm} WPM at ${selected.accuracy}% accuracy (${selected.netWpm} net WPM)`
                    : `achieved ${CERTIFICATE_WPM_THRESHOLD}+ WPM on a typing test`}
                </span>
                {selected && (
                  <span className="cr-paper-small">
                    on a {selected.durationSeconds}-second {modeLabel(selected.mode)} test
                  </span>
                )}
                <span className="cr-paper-foot">
                  <span>{isClient ? `Issued ${new Date().toLocaleDateString()}` : "Issued today"}</span>
                  <span>Code on download</span>
                </span>
              </div>
            </div>

            {selected ? (
              <button type="button" className="tg-btn tg-btn-primary tg-btn-lg tg-btn-block" onClick={handleIssue} disabled={busy}>
                <DownloadIcon aria-hidden width={18} height={18} />
                {busy ? "Creating PDF…" : "Generate & download PDF"}
              </button>
            ) : (
              <Link href="/test" className="tg-btn tg-btn-primary tg-btn-lg tg-btn-block">
                Take a typing test <ArrowRightIcon aria-hidden width={18} height={18} />
              </Link>
            )}
            <p className="cr-note" role={error ? "alert" : undefined}>
              {error ??
                (selected
                  ? "Each download gets its own code, so anyone can verify it."
                  : `Unlocks at ${CERTIFICATE_WPM_THRESHOLD}+ WPM. This is the layout of the PDF.`)}
            </p>
          </aside>

          {/* 3 · Issued ──────────────────────────────────────────── */}
          <section className="cr-card cr-issued">
            <div className="cr-issued-head">
              <div>
                <h2 className="cr-h2">Your certificates</h2>
                <p className="cr-sub">
                  {certs.length === 0
                    ? "Certificates you generate appear here."
                    : `${certs.length} issued. Download any of them again.`}
                </p>
              </div>
              <Link href="/verify" className="cr-link">
                <ShieldIcon aria-hidden width={16} height={16} /> Verify a certificate
              </Link>
            </div>

            {certs.length > 0 && (
              <ul className="cr-issued-list">
                {certs.map((c) => (
                  <li key={c.id ?? c.certificateCode} className="cr-issued-row">
                    <span className="cr-issued-icon" aria-hidden>
                      <AwardIcon width={20} height={20} />
                    </span>
                    <span className="cr-issued-main">
                      <strong className="mono">{c.wpm} WPM</strong>
                      <span>
                        <span className="mono">code {c.certificateCode}</span>
                        {formatDate(c.issuedAt) && ` · ${formatDate(c.issuedAt)}`}
                      </span>
                    </span>
                    <button type="button" className="tg-btn tg-btn-secondary" onClick={() => handleAgain(c)}>
                      <DownloadIcon aria-hidden width={16} height={16} /> Download again
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
