"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/use-user";
import { optimizeImageUrl } from "@/lib/cloudinary/media";
import { AVATAR_ACCEPT, checkAvatar, getInitials, safeAvatarUrl } from "@/lib/account/avatar";
import { CameraIcon } from "@/components/dashboard/icons";
import "./account.css";

export interface AvatarStatus {
  kind: "error" | "ok";
  text: string;
}

/** Sends a picture to the server (which stores it in Cloudinary), then remembers its address on the account. Returns an error message, or null on success. */
async function uploadPhoto(file: File): Promise<string | null> {
  const problem = checkAvatar(file.type, file.size);
  if (problem) return problem;

  const body = new FormData();
  body.append("file", file);
  let res: Response;
  try {
    res = await fetch("/api/account/avatar", { method: "POST", body });
  } catch {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) return data.error ?? "Couldn't upload the picture.";

  const { error } = await createClient().auth.updateUser({ data: { avatar_url: data.url } });
  return error ? error.message : null;
}

/** Deletes the stored picture and forgets it on the account. Returns an error message, or null on success. */
export async function removePhoto(): Promise<string | null> {
  let res: Response;
  try {
    res = await fetch("/api/account/avatar", { method: "DELETE" });
  } catch {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return data.error ?? "Couldn't remove the picture.";
  }
  const { error } = await createClient().auth.updateUser({ data: { avatar_url: null } });
  return error ? error.message : null;
}

/** The signed-in member's picture address (or the server-supplied one until the session loads). */
export function useAvatarUrl(fallbackUrl?: string | null): string | null {
  const { user } = useUser();
  if (user) return safeAvatarUrl(user.user_metadata?.avatar_url);
  return safeAvatarUrl(fallbackUrl);
}

interface AccountAvatarProps {
  /** Used for the initials when there is no picture. */
  name: string;
  size?: number;
  /** Show the camera badge and let the member pick a new picture. */
  editable?: boolean;
  /** The server's copy of the picture address, shown until the browser's session loads. */
  fallbackUrl?: string | null;
  /** Success / failure messages from an upload. */
  onStatus?: (status: AvatarStatus | null) => void;
  /** Lets a separate "Upload photo" button open the same file picker. */
  pickRef?: MutableRefObject<(() => void) | null>;
  /** Notifies a parent that an upload is running. */
  onBusyChange?: (busy: boolean) => void;
}

export function AccountAvatar({
  name,
  size = 44,
  editable = false,
  fallbackUrl,
  onStatus,
  pickRef,
  onBusyChange,
}: AccountAvatarProps) {
  const router = useRouter();
  const url = useAvatarUrl(fallbackUrl);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!pickRef) return;
    pickRef.current = () => inputRef.current?.click();
    return () => {
      pickRef.current = null;
    };
  }, [pickRef]);

  async function handleFile(file: File) {
    onStatus?.(null);
    setBusy(true);
    onBusyChange?.(true);
    const error = await uploadPhoto(file);
    setBusy(false);
    onBusyChange?.(false);
    if (error) {
      onStatus?.({ kind: "error", text: error });
      return;
    }
    onStatus?.({ kind: "ok", text: "Photo updated." });
    router.refresh();
  }

  return (
    <div className="acct-avatar" style={{ ["--sz" as string]: `${size}px` }}>
      <span className="acct-avatar-face">
        {url ? (
          // A plain <img>: the picture is a small Cloudinary file that is already resized there.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={optimizeImageUrl(url, { width: Math.max(96, size * 2) })} alt="" width={size} height={size} />
        ) : (
          getInitials(name)
        )}
      </span>
      {busy && <span className="acct-avatar-busy" aria-hidden />}
      {editable && (
        <>
          <button
            type="button"
            className="acct-avatar-cam"
            aria-label="Upload a profile photo"
            title="Upload a profile photo"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <CameraIcon aria-hidden />
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={AVATAR_ACCEPT}
            hidden
            data-testid="avatar-file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = ""; // picking the same file again must still fire
              if (file) void handleFile(file);
            }}
          />
        </>
      )}
    </div>
  );
}
