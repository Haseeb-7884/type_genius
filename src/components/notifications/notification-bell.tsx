"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BellIcon } from "@/components/dashboard/icons";
import "./notifications.css";

interface NotificationItem {
  id: string;
  title: string;
  text: string;
  href: string;
  at: string;
}

interface Payload {
  userId: string;
  scope: "admin" | "member";
  items: NotificationItem[];
}

const POLL_MS = 120_000;
const FIRST_VISIT_WINDOW_MS = 24 * 3600 * 1000;

function seenKey(userId: string) {
  return `tg_notifications_seen_${userId}`;
}

function readSeen(userId: string): number {
  try {
    const stored = Number(localStorage.getItem(seenKey(userId)));
    if (Number.isFinite(stored) && stored > 0) return stored;
  } catch {
    // Storage unavailable: fall through to the default.
  }
  // First visit on this browser: only the last day's events count as new.
  return Date.now() - FIRST_VISIT_WINDOW_MS;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - Date.parse(iso);
  if (!Number.isFinite(diff)) return "";
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/**
 * The bell in the admin and member top bars. Loads /api/notifications when
 * the page opens, every two minutes and when the tab regains focus. A
 * notification counts as unread when it is newer than the last time "Mark all
 * as read" was pressed (remembered in this browser, per account).
 */
export function NotificationBell() {
  const [data, setData] = useState<Payload | null>(null);
  const [failed, setFailed] = useState(false);
  const [seen, setSeen] = useState(0);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const payload = (await res.json()) as Payload;
      setData(payload);
      setSeen((current) => current || readSeen(payload.userId));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = data?.items ?? [];
  const unread = items.filter((i) => Date.parse(i.at) > seen).length;

  function markAllRead() {
    const newest = items.reduce((max, i) => Math.max(max, Date.parse(i.at) || 0), 0);
    const next = Math.max(newest, Date.now());
    setSeen(next);
    if (data) {
      try {
        localStorage.setItem(seenKey(data.userId), String(next));
      } catch {
        // Storage unavailable: the badge clears for this page view only.
      }
    }
  }

  return (
    <div className="ntf" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`ntf-btn${open ? " is-open" : ""}`}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Notifications"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void load();
        }}
      >
        <BellIcon aria-hidden width={18} height={18} />
        {unread > 0 && (
          <span className="ntf-badge" aria-hidden>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="ntf-panel" role="dialog" aria-label="Notifications">
          <div className="ntf-head">
            <h2 className="ntf-title">Notifications</h2>
            <button type="button" className="ntf-mark" onClick={markAllRead} disabled={unread === 0}>
              Mark all as read
            </button>
          </div>

          {failed && !data ? (
            <div className="ntf-empty">
              Couldn&apos;t load notifications.{" "}
              <button type="button" className="ntf-retry" onClick={() => void load()}>
                Try again
              </button>
            </div>
          ) : !data ? (
            <div className="ntf-empty">Loading…</div>
          ) : items.length === 0 ? (
            <div className="ntf-empty">You&apos;re all caught up. Nothing new right now.</div>
          ) : (
            <ul className="ntf-list">
              {items.map((item) => {
                const isNew = Date.parse(item.at) > seen;
                return (
                  <li key={item.id}>
                    <Link href={item.href} className={`ntf-item${isNew ? " is-new" : ""}`} onClick={() => setOpen(false)}>
                      <span className="ntf-dot" aria-hidden />
                      <span className="ntf-body">
                        <span className="ntf-item-title">
                          {item.title}
                          {isNew && <span className="ntf-sr"> (new)</span>}
                        </span>
                        <span className="ntf-text">{item.text}</span>
                        <span className="ntf-time">{timeAgo(item.at)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
