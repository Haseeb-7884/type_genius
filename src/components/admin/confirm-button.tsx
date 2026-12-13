"use client";

import type { ReactNode } from "react";
import { useConfirm } from "@/components/ui/confirm-dialog";

/**
 * A submit button that asks "are you sure?" first, in the site's own dialog
 * (not the browser's popup). Without JS it submits directly. Delete-style
 * buttons (class contains "danger") get the red confirm button.
 */
export function ConfirmButton({
  message,
  title,
  confirmLabel,
  tone,
  className,
  label,
  children,
}: {
  message: string;
  title?: string;
  confirmLabel?: string;
  tone?: "danger" | "default";
  className?: string;
  /** Accessible name and tooltip for icon-only buttons. */
  label?: string;
  children: ReactNode;
}) {
  const { confirm, dialog } = useConfirm();
  const dangerous = tone ? tone === "danger" : Boolean(className?.includes("danger"));

  return (
    <>
      <button
        type="submit"
        className={className}
        aria-label={label}
        title={label}
        onClick={(e) => {
          e.preventDefault();
          const button = e.currentTarget;
          const form = button.form;
          void confirm({
            title: title ?? (dangerous ? "Please confirm" : "Are you sure?"),
            message,
            confirmLabel: confirmLabel ?? (typeof children === "string" ? children : "Confirm"),
            tone: dangerous ? "danger" : "default",
          }).then((ok) => {
            if (ok && form) form.requestSubmit(button);
          });
        }}
      >
        {children}
      </button>
      {dialog}
    </>
  );
}
