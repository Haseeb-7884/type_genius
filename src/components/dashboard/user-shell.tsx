"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/use-user";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { UserThemeSwitch } from "./user-theme-switch";
import { USER_NAV_GROUPS } from "./user-nav";
import { MenuIcon, LogOutIcon, ExternalLinkIcon, PanelLeftIcon, ShieldIcon } from "./icons";

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "G";
  if (trimmed.includes("@")) return trimmed.slice(0, 1).toUpperCase();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase();
}

/**
 * The user dashboard's app shell: sidebar + topbar, fixed to the viewport
 * exactly like components/admin/admin-shell.tsx, so /dashboard/** reads as
 * one cohesive dashboard app instead of another page inside the marketing
 * site's header/footer chrome (see app/dashboard/layout.tsx, which renders
 * outside the (site) route group for that reason).
 *
 * Unlike AdminShell this never gates on sign-in: guest mode is the
 * permanent default (see AGENTS.md / README "A note on this Next.js
 * version"... and repo-wide convention), so a signed-out visitor gets the
 * full shell and a "Sign In" call to action instead of a redirect, and the
 * Overview page underneath already knows how to render guest-only data.
 */
export function UserShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  // Desktop-only "compact rail" mode — same pattern (and a separate
  // localStorage key) as admin-shell.tsx's collapsed state, so collapsing
  // one dashboard never affects the other.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem("tg_user_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!user) return;
    let active = true;
    createClient()
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (active) setIsAdmin(data?.role === "admin");
      });
    return () => {
      active = false;
    };
  }, [user]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tg_user_sidebar_collapsed", next ? "1" : "0");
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

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    "Guest";

  return (
    <div className="ud-shell">
      <aside className={`ud-sidebar${sidebarOpen ? " is-open" : ""}${collapsed ? " is-collapsed" : ""}`}>
        <div className="ud-sidebar-brand">
          <span className="ud-sidebar-logo" aria-hidden>
            &gt;_
          </span>
          <div>
            <div className="ud-sidebar-title">TypeGenius</div>
            <div className="ud-sidebar-subtitle">Your Dashboard</div>
          </div>
        </div>

        <nav className="ud-nav" aria-label="Dashboard">
          {USER_NAV_GROUPS.map((group) => (
            <div key={group.label} className="ud-nav-group">
              <div className="ud-nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const active =
                  item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
                const ItemIcon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`ud-nav-link${active ? " is-active" : ""}`}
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

        <div className="ud-sidebar-footer">
          {isAdmin && (
            <Link href="/admin" className="ud-nav-link" title="Admin panel">
              <ShieldIcon aria-hidden />
              <span>Admin Panel</span>
            </Link>
          )}
          <Link href="/" className="ud-nav-link" title="Back to site">
            <ExternalLinkIcon aria-hidden />
            <span>Back to site</span>
          </Link>
        </div>
      </aside>

      <div className="ud-main">
        <header className="ud-topbar">
          <button
            type="button"
            className="ud-menu-btn"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            <MenuIcon aria-hidden />
          </button>

          <button
            type="button"
            className="ud-collapse-btn"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <PanelLeftIcon aria-hidden />
          </button>

          <div className="ud-topbar-spacer" />

          <UserThemeSwitch />

          {!isSupabaseConfigured() ? null : loading ? (
            <span style={{ width: 84, height: 32, display: "inline-block" }} aria-hidden />
          ) : !user ? (
            <Link href="/login?next=/dashboard" className="btn btn-primary" style={{ fontSize: 13, padding: "8px 14px" }}>
              Sign In
            </Link>
          ) : (
            <>
              <div className="ud-account">
                <span className="ud-avatar" aria-hidden>
                  {getInitials(displayName)}
                </span>
                <div className="ud-account-text">
                  <div className="ud-account-name">{displayName}</div>
                  <div className="ud-account-email">{user.email}</div>
                </div>
              </div>

              <button
                type="button"
                className="btn ud-signout-btn"
                onClick={handleSignOut}
                style={{ fontSize: 12, padding: "7px 10px" }}
              >
                <LogOutIcon aria-hidden />
                Sign Out
              </button>
            </>
          )}
        </header>

        <main className="ud-content">{children}</main>
      </div>

      {sidebarOpen && <div className="ud-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden />}
    </div>
  );
}
