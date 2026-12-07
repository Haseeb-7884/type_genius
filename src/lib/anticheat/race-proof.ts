import { ProofRecorder } from "./proof";

// A race's keystroke log has to outlive the typing box: the box is gone by the
// time the race is scored, but the result still needs its proof. So the
// recorder lives here, outside React, keyed by race id — RaceTyper writes to
// it, and recordRace() takes the finished log when the result is saved.

const recorders = new Map<string, ProofRecorder>();

/** The recorder for this race (created on first use). Any other race's log is dropped. */
export function raceRecorder(raceId: string): ProofRecorder {
  for (const id of recorders.keys()) if (id !== raceId) recorders.delete(id);
  let recorder = recorders.get(raceId);
  if (!recorder) {
    recorder = new ProofRecorder();
    recorders.set(raceId, recorder);
  }
  return recorder;
}

/** The encoded log for a finished race, or null; the log is discarded either way. */
export function takeRaceProof(raceId: string): string | null {
  const recorder = recorders.get(raceId);
  recorders.delete(raceId);
  return recorder ? recorder.encode() : null;
}
