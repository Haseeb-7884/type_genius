"use client";

import { isProvisional, PROVISIONAL_GAMES, tierFor } from "@/lib/races/rating";

// One colour per tier (Bronze → Master). The badge text mixes this with the
// page text colour (see below) so it reads on the light and the dark theme.
const TIER_COLORS = ["#b4783c", "#64748b", "#b8860b", "#0f9d92", "#2563eb", "#9333ea"];

export function tierColor(rating: number): string {
  return TIER_COLORS[tierFor(rating).index];
}

interface RatingBadgeProps {
  rating: number;
  /** Rated races behind this rating; fewer than 10 shows a "?" (provisional). */
  games?: number;
  /** Show the tier name before the number. Off in tight spots like race lanes. */
  showTier?: boolean;
  size?: "sm" | "md";
}

export function RatingBadge({ rating, games, showTier = true, size = "sm" }: RatingBadgeProps) {
  const tier = tierFor(rating);
  const color = TIER_COLORS[tier.index];
  const provisional = games !== undefined && isProvisional(games);
  const label = `${tier.name} · ${rating} rating${
    provisional ? ` · provisional (${games} of ${PROVISIONAL_GAMES} rated races)` : ""
  }`;
  return (
    <span
      title={label}
      aria-label={label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: size === "md" ? "4px 12px" : "2px 8px",
        borderRadius: 999,
        border: `1px solid color-mix(in srgb, ${color} 40%, transparent)`,
        background: `color-mix(in srgb, ${color} 12%, transparent)`,
        // Mixed with the page text colour so the tier hue stays readable on
        // both themes (darker in light mode, lighter in dark mode).
        color: `color-mix(in srgb, ${color} 72%, var(--text))`,
        fontSize: size === "md" ? 14 : 12,
        fontWeight: 800,
        whiteSpace: "nowrap",
        lineHeight: 1.4,
      }}
    >
      {showTier && <span>{tier.name}</span>}
      <span>{rating}</span>
      {provisional && <span aria-hidden>?</span>}
    </span>
  );
}
