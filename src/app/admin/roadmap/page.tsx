import type { Metadata } from "next";
import { ADMIN_ROADMAP_GROUPS } from "@/components/admin/admin-nav";
import { ClockIcon } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Roadmap" };

// Lives on its own page (linked from the sidebar's "Resources" group)
// rather than inline in the sidebar itself — see admin-nav.ts's comment
// on ADMIN_NAV_GROUPS. That's what keeps the sidebar to 7 rows and never
// needing to scroll, no matter how long docs/PROJECT_PLAN.md's plan gets.
export default function AdminRoadmapPage() {
  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Roadmap</h1>
        <p className="admin-page-sub">
          The full plan from docs/PROJECT_PLAN.md. Each card moves into the sidebar as a real page
          the moment it ships — nothing here is a dead link.
        </p>
      </div>

      {ADMIN_ROADMAP_GROUPS.map((group) => (
        <div key={group.label} className="admin-panel">
          <div className="admin-panel-header">
            <span className="admin-panel-title">{group.label}</span>
          </div>
          <div className="admin-roadmap-grid">
            {group.items.map((item) => (
              <div key={item.label} className="admin-roadmap-card">
                <div className="admin-roadmap-card-top">
                  <ClockIcon aria-hidden />
                  <span className="admin-badge admin-badge-muted admin-soon-badge">Soon</span>
                </div>
                <div className="admin-roadmap-card-title">{item.label}</div>
                <p className="admin-roadmap-card-desc">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
