import { PROOF_PREFIX } from "./proof";

// Proofs waiting to be sent. A result is saved on this device first and pushed
// to the account afterwards (possibly much later, if you were offline), so the
// keystroke proof has to wait with it. It is deleted as soon as the server
// has accepted the result. Capped so it can never grow without bound.

const KEY = "tg_pending_proofs_v1";
const MAX_ENTRIES = 30;
const MAX_TOTAL_CHARS = 400_000;

type Store = Record<string, string>;

function read(): Store {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Store = {};
    for (const [id, proof] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof proof === "string" && proof.startsWith(PROOF_PREFIX)) out[id] = proof;
    }
    return out;
  } catch {
    return {};
  }
}

function write(store: Store): void {
  try {
    // Oldest first (object keys keep insertion order); drop from the front until it fits.
    const ids = Object.keys(store);
    let total = ids.reduce((sum, id) => sum + store[id].length, 0);
    while (ids.length > MAX_ENTRIES || total > MAX_TOTAL_CHARS) {
      const oldest = ids.shift();
      if (oldest === undefined) break;
      total -= store[oldest].length;
      delete store[oldest];
    }
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Storage unavailable — the result is still saved, just without a proof to attach later.
  }
}

export function savePendingProof(resultId: string, proof: string | null): void {
  if (!proof || !resultId) return;
  const store = read();
  delete store[resultId];
  store[resultId] = proof;
  write(store);
}

export function getPendingProof(resultId: string): string | null {
  return read()[resultId] ?? null;
}

export function dropPendingProofs(resultIds: string[]): void {
  if (resultIds.length === 0) return;
  const store = read();
  let changed = false;
  for (const id of resultIds) {
    if (id in store) {
      delete store[id];
      changed = true;
    }
  }
  if (changed) write(store);
}
