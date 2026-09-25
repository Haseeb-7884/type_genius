"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";
import { ThemeToggle } from "./theme-toggle";
import { AccountMenu } from "./account-menu";

export function Header() {
  // The home page ("/") is its own self-contained dark landing experience
  // with its own sticky nav baked in (see components/home/home-client.tsx),
  // so the shared light/dark-aware site header sits this one route out
  // rather than doubling up on navigation.
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 30,
        background: "var(--card)",
        borderBottom: "1px solid var(--line)",
        backdropFilter: "blur(14px)",
      }}
    >
      <div
        className="wrap"
        style={{
          height: 68,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 18,
        }}
      >
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            fontWeight: 900,
            fontSize: 20,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "linear-gradient(135deg,#2563eb,#7c3aed)",
              color: "#fff",
              display: "grid",
              placeItems: "center",
            }}
          >
            ⌨️
          </span>
          TypeGenius
        </Link>

        <nav
          aria-label="Primary"
          style={{
            display: "flex",
            gap: 4,
            overflowX: "auto",
            scrollbarWidth: "none",
          }}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="btn"
              style={{
                border: "none",
                background: "transparent",
                whiteSpace: "nowrap",
                fontSize: 13,
                padding: "8px 10px",
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* The dashboard shell (app/dashboard/**) renders its own topbar with
              no Header at all, so this is the only way back once a sidebar
              link (or any other in-page link) takes someone out of it onto a
              plain (site) page — mirrors the dashboard sidebar's own
              "Back to site" link, just pointed the other direction. Kept
              separate from the horizontally-scrolling NAV_ITEMS list above so
              it's never scrolled out of view. */}
          <Link
            href="/dashboard"
            className="btn"
            style={{ fontSize: 13, padding: "8px 12px", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}
            title="Back to your dashboard"
          >
            <span aria-hidden>📊</span> Dashboard
          </Link>
          <AccountMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
