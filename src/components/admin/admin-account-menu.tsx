"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AccountAvatar } from "@/components/account/avatar";
import { ChevronDownIcon, KeyIcon, LogOutIcon, UserIcon } from "@/components/dashboard/icons";

interface AdminAccountMenuProps {
  name: string;
  email: string;
  avatarUrl: string | null;
  onSignOut: () => void;
}

/**
 * The account area of the admin top bar as a dropdown: Profile, Change
 * password and Logout. Opens on click, closes on Escape, on a click outside,
 * or when focus leaves it; arrow keys move between the entries.
 */
export function AdminAccountMenu({ name, email, avatarUrl, onSignOut }: AdminAccountMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, [open]);

  function items(): HTMLElement[] {
    return Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  }

  function focusItem(index: number) {
    const list = items();
    if (list.length === 0) return;
    list[(index + list.length) % list.length].focus();
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        // Wait for the menu to mount before moving focus into it.
        requestAnimationFrame(() => focusItem(event.key === "ArrowDown" ? 0 : -1));
        return;
      }
      const list = items();
      const at = list.indexOf(document.activeElement as HTMLElement);
      focusItem(event.key === "ArrowDown" ? at + 1 : at <= 0 ? -1 : at - 1);
    }
  }

  return (
    <div
      className="admin-account-menu"
      ref={rootRef}
      onKeyDown={handleKeyDown}
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`admin-account-trigger${open ? " is-open" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((o) => !o)}
      >
        <AccountAvatar name={name} size={34} fallbackUrl={avatarUrl} />
        <div className="admin-account-text">
          <span className="admin-account-name">{name}</span>
        </div>
        <ChevronDownIcon aria-hidden width={14} height={14} className="admin-account-chevron" />
      </button>

      {open && (
        <div className="admin-menu-panel" role="menu" aria-label="Account">
          <div className="admin-menu-head">
            <div className="admin-menu-head-name" title={name}>
              {name}
            </div>
            <div className="admin-menu-head-email" title={email}>
              {email}
            </div>
          </div>
          <Link href="/admin/profile" role="menuitem" className="admin-menu-item" onClick={() => setOpen(false)}>
            <UserIcon aria-hidden width={16} height={16} />
            Profile
          </Link>
          <Link
            href="/admin/profile#password"
            role="menuitem"
            className="admin-menu-item"
            onClick={() => setOpen(false)}
          >
            <KeyIcon aria-hidden width={16} height={16} />
            Change password
          </Link>
          <div className="admin-menu-sep" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="admin-menu-item is-danger"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            <LogOutIcon aria-hidden width={16} height={16} />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
