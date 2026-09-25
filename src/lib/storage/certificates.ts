import { pushCertificate } from "@/lib/supabase/sync";
import type { Certificate, TestResult } from "@/lib/types";

// Local certificate cache — every certificate, signed in or not, lives here
// first so every existing read path keeps working unchanged. When signed
// in, issueCertificate() also pushes to Supabase in the background, and
// mergeRemoteCertificates() (called once per sign-in by
// lib/supabase/sync.ts) brings down anything issued on another device.
// verify-client.tsx additionally checks Supabase directly by code, so a
// synced certificate verifies from any device — not just this browser.

const KEY = "tg_guest_certificates_v1";

function readAll(): Certificate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(certs: Certificate[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(certs));
  } catch {
    // Storage unavailable — the certificate record just won't persist.
  }
}

export function getCertificates(): Certificate[] {
  return readAll();
}

export function issueCertificate(result: TestResult, displayName: string): Certificate {
  const code = crypto.randomUUID().slice(0, 8).toUpperCase();
  const cert: Certificate = {
    id: crypto.randomUUID(),
    userId: "guest",
    // The real result id when we have one (every result saved since the
    // account-sync work carries one — see guest-storage.ts) so a synced
    // certificate can satisfy the certificates.result_id foreign key.
    // Falls back to a throwaway id for legacy results saved before that,
    // which just means this particular certificate stays local-only.
    resultId: result.id ?? crypto.randomUUID(),
    wpm: result.wpm,
    accuracy: result.accuracy,
    netWpm: result.netWpm,
    durationSeconds: result.durationSeconds,
    mode: result.mode,
    certificateCode: code,
    holderName: displayName,
    issuedAt: new Date().toISOString(),
  };
  writeAll([cert, ...readAll()]);
  // Also kept in the local name map (pre-dates the holderName column) so
  // certificates issued before this update still display a name.
  setDisplayName(code, displayName);
  void pushCertificate(cert, result);
  return cert;
}

/** Merges certificates pulled from Supabase into the local cache — used
 * only by the sign-in sync pass (lib/supabase/sync.ts). */
export function mergeRemoteCertificates(remote: Certificate[]): void {
  if (typeof window === "undefined" || remote.length === 0) return;
  const existingIds = new Set(readAll().map((c) => c.id).filter(Boolean));
  const toAdd = remote.filter((c) => c.id && !existingIds.has(c.id));
  if (toAdd.length === 0) return;
  writeAll([...toAdd, ...readAll()]);
  for (const c of toAdd) {
    if (c.holderName) setDisplayName(c.certificateCode, c.holderName);
  }
}

const NAMES_KEY = "tg_guest_certificate_names_v1";

function setDisplayName(code: string, name: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(NAMES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[code] = name;
    localStorage.setItem(NAMES_KEY, JSON.stringify(map));
  } catch {
    // Storage unavailable.
  }
}

export function getDisplayName(code: string): string {
  if (typeof window === "undefined") return "TypeGenius Student";
  try {
    const raw = localStorage.getItem(NAMES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[code] ?? "TypeGenius Student";
  } catch {
    return "TypeGenius Student";
  }
}

export function findCertificateByCode(code: string): Certificate | undefined {
  return readAll().find((c) => c.certificateCode.toUpperCase() === code.trim().toUpperCase());
}
