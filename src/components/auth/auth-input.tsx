"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";

type AuthIcon = "mail" | "lock" | "user";

interface AuthInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  id: string;
  label: string;
  icon: AuthIcon;
  /** Right-aligned content on the label row, e.g. a "Forgot password?" link. */
  labelAside?: ReactNode;
  /** Small helper line under the field. */
  hint?: string;
}

const ICON_PATHS: Record<AuthIcon, ReactNode> = {
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
};

function FieldIcon({ name }: { name: AuthIcon }) {
  return (
    <svg
      className="auth-control-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/**
 * One labelled form field for every auth screen: leading icon, theme-token
 * styling (.auth-input), and, for type="password", a show / hide button.
 * Everything else (value, onChange, autoComplete, required...) passes
 * straight through to the <input>, so each screen keeps owning its state.
 */
export function AuthInput({ id, label, icon, labelAside, hint, type = "text", ...rest }: AuthInputProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="auth-field">
      <div className="auth-label-row">
        <label className="auth-label" htmlFor={id}>
          {label}
        </label>
        {labelAside}
      </div>
      <div className="auth-control">
        <FieldIcon name={icon} />
        <input
          {...rest}
          id={id}
          type={isPassword && visible ? "text" : type}
          className={`auth-input${isPassword ? " has-toggle" : ""}`}
        />
        {isPassword && (
          <button
            type="button"
            className="auth-eye"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              {visible ? (
                <>
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                  <path d="M9.4 5.2A9.9 9.9 0 0 1 12 5c6 0 9.5 7 9.5 7a15.7 15.7 0 0 1-3.1 3.9M6.1 6.1A15.9 15.9 0 0 0 2.5 12S6 19 12 19a9.7 9.7 0 0 0 4.2-.9" />
                </>
              ) : (
                <>
                  <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              )}
            </svg>
          </button>
        )}
      </div>
      {hint && <span className="auth-hint">{hint}</span>}
    </div>
  );
}
