"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, NAV_GROUP_LABELS, type NavGroupKey } from "@/lib/nav";

// The home page has its own dark, self-contained footer baked in (see
// components/home/home-client.tsx) matching its landing-page visual system,
// so the shared site footer sits this one route out.

// Columns are derived straight from NAV_ITEMS's own `group` field — the
// same three groups the header's dropdown menus use (see NAV_GROUP_LABELS
// in lib/nav.ts) — instead of a second hand-kept list, so a page added to
// the nav can't silently go missing from the footer, and the footer never
// drifts out of sync with the header's own grouping.
const GROUP_ORDER: NavGroupKey[] = ["practice", "compete", "resources"];

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <footer className="site-footer">
      <div className="wrap site-footer-grid">
        <div className="site-footer-brand">
          <Link href="/" className="site-footer-logo">
            <span aria-hidden className="site-footer-logo-mark">
              &gt;_
            </span>
            TypeGenius
          </Link>
          <p className="sub site-footer-tagline">
            A free typing test, practice drills, arcade games and certification — no account required.
          </p>
        </div>

        {GROUP_ORDER.map((group) => (
          <div key={group}>
            <div className="site-footer-col-title">{NAV_GROUP_LABELS[group]}</div>
            <div className="site-footer-links">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => (
                <Link key={item.href} href={item.href} className="sub site-footer-link">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="site-footer-bottom-border">
        <div className="wrap sub site-footer-bottom">
          <span>© {new Date().getFullYear()} TypeGenius. All rights reserved.</span>
          <span>Typing speed, practice, games, analytics and certification.</span>
        </div>
      </div>
    </footer>
  );
}
