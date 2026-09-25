import type { Metadata } from "next";
import { ROADMAP_GROUPS } from "@/lib/roadmap";
import { ClockIcon } from "@/components/dashboard/icons";

export const metadata: Metadata = { title: "Roadmap" };

// Same list as /admin/roadmap (both read lib/roadmap.ts), presented to the
// user instead of the admin. Lives on its own page off the sidebar's
// "Resources" group rather than inline, same reasoning as the admin
// version: keeps the sidebar short no matter how long the plan gets, and
// every card here is informational, not a dead link.
export default function UserRoadmapPage() {
  return (
    <div>
      <div className="ud-page-header">
        <h1 className="ud-page-title">Roadmap</h1>
        <p className="ud-page-sub">
          What&apos;s coming next to TypeGenius. Each card moves into the sidebar as a real,
          working feature the moment it ships.
        </p>
      </div>

      {ROADMAP_GROUPS.map((group) => (
        <div key={group.label} className="ud-panel">
          <div className="ud-panel-header">
            <span className="ud-panel-title">{group.label}</span>
          </div>
          <div className="ud-roadmap-grid">
            {group.items.map((item) => (
              <div key={item.label} className="ud-roadmap-card" title={item.description}>
                <div className="ud-roadmap-card-top">
                  <ClockIcon aria-hidden />
                  <span className="ud-badge ud-badge-muted ud-soon-badge">Soon</span>
                </div>
                <div className="ud-roadmap-card-title">{item.label}</div>
                <p className="ud-roadmap-card-desc">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
