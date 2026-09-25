"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { GoogleButton } from "./google-button";
import { AuthLayout } from "./auth-layout";

interface LoginClientProps {
  /** Where requireAdmin() (lib/supabase/require-admin.ts) was trying to
   * send a signed-out visitor before it bounced them here — see
   * app/(auth)/login/page.tsx. */
  nextPath?: string;
}

export function LoginClient({ nextPath }: LoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError("Accounts aren't set up on this deployment yet.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setSubmitting(false);
      setError(signInError.message);
      return;
    }

    // Every signed-in user lands on their own dashboard (components/dashboard/
    // user-shell.tsx), not the public homepage — an admin's dashboard is the
    // /admin panel instead, checked fresh here (not cached anywhere
    // client-side) since role can only ever change server-side
    // (0003_admin_role.sql locks the column).
    let destination = nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard";
    if (data.user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      if (profile?.role === "admin") {
        destination = nextPath && nextPath.startsWith("/admin") ? nextPath : "/admin";
      }
    }
    setSubmitting(false);

    router.push(destination);
    router.refresh();
  }

  return (
    <AuthLayout
      eyebrow="SIGN IN"
      title="Welcome back"
      subtitle="Sign in to sync your results, custom tests and certificates across devices."
    >
      <GoogleButton />
      <div className="auth-divider">
        <div className="auth-divider-line" />
        <span className="auth-divider-label">or</span>
        <div className="auth-divider-line" />
      </div>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
        <div className="auth-field">
          <label className="auth-label" htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input"
          />
        </div>

        <div className="auth-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <label className="auth-label" htmlFor="login-password">Password</label>
            <Link href="/auth/forgot-password" className="sub" style={{ fontSize: 12 }}>
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
          />
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <p className="auth-footnote">
        No account yet? <Link href="/signup">Create one free</Link>
      </p>
      <p className="auth-footnote" style={{ marginTop: 6, fontSize: 12 }}>
        You can keep using TypeGenius fully signed out — accounts are only for cross-device sync.
      </p>
    </AuthLayout>
  );
}
