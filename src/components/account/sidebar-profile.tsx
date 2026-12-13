"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ExternalLinkIcon, PenIcon } from "@/components/dashboard/icons";
import { AccountAvatar, type AvatarStatus } from "./avatar";
import "./account.css";

interface SidebarProfileProps {
  name: string;
  /** Picture address the server already knows (shown until the browser session loads). */
  fallbackAvatar?: string | null;
  /** Where "Edit profile" leads. */
  profileHref: string;
  /** Highlights nothing today; reserved so the active page can be marked. */
  profileActive?: boolean;
  /** Collapsed "rail" mode: only the round photo and icon buttons. */
  collapsed?: boolean;
  /** Extra rows above "Back to site" (e.g. the Admin panel link in the member dashboard). */
  children?: ReactNode;
}

/**
 * The highlighted block that closes both sidebars: the member's round photo
 * (with a camera badge to upload a new one right here), their name with an
 * "Edit profile" link underneath, and a bright "Back to site" button.
 */
export function SidebarProfile({
  name,
  fallbackAvatar,
  profileHref,
  profileActive,
  collapsed = false,
  children,
}: SidebarProfileProps) {
  const [status, setStatus] = useState<AvatarStatus | null>(null);

  return (
    <div className={`sbp${collapsed ? " is-collapsed" : ""}`}>
      <div className="sbp-card">
        {collapsed ? (
          <Link href={profileHref} className="sbp-avatar-link" aria-label="Edit profile" title="Edit profile">
            <AccountAvatar name={name} size={38} fallbackUrl={fallbackAvatar} />
          </Link>
        ) : (
          <AccountAvatar name={name} size={46} editable fallbackUrl={fallbackAvatar} onStatus={setStatus} />
        )}
        <div className="sbp-text">
          <div className="sbp-name" title={name}>
            {name}
          </div>
          <Link href={profileHref} className="sbp-edit" aria-current={profileActive ? "page" : undefined}>
            <PenIcon aria-hidden width={12} height={12} />
            Edit profile
          </Link>
        </div>
      </div>

      {status?.kind === "error" && (
        <p className="sbp-status" role="alert">
          {status.text}
        </p>
      )}

      {children}

      <Link href="/" className="sbp-back" title="Back to site">
        <ExternalLinkIcon aria-hidden width={15} height={15} />
        <span>Back to site</span>
      </Link>
    </div>
  );
}
