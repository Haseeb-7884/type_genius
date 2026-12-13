"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/use-user";
import { AuthInput } from "@/components/auth/auth-input";
import "./account.css";

const MIN_LENGTH = 6; // same rule as sign-up

/** Change password for the signed-in account. The current password is checked first. */
export function ChangePasswordForm() {
  const { user, loading } = useUser();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Accounts that only use a provider (such as Google) have no password to change here.
  const providers = (user?.app_metadata?.providers as string[] | undefined) ?? [];
  const hasPassword = !user || providers.length === 0 || providers.includes("email");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email) return;
    setError(null);
    setDone(false);

    if (next.length < MIN_LENGTH) return setError(`The new password must be at least ${MIN_LENGTH} characters.`);
    if (next !== confirm) return setError("The two new passwords don't match.");
    if (next === current) return setError("Choose a password different from the current one.");

    setBusy(true);
    const supabase = createClient();
    // Confirm it is really the owner: sign in again with the current password.
    const { error: checkError } = await supabase.auth.signInWithPassword({ email: user.email, password: current });
    if (checkError) {
      setBusy(false);
      setError("The current password is not correct.");
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: next });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setDone(true);
  }

  return (
    <section className="acct-card" id="password" aria-labelledby="acct-password-title">
      <h2 id="acct-password-title">Change password</h2>
      <p className="acct-card-sub">Enter your current password, then choose a new one.</p>

      {!loading && !hasPassword ? (
        <p className="acct-help">This account signs in with a provider, so there is no password to change here.</p>
      ) : (
        <form className="acct-form" onSubmit={handleSubmit}>
          <AuthInput
            id="acct-current-password"
            label="Current password"
            icon="lock"
            type="password"
            required
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
          <AuthInput
            id="acct-new-password"
            label="New password"
            icon="lock"
            type="password"
            required
            minLength={MIN_LENGTH}
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            hint={`At least ${MIN_LENGTH} characters.`}
          />
          <AuthInput
            id="acct-confirm-password"
            label="Confirm new password"
            icon="lock"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />

          {error && (
            <p className="acct-message is-error" role="alert">
              {error}
            </p>
          )}
          {done && (
            <p className="acct-message is-ok" role="status">
              Password updated. Use the new one next time you sign in.
            </p>
          )}

          <div className="acct-btn-row">
            <button type="submit" className="btn btn-primary" disabled={busy || loading || !user}>
              {busy ? "Updating…" : "Update password"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
