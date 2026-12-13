"use client";

import { useSyncExternalStore } from "react";
import { NO_TRACK_KEY } from "@/lib/tracking/client";

const EVENT = "tg-no-track";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function getSnapshot(): "on" | "off" {
  try {
    return window.localStorage.getItem(NO_TRACK_KEY) === "1" ? "on" : "off";
  } catch {
    return "off";
  }
}

/** Lets an admin keep their own visits out of the numbers, on this browser only. */
export function OwnVisitsToggle() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => "off" as const);
  const excluded = state === "on";

  function toggle() {
    try {
      if (excluded) window.localStorage.removeItem(NO_TRACK_KEY);
      else window.localStorage.setItem(NO_TRACK_KEY, "1");
    } catch {
      // storage blocked: nothing to change
    }
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <label className="an-own-visits">
      <input type="checkbox" checked={excluded} onChange={toggle} />
      <span>
        Don&apos;t count my own visits <span className="admin-muted">(this browser only)</span>
      </span>
    </label>
  );
}
