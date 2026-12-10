import Link from "next/link";
import { NAV_TABS, HELP_LINKS } from "@/lib/nav";
import { LEARN_LINKS } from "@/lib/seo-pages";

// Five link columns — the four main tabs plus Help — generated from the
// same NAV_TABS / HELP_LINKS data as the header menus, so a page added to
// the nav can't silently go missing from the footer. A plain server
// component: it no longer needs the pathname (the Home page now shows the
// shared header and footer like every other page).
export function Footer() {
  const columns = [
    ...NAV_TABS.map((tab) => ({
      key: tab.key,
      title: tab.label,
      links: tab.items.map((item) => ({ href: item.href, label: item.label })),
    })),
    {
      key: "help",
      title: "Help",
      links: [
        ...HELP_LINKS.filter((item) => item.href !== "/settings").map((item) => ({
          href: item.href,
          label: item.label,
        })),
        { href: "/settings", label: "Settings" },
      ],
    },
  ];

  return (
    <footer className="tg-footer">
      <div className="tg-footer-inner">
        <div className="tg-footer-grid">
          <div className="tg-footer-brand">
            <Link href="/" className="tg-logo">
              <span aria-hidden className="tg-logo-mark">
                &gt;_
              </span>
              TypeGenius
            </Link>
            <p>Test your typing speed, practice, play and compete. Free, no account needed.</p>
          </div>

          {columns.map((column) => (
            <nav key={column.key} aria-label={column.title}>
              <div className="tg-footer-title">{column.title}</div>
              <div className="tg-footer-links">
                {column.links.map((link) => (
                  <Link key={link.href} href={link.href} className="tg-footer-link">
                    {link.label}
                  </Link>
                ))}
              </div>
            </nav>
          ))}
        </div>

        <nav className="tg-footer-learn" aria-label="Typing guides and tools">
          <div className="tg-footer-title">Typing guides &amp; tools</div>
          <div className="tg-footer-links">
            {LEARN_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="tg-footer-link">
                {link.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="tg-footer-bottom">
          <span>© {new Date().getFullYear()} TypeGenius. All rights reserved.</span>
          <span>
            <Link href="/privacy" className="tg-footer-link">
              Privacy
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
