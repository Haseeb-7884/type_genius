"use client";

// Shared placeholder across /login and /signup. Google OAuth needs a real
// domain registered as an authorized redirect URI in both Google Cloud
// Console and Supabase Auth — that happens right after the domain purchase,
// not before. Rendered (not hidden) so the layout is already correct for
// when it flips on; just disabled until then.
export function GoogleButton() {
  return (
    <button
      type="button"
      className="btn"
      disabled
      title="Coming soon — arrives once the domain is connected"
      style={{ width: "100%", height: 41, justifyContent: "center", opacity: 0.55, cursor: "not-allowed" }}
    >
      <span aria-hidden style={{ fontWeight: 800 }}>G</span> Continue with Google
      <span className="pill" style={{ marginLeft: 6, fontSize: 10 }}>Soon</span>
    </button>
  );
}
