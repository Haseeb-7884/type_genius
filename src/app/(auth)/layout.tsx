import type { ReactNode } from "react";

// Auth pages (login, signup, forgot/update password) run their own
// full-height, non-scrolling shell — components/auth/auth-layout.tsx's
// .auth-shell fills the viewport exactly (position: fixed; inset: 0;)
// the same way admin/layout.tsx's AdminShell does for /admin. Both need
// the public site's Header/Footer chrome kept out entirely: on top of
// that chrome, the page would run taller than 100vh and force a page
// scrollbar, which is exactly what this route group avoids.
export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
