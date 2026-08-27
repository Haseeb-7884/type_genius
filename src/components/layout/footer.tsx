"use client";

import { usePathname } from "next/navigation";

// The home page has its own dark, self-contained footer baked in (see
// components/home/home-client.tsx) matching its landing-page visual system,
// so the shared site footer sits this one route out.
export function Footer() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <footer
      style={{
        borderTop: "1px solid var(--line)",
        marginTop: 60,
        padding: "28px 0",
      }}
    >
      <div
        className="wrap sub"
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          fontSize: 13,
        }}
      >
        <span>© {new Date().getFullYear()} TypeGenius</span>
        <span>Typing speed, practice, games, analytics and certification.</span>
      </div>
    </footer>
  );
}
