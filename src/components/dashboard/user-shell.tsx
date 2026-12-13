"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/use-user";
import { friendlyName } from "@/lib/account/avatar";
import { UserThemeSwitch } from "./user-theme-switch";
import { USER_NAV_GROUPS } from "./user-nav";
import { AccountAvatar } from "@/components/account/avatar";
import { SidebarProfile } from "@/components/account/sidebar-profile";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { MenuIcon, LogOutIcon, ExternalLinkIcon, PanelLeftIcon, ShieldIcon, KeyIcon } from "./icons";

export interface UserShellInitial {
  name: string;
  email: string;
  avatarUrl: string | null;
}

/**
 * The member dashboard's app shell: sidebar + topbar, fixed to the viewport
 * exactly like components/admin/admin-shell.tsx, so /dashboard/** reads as
 * one cohesive dashboard app instead of another page inside the marketing
 * site's header/footer chrome (see app/dashboard/layout.tsx, which renders
 * outside the (site) route group for that reason).
 *
 * The dashboard is for registered members only. app/dashboard/layout.tsx and
 * src/proxy.ts already turn away anyone without a session on the server; the
 * redirect below covers a session that ends while the page is open (signing
 * out in another tab, an expired login).
 */
export function UserShell({ children, initial }: { children: ReactNode; initial: UserShellInitial }) {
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

  const signedOut = !loading && !user;
  // Set while the member is deliberately signing out, so the "session ended"
  // redirect below doesn't send them to the login page instead of the home page.
  const leaving = useRef(false);

  useEffect(() => {
    if (signedOut && !leaving.current) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [signedOut, router, pathname]);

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
    leaving.current = true;
    const { error } = await createClient().auth.signOut();
    if (error) {
      leaving.current = false;
      return;
    }
    router.replace("/");
    router.refresh();
  }

  // A signed-out visitor sees nothing of the dashboard while being sent to sign in.
  if (signedOut) return null;

  const fullName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    initial.name;
  const displayName = friendlyName(fullName);
  const email = user?.email ?? initial.email;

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
          <SidebarProfile
            name={displayName}
            fallbackAvatar={initial.avatarUrl}
            profileHref="/dashboard/profile"
            profileActive={pathname.startsWith("/dashboard/profile")}
            collapsed={collapsed}
          >
            {isAdmin && (
              <Link href="/admin" className="sbp-extra" title="Admin panel">
                <ShieldIcon aria-hidden width={16} height={16} />
                <span>Admin Panel</span>
              </Link>
            )}
          </SidebarProfile>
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

          <Link href="/" className="ud-topbar-link" title="View the public website">
            <ExternalLinkIcon aria-hidden width={16} height={16} />
            <span>View website</span>
          </Link>
          <Link
            href="/dashboard/profile#password"
            className="ud-topbar-link"
            title="Change password"
            aria-label="Change password"
          >
            <KeyIcon aria-hidden width={16} height={16} />
            <span>Change password</span>
          </Link>

          <NotificationBell />

          <UserThemeSwitch />

          <div className="ud-account">
            <AccountAvatar name={displayName} size={32} fallbackUrl={initial.avatarUrl} />
            <div className="ud-account-text">
              <div className="ud-account-name">{displayName}</div>
              <div className="ud-account-email">{email}</div>
            </div>
          </div>

          <button type="button" className="btn ud-signout-btn" onClick={handleSignOut} aria-label="Sign Out" title="Sign Out">
            <LogOutIcon aria-hidden />
            <span className="ud-signout-label">Sign Out</span>
          </button>
        </header>

        <main className="ud-content">{children}</main>
      </div>

      {sidebarOpen && <div className="ud-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden />}
    </div>
  );
}
