"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AdminThemeSwitch } from "./admin-theme-switch";
import { ADMIN_NAV_GROUPS } from "./admin-nav";
import { MenuIcon, LogOutIcon, ExternalLinkIcon, PanelLeftIcon, SearchIcon, PulseIcon, FolderIcon } from "./icons";
import { AdminAccountMenu } from "./admin-account-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { SidebarProfile } from "@/components/account/sidebar-profile";
import { friendlyName } from "@/lib/account/avatar";

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  /** The admin's profile picture address (already checked), or null for initials. */
  adminAvatarUrl: string | null;
  children: ReactNode;
}

/**
 * The admin dashboard's app shell: sidebar + topbar, fixed to the
 * viewport (see .admin-shell in admin.css) so nothing about the page
 * itself scrolls — only .admin-content does, exactly like a normal
 * desktop dashboard app. Every current and future /admin/* page renders
 * inside {children} and only needs to worry about its own content.
 */
export function AdminShell({ adminName, adminEmail, adminAvatarUrl, children }: AdminShellProps) {
  // An account with no display name falls back to its email, which would show
  // the same address twice (name row + email row). Show the part before "@".
  const shownName = friendlyName(adminName);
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
          <SidebarProfile
            name={shownName}
            fallbackAvatar={adminAvatarUrl}
            profileHref="/admin/profile"
            profileActive={pathname.startsWith("/admin/profile")}
            collapsed={collapsed}
          />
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

          {/* Plain GET form: works without JS and lands on the Users list
              filtered by name or email. */}
          <form className="admin-search" action="/admin/users" method="get" role="search">
            <SearchIcon aria-hidden width={16} height={16} />
            <input type="search" name="q" placeholder="Search users by name or email" aria-label="Search users" />
          </form>

          <div className="admin-topbar-spacer" />

          <Link
            href="/admin/assets"
            className={`admin-topbar-link${pathname.startsWith("/admin/assets") ? " is-active" : ""}`}
            title="Asset Management: Cloudinary and Supabase"
            aria-current={pathname.startsWith("/admin/assets") ? "page" : undefined}
          >
            <FolderIcon aria-hidden width={16} height={16} />
            <span>Asset Management</span>
          </Link>
          <Link
            href="/admin/health"
            className={`admin-topbar-link${pathname.startsWith("/admin/health") ? " is-active" : ""}`}
            title="Site Health"
            aria-current={pathname.startsWith("/admin/health") ? "page" : undefined}
          >
            <PulseIcon aria-hidden width={16} height={16} />
            <span>Site Health</span>
          </Link>
          <Link href="/" className="admin-topbar-link admin-topbar-site" title="View the public site">
            <ExternalLinkIcon aria-hidden width={16} height={16} />
            <span>View site</span>
          </Link>

          <NotificationBell />

          <AdminThemeSwitch />

          <AdminAccountMenu
            name={shownName}
            email={adminEmail}
            avatarUrl={adminAvatarUrl}
            onSignOut={handleSignOut}
          />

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
