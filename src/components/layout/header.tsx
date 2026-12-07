"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_TABS, type NavTabKey } from "@/lib/nav";
import { ThemeToggle } from "./theme-toggle";
import { AccountMenu } from "./account-menu";
import { ChevronDownIcon, ChevronUpIcon, MenuIcon, CloseIcon } from "@/components/dashboard/icons";

/**
 * Site header — the approved Home redesign (docs/HOME_REDESIGN.md).
 *
 * Desktop (≥960px): logo, four tabs (Test · Practice · Play & Compete ·
 * Progress) that each open a short menu, then theme toggle + account on the
 * right. Below 960px: logo, theme toggle and a menu button; the menu is a
 * full-screen drawer with the same four groups as an accordion and the
 * account control pinned to the bottom. All breakpoint behaviour lives in
 * components/layout/site-chrome.css (inline styles can't express one).
 */
export function Header() {
  const pathname = usePathname();
  const [openTab, setOpenTab] = useState<NavTabKey | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accordion, setAccordion] = useState<NavTabKey | null>("practice");
  const navRef = useRef<HTMLElement | null>(null);

  // A route change closes whatever's open — otherwise a menu or the drawer
  // could trail the user onto the next page. A render-phase state adjustment
  // (React's documented "reset state when a prop changes" pattern) rather
  // than a useEffect, so it doesn't cause a commit-effect-recommit cascade.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpenTab(null);
    setDrawerOpen(false);
  }

  // Outside-click + Escape close an open desktop menu.
  useEffect(() => {
    if (!openTab) return;
    function handlePointer(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenTab(null);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenTab(null);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openTab]);

  // While the mobile drawer is open: lock page scroll and let Escape close it.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", handleKey);
    };
  }, [drawerOpen]);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const logo = (
    <Link href="/" className="tg-logo" onClick={() => setDrawerOpen(false)}>
      <span aria-hidden className="tg-logo-mark">
        &gt;_
      </span>
      TypeGenius
    </Link>
  );

  return (
    <>
      <header className="tg-header">
        <div className="tg-header-inner">
          {logo}

          <nav aria-label="Primary" className="tg-nav" ref={navRef}>
            {NAV_TABS.map((tab) => {
              const open = openTab === tab.key;
              const tabActive = tab.items.some((item) => isActive(item.href));
              return (
                <div key={tab.key} className="tg-nav-tab">
                  <button
                    type="button"
                    className={`tg-nav-trigger${tabActive ? " is-active" : ""}${open ? " is-open" : ""}`}
                    aria-expanded={open}
                    aria-controls={`tg-menu-${tab.key}`}
                    onClick={() => setOpenTab(open ? null : tab.key)}
                  >
                    {tab.label}
                    <ChevronDownIcon
                      aria-hidden
                      width={14}
                      height={14}
                      className={`tg-chevron${open ? " is-open" : ""}`}
                    />
                  </button>
                  {open && (
                    <div className="tg-menu" id={`tg-menu-${tab.key}`}>
                      {tab.items.map((item) => {
                        const ItemIcon = item.icon;
                        const active = isActive(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`tg-menu-item${active ? " is-active" : ""}`}
                            aria-current={active ? "page" : undefined}
                          >
                            <span className="tg-menu-icon" aria-hidden>
                              <ItemIcon width={18} height={18} />
                            </span>
                            <span className="tg-menu-text">
                              <span className="tg-menu-label">
                                {item.label}
                                {item.badge && <span className="tg-badge">{item.badge}</span>}
                              </span>
                              <span className="tg-menu-desc">{item.description}</span>
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="tg-header-actions">
            <ThemeToggle />
            <span className="tg-header-account">
              <AccountMenu variant="header" />
            </span>
            <button
              type="button"
              className="tg-icon-btn tg-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={drawerOpen}
            >
              <MenuIcon aria-hidden width={20} height={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Rendered beside the header, not inside it: the header's
          backdrop-filter would otherwise become the containing block for
          this position:fixed drawer and shrink it to the header's height. */}
      {drawerOpen && (
        <div className="tg-drawer" role="dialog" aria-modal="true" aria-label="Site menu">
          <div className="tg-drawer-head">
            {logo}
            <div className="tg-header-actions">
              <ThemeToggle />
              <button
                type="button"
                className="tg-icon-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <CloseIcon aria-hidden width={20} height={20} />
              </button>
            </div>
          </div>

          <div className="tg-drawer-body">
            {NAV_TABS.map((tab) => {
              const open = accordion === tab.key;
              return (
                <div key={tab.key} className="tg-acc">
                  <button
                    type="button"
                    className="tg-acc-trigger"
                    aria-expanded={open}
                    aria-controls={`tg-acc-${tab.key}`}
                    onClick={() => setAccordion(open ? null : tab.key)}
                  >
                    <span className="tg-acc-title">{tab.label}</span>
                    <span className="tg-acc-tagline">{tab.tagline}</span>
                    {open ? (
                      <ChevronUpIcon aria-hidden width={18} height={18} />
                    ) : (
                      <ChevronDownIcon aria-hidden width={18} height={18} />
                    )}
                  </button>
                  {open && (
                    <div className="tg-acc-panel" id={`tg-acc-${tab.key}`}>
                      {tab.items.map((item) => {
                        const ItemIcon = item.icon;
                        const active = isActive(item.href);
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`tg-menu-item${active ? " is-active" : ""}`}
                            aria-current={active ? "page" : undefined}
                            onClick={() => setDrawerOpen(false)}
                          >
                            <span className="tg-menu-icon" aria-hidden>
                              <ItemIcon width={18} height={18} />
                            </span>
                            <span className="tg-menu-text">
                              <span className="tg-menu-label">
                                {item.label}
                                {item.badge && <span className="tg-badge">{item.badge}</span>}
                              </span>
                              <span className="tg-menu-desc">{item.description}</span>
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="tg-drawer-foot">
            <AccountMenu variant="drawer" onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
