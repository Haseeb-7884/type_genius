"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AdminThemeSwitch } from "./admin-theme-switch";
import { ADMIN_NAV_GROUPS } from "./admin-nav";
import { MenuIcon, LogOutIcon, ExternalLinkIcon, PanelLeftIcon } from "./icons";
import type { UserRole } from "@/lib/types";

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  adminRole: UserRole;
  children: ReactNode;
}

// 'admin' is the only elevated role that exists today, and per how this
// account is actually used (the one account that manages the whole
// platform) "Super Admin" is the honest label for it — not "Admin", which
// would undersell it. Revisit this map once a real admin/superadmin tier
// split lands (see require-admin.ts's AdminContext comment) so a plain
// admin doesn't also read as "Super Admin".
const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Super Admin",
  user: "User",
};

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "A";
  if (trimmed.includes("@")) return trimmed.slice(0, 1).toUpperCase();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase();
}

/**
 * The admin dashboard's app shell: sidebar + topbar, fixed to the
 * viewport (see .admin-shell in admin.css) so nothing about the page
 * itself scrolls — only .admin-content does, exactly like a normal
 * desktop dashboard app. Every current and future /admin/* page renders
 * inside {children} and only needs to worry about its own content.
 */
export function AdminShell({ adminName, adminEmail, adminRole, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Desktop-only "compact rail" mode (icons only, no labels) — separate
  // from sidebarOpen, which is the mobile off-canvas drawer. Persisted so
  // it survives a reload. Lazy initializer (not a mount effect) reading
  // localStorage directly, same pattern components/layout/theme-provider.tsx
  // uses for tg_theme — a set-state-in-effect would cascade an extra
  // render, and this is a one-time "was it collapsed last time" read.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem("tg_admin_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tg_admin_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // Storage unavailable — the toggle still works for this session.
      }
      return next;
    });
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${sidebarOpen ? " is-open" : ""}${collapsed ? " is-collapsed" : ""}`}>
        <div className="admin-sidebar-brand">
          <span className="admin-sidebar-logo" aria-hidden>
            &gt;_
          </span>
          <div>
            <div className="admin-sidebar-title">TypeGenius</div>
            <div className="admin-sidebar-subtitle">Admin Panel</div>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Admin">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label} className="admin-nav-group">
              <div className="admin-nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const active =
                  item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                const ItemIcon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`admin-nav-link${active ? " is-active" : ""}`}
                    onClick={() => setSidebarOpen(false)}
                    aria-current={active ? "page" : undefined}
                    title={item.label}
                  >
                    <ItemIcon aria-hidden />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <Link href="/" className="admin-nav-link" title="Back to site">
            <ExternalLinkIcon aria-hidden />
            <span>Back to site</span>
          </Link>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-btn"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            <MenuIcon aria-hidden />
          </button>

          <button
            type="button"
            className="admin-collapse-btn"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <PanelLeftIcon aria-hidden />
          </button>

          <div className="admin-topbar-spacer" />

          <AdminThemeSwitch />

          <div className="admin-account">
            <span className="admin-avatar" aria-hidden>
              {getInitials(adminName)}
            </span>
            <div className="admin-account-text">
              <div className="admin-account-name-row">
                <span className="admin-account-name">{adminName}</span>
                <span className="admin-badge admin-role-badge">{ROLE_LABELS[adminRole]}</span>
              </div>
              <div className="admin-account-email">{adminEmail}</div>
            </div>
          </div>

          <button
            type="button"
            className="btn admin-signout-btn"
            onClick={handleSignOut}
            style={{ fontSize: 12, padding: "7px 10px" }}
          >
            <LogOutIcon aria-hidden />
            Sign Out
          </button>
        </header>

        <main className="admin-content">{children}</main>
      </div>

      {sidebarOpen && (
        <div className="admin-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden />
      )}
    </div>
  );
}
