"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/supabase/use-user";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { HELP_LINKS } from "@/lib/nav";
import { ChevronDownIcon, GridIcon, LogOutIcon, ShieldIcon } from "@/components/dashboard/icons";

interface AccountMenuProps {
  /** "header" = desktop top bar; "drawer" = pinned at the bottom of the mobile menu. */
  variant?: "header" | "drawer";
  /** Called when a link inside is used (the mobile drawer closes itself). */
  onNavigate?: () => void;
}

// Signed out: a single "Sign in" button. Signed in: a primary "Dashboard"
// button plus an avatar menu (Admin panel for admins, Settings / Guide /
// FAQ, Sign out) — the home for the three Help pages that no longer sit in
// the main navigation. Google sign-in stays disabled until the domain lands
// (see components/auth/google-button.tsx), so this stays honest either way.
export function AccountMenu({ variant = "header", onNavigate }: AccountMenuProps) {
  const router = useRouter();
  const { user, loading } = useUser();
  // A dedicated fetch rather than adding `role` to useUser() itself: the
  // other callers of that hook (account-section.tsx, auth-sync-provider.tsx)
  // never need it, so this keeps the extra query scoped to the one place
  // that does.
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // No setState for the signed-out case: isAdmin is only ever read in the
    // signed-in branch below, so a stale true is never rendered. The only
    // setState here is inside .then() (an external-system callback), which
    // is what react-hooks/set-state-in-effect allows.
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

  // Outside click + Escape close the avatar menu.
  useEffect(() => {
    if (!menuOpen) return;
    function handlePointer(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  if (!isSupabaseConfigured()) return null;
  // Reserve the same slot while resolving so nothing jumps once we know —
  // an invisible placeholder beats a layout shift.
  if (loading) {
    return <span className="tg-account-placeholder" aria-hidden />;
  }

  const block = variant === "drawer" ? " tg-btn-block" : "";

  if (!user) {
    return (
      <Link href="/login" className={`tg-btn tg-btn-secondary${block}`} onClick={onNavigate}>
        Sign in
      </Link>
    );
  }

  const name =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email ||
    "Account";
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  async function handleSignOut() {
    setMenuOpen(false);
    onNavigate?.();
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (variant === "drawer") {
    return (
      <div className="tg-account-drawer">
        <Link href="/dashboard" className="tg-btn tg-btn-primary tg-btn-block" onClick={onNavigate}>
          <GridIcon aria-hidden width={16} height={16} /> Dashboard
        </Link>
        <div className="tg-account-drawer-links">
          {HELP_LINKS.map((item) => (
            <Link key={item.href} href={item.href} onClick={onNavigate}>
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" onClick={onNavigate}>
              Admin panel
            </Link>
          )}
        </div>
        <button type="button" className="tg-btn tg-btn-secondary tg-btn-block" onClick={handleSignOut}>
          <LogOutIcon aria-hidden width={16} height={16} /> Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="tg-account" ref={rootRef}>
      <Link href="/dashboard" className="tg-btn tg-btn-primary">
        Dashboard
      </Link>
      <button
        type="button"
        className="tg-avatar-btn"
        aria-expanded={menuOpen}
        aria-haspopup="true"
        aria-label="Account menu"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span className="tg-avatar" aria-hidden>
          {initial}
        </span>
        <ChevronDownIcon aria-hidden width={14} height={14} className={`tg-chevron${menuOpen ? " is-open" : ""}`} />
      </button>
      {menuOpen && (
        <div className="tg-account-panel">
          <div className="tg-account-panel-name" title={name}>
            {name}
          </div>
          {isAdmin && (
            <Link href="/admin" className="tg-account-panel-link" onClick={() => setMenuOpen(false)}>
              <ShieldIcon aria-hidden width={16} height={16} /> Admin panel
            </Link>
          )}
          {HELP_LINKS.map((item) => {
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="tg-account-panel-link"
                onClick={() => setMenuOpen(false)}
              >
                <ItemIcon aria-hidden width={16} height={16} /> {item.label}
              </Link>
            );
          })}
          <button type="button" className="tg-account-panel-link" onClick={handleSignOut}>
            <LogOutIcon aria-hidden width={16} height={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
