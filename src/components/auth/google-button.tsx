"use client";

// Shared placeholder across /login and /signup. Google OAuth needs a real
// domain registered as an authorized redirect URI in both Google Cloud
// Console and Supabase Auth. Rendered (not hidden) so the layout is already
// correct for when it flips on; just disabled until then.
export function GoogleButton() {
  return (
    <button
      type="button"
      className="tg-btn tg-btn-secondary tg-btn-block auth-google"
      disabled
      title="Coming soon"
    >
      <span aria-hidden style={{ fontWeight: 800 }}>
        G
      </span>{" "}
      Continue with Google
      <span className="pill" style={{ marginLeft: 6, fontSize: 12 }}>
        Soon
      </span>
    </button>
  );
}
