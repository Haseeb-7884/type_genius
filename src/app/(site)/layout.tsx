import type { ReactNode } from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import "@/components/layout/site-chrome.css";

// The public site's chrome (sticky header + footer), wrapping every route
// except /admin. Split out of the true root layout (src/app/layout.tsx) so
// the admin dashboard can run its own full-height shell without carrying
// the marketing nav and footer along with it. A route group — the "(site)"
// folder name — so none of this changes any URL.
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
