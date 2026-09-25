"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, NAV_GROUP_LABELS, type NavGroupKey } from "@/lib/nav";
import { ThemeToggle } from "./theme-toggle";
import { AccountMenu } from "./account-menu";
import { GridIcon, ChevronDownIcon, MenuIcon, CloseIcon } from "@/components/dashboard/icons";

const GROUP_ORDER: NavGroupKey[] = ["practice", "compete", "resources"];

/**
 * Site header — a real two-layout component, not one flex row trying to be
 * both. Above 960px it's "Typing Test" standalone plus three click-to-open
 * dropdown menus (Practice / Compete & Track / Resources), so 12 nav items
 * never have to fit on one line as plain text. Below 960px the dropdowns
 * disappear entirely and a hamburger opens an off-canvas drawer — the same
 * fixed-panel + translateX + backdrop pattern as the user dashboard's own
 * sidebar (see dashboard/user-shell.tsx + dashboard.css), so both "slide
 * out" experiences on the site behave identically. All of the actual
 * responsive behavior lives in CSS (@media rules in globals.css) rather
 * than inline styles, since inline styles can't express a breakpoint.
 */
export function Header() {
  const pathname = usePathname();
  const [openGroup, setOpenGroup] = useState<NavGroupKey | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  // A route change closes whatever's open — otherwise a dropdown or the
  // drawer could trail the user onto the next page. Done as a render-phase
  // state adjustment (React's documented "reset state when a prop changes"
  // pattern) rather than a useEffect, so it doesn't cause the extra
  // commit-then-effect-then-recommit cascade a setState-in-effect would.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpenGroup(null);
    setDrawerOpen(false);
  }

  // Outside-click + Escape close an open dropdown, the standard menu
  // pattern: without it a click anywhere else on the page leaves the
  // panel floating over unrelated content.
  useEffect(() => {
    if (!openGroup) return;
    function handlePointer(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenGroup(null);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openGroup]);

  // Lock page scroll while the mobile drawer is open — marketing pages here
  // are often much taller than the viewport, unlike the dashboard shell.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  // The home page ("/") is its own self-contained dark landing experience
  // with its own sticky nav baked in (see components/home/home-client.tsx),
  // so the shared light/dark-aware site header sits this one route out
  // rather than doubling up on navigation.
  if (pathname === "/") return null;

  const typingTest = NAV_ITEMS.find((item) => item.href === "/test")!;
  const TypingTestIcon = typingTest.icon;

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="site-header">
      <div className="wrap site-header-inner">
        <Link href="/" className="site-header-logo">
          <span aria-hidden className="site-header-logo-mark">
            &gt;_
          </span>
          TypeGenius
        </Link>

        <nav aria-label="Primary" className="site-header-nav" ref={navRef}>
          <Link
            href={typingTest.href}
            aria-current={isActive(typingTest.href) ? "page" : undefined}
            className={`site-header-link${isActive(typingTest.href) ? " is-active" : ""}`}
          >
            {typingTest.label}
          </Link>

          {GROUP_ORDER.map((group) => {
            const items = NAV_ITEMS.filter((item) => item.group === group && item.href !== "/test");
            const groupActive = items.some((item) => isActive(item.href));
            const open = openGroup === group;
            return (
              <div key={group} className="site-header-dropdown">
                <button
                  type="button"
                  className={`site-header-link site-header-dropdown-trigger${groupActive ? " is-active" : ""}`}
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={() => setOpenGroup(open ? null : group)}
                >
                  {NAV_GROUP_LABELS[group]}
                  <ChevronDownIcon
                    aria-hidden
                    width={14}
                    height={14}
                    className={`site-header-chevron${open ? " is-open" : ""}`}
                  />
                </button>
                {open && (
                  <div className="site-header-dropdown-panel" role="menu">
                    {items.map((item) => {
                      const ItemIcon = item.icon;
                      const active = isActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          className={`site-header-dropdown-link${active ? " is-active" : ""}`}
                          aria-current={active ? "page" : undefined}
                        >
                          <ItemIcon aria-hidden />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="site-header-actions">
          {/* The dashboard shell (app/dashboard/**) renders its own topbar
              with no Header at all, so this is the only way back once a
              sidebar link (or any other in-page link) takes someone out of
              it onto a plain (site) page — mirrors the dashboard sidebar's
              own "Back to site" link, just pointed the other direction. */}
          <Link href="/dashboard" className="btn site-header-dashboard-btn" title="Back to your dashboard">
            <GridIcon width={15} height={15} /> Dashboard
          </Link>
          <AccountMenu />
          <ThemeToggle />
        </div>

        <button
          type="button"
          className="site-header-menu-btn"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
        >
          <MenuIcon aria-hidden />
        </button>
      </div>

      {/* Mobile off-canvas drawer — mirrors dashboard/user-shell.tsx's own
          sidebar drawer pattern (fixed panel, translateX transform, a
          backdrop scrim) so both "slide-out nav" experiences on the site
          feel like the same product. Rendered at every width but only ever
          reachable below 960px, where the trigger button above becomes
          visible (see globals.css). */}
      <div
        className={`site-header-drawer${drawerOpen ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
      >
        <div className="site-header-drawer-head">
          <Link href="/" className="site-header-logo" onClick={() => setDrawerOpen(false)}>
            <span aria-hidden className="site-header-logo-mark">
              &gt;_
            </span>
            TypeGenius
          </Link>
          <button
            type="button"
            className="site-header-drawer-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          >
            <CloseIcon aria-hidden />
          </button>
        </div>

        <div className="site-header-drawer-body">
          <Link
            href={typingTest.href}
            className={`site-header-drawer-link is-featured${isActive(typingTest.href) ? " is-active" : ""}`}
            onClick={() => setDrawerOpen(false)}
            aria-current={isActive(typingTest.href) ? "page" : undefined}
          >
            <TypingTestIcon aria-hidden />
            {typingTest.label}
          </Link>

          {GROUP_ORDER.map((group) => (
            <div key={group} className="site-header-drawer-section">
              <div className="site-header-drawer-section-title">{NAV_GROUP_LABELS[group]}</div>
              {NAV_ITEMS.filter((item) => item.group === group && item.href !== "/test").map((item) => {
                const ItemIcon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`site-header-drawer-link${active ? " is-active" : ""}`}
                    onClick={() => setDrawerOpen(false)}
                    aria-current={active ? "page" : undefined}
                  >
                    <ItemIcon aria-hidden />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}

          <div className="site-header-drawer-section">
            <Link href="/dashboard" className="site-header-drawer-link" onClick={() => setDrawerOpen(false)}>
              <GridIcon aria-hidden />
              Dashboard
            </Link>
          </div>
        </div>

        <div className="site-header-drawer-footer">
          <AccountMenu />
          <ThemeToggle />
        </div>
      </div>

      {drawerOpen && (
        <div className="site-header-drawer-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden />
      )}
    </header>
  );
}
