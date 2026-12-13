"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { SITE_URL } from "@/lib/seo";
import { ExternalLinkIcon } from "./icons";
import { CalendarIcon, CopyIcon, LinkIcon, RefreshIcon, ShareIcon } from "./blog-icons";

export interface TodayPost {
  id: string;
  title: string;
  slug: string;
  publishedAt: string;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** The day of a timestamp in the browser's own time zone, as YYYY-MM-DD (what <input type="date"> uses). */
function localDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function subscribeNever() {
  return () => {};
}

function postUrl(slug: string) {
  return `${SITE_URL}/blog/${slug}`;
}

/**
 * "Today's Articles": what went live on a chosen day (default today, in the
 * browser's time zone), with one link that shares all of it. One article
 * shares its own address, several share the blog page.
 */
export function BlogToday({ posts }: { posts: TodayPost[] }) {
  const router = useRouter();
  // Today in the browser's own time zone. Empty on the server, so the page renders the same
  // HTML there and in the browser, then fills in the real day.
  const today = useSyncExternalStore(subscribeNever, () => localDay(new Date()), () => "");
  const [picked, setPicked] = useState("");
  const day = picked || today;
  const [copied, setCopied] = useState("");
  const [spin, setSpin] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const shown = day ? posts.filter((p) => localDay(new Date(p.publishedAt)) === day) : [];
  const shareUrl = shown.length === 1 ? postUrl(shown[0].slug) : `${SITE_URL}/blog`;
  const shareText =
    shown.length === 1
      ? shown[0].title
      : `New on TypeGenius:\n${shown.map((p) => `• ${p.title}`).join("\n")}`;
  const label = day && day !== today ? new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

  async function copy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
    } catch {
      setCopied("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(""), 1800);
  }

  function refresh() {
    setSpin(true);
    router.refresh();
    setTimeout(() => setSpin(false), 700);
  }

  const enc = encodeURIComponent;
  const links = [
    { name: "WhatsApp", href: `https://wa.me/?text=${enc(`${shareText}\n${shareUrl}`)}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(shareUrl)}` },
    { name: "X", href: `https://twitter.com/intent/tweet?text=${enc(shareText)}&url=${enc(shareUrl)}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(shareUrl)}` },
  ];

  return (
    <section className="blg-today" aria-label="Articles published on a day">
      <div className="blg-today-head">
        <span className="blg-today-icon">
          <CalendarIcon width={18} height={18} />
        </span>
        <h2 className="blg-today-title">{label ? `Articles on ${label}` : "Today's Articles"}</h2>
        <span className="blg-today-count">{day ? `${shown.length} published` : ""}</span>
        <div className="blg-today-tools">
          <input
            type="date"
            className="blg-date-input"
            value={day}
            max={today || undefined}
            onChange={(e) => setPicked(e.target.value)}
            aria-label="Choose a day"
          />
          <button type="button" className="blg-icon-btn" onClick={refresh} aria-label="Refresh" title="Refresh">
            <RefreshIcon width={16} height={16} className={spin ? "blg-spin" : undefined} />
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="blg-today-empty">{day ? "Nothing was published on this day." : "Loading…"}</p>
      ) : (
        <>
          <ul className="blg-today-list">
            {shown.map((p) => (
              <li key={p.id} className="blg-today-item">
                <span className="blg-today-item-title">{p.title}</span>
                <button type="button" className="blg-today-link" onClick={() => copy(p.id, postUrl(p.slug))}>
                  <LinkIcon width={13} height={13} />
                  {copied === p.id ? "Copied" : "Link"}
                </button>
              </li>
            ))}
          </ul>
          <div className="blg-share">
            <span className="blg-share-label">
              <ShareIcon width={14} height={14} />
              Share all in one link:
            </span>
            <button type="button" className="blg-share-btn is-primary" onClick={() => copy("all", shareUrl)} aria-live="polite">
              <CopyIcon width={14} height={14} />
              {copied === "all" ? "Copied" : copied === "failed" ? "Copy failed" : "Copy link"}
            </button>
            {links.map((l) => (
              <a key={l.name} className="blg-share-btn" href={l.href} target="_blank" rel="noopener noreferrer">
                {l.name}
              </a>
            ))}
            <a className="blg-share-open" href={shareUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLinkIcon width={14} height={14} />
              Open
            </a>
          </div>
        </>
      )}
    </section>
  );
}
