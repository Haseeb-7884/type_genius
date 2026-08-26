import type { Certificate, TestResult } from "@/lib/types";

// Guest-mode certificates. Mirrors the (dormant) `certificates` table's
// shape, using a local placeholder userId since there's no account system
// yet. Verification only checks this browser's own storage for now — real
// cross-device verification needs the backend that arrives with accounts.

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
    resultId: crypto.randomUUID(),
    wpm: result.wpm,
    accuracy: result.accuracy,
    netWpm: result.netWpm,
    durationSeconds: result.durationSeconds,
    mode: result.mode,
    certificateCode: code,
    issuedAt: new Date().toISOString(),
  };
  writeAll([cert, ...readAll()]);
  // Store displayName in a side map since Certificate's shared shape mirrors
  // the SQL schema exactly and doesn't have a name column of its own.
  setDisplayName(code, displayName);
  return cert;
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
