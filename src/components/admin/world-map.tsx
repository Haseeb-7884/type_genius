"use client";

import { useState } from "react";
import { WORLD_SHAPES, WORLD_VIEWBOX } from "@/lib/geo/world-map";

export interface MapCountry {
  code: string;
  name: string;
  visitors: number;
  share: number;
}

/**
 * Audience by country: every country is shaded by its visitors (square-root
 * scale, so one big country does not wash out the rest). Hover, focus or tap a
 * country to read its numbers. The table next to the map lists the same data,
 * including countries too small to draw.
 */
export function WorldMap({ countries }: { countries: MapCountry[] }) {
  const [active, setActive] = useState<string | null>(null);
  const byCode = new Map(countries.map((c) => [c.code, c]));
  const max = Math.max(1, ...countries.map((c) => c.visitors));
  const current = active ? byCode.get(active) : undefined;

  const top = countries
    .slice(0, 3)
    .map((c) => `${c.name} ${c.visitors}`)
    .join(", ");

  return (
    <div className="an-map">
      <div className="an-map-tip" aria-live="polite">
        {current ? (
          <>
            <strong>{current.name}</strong>
            <span>
              {current.visitors.toLocaleString()} {current.visitors === 1 ? "visitor" : "visitors"} · {Math.round(current.share * 100)}%
            </span>
          </>
        ) : (
          <span className="an-map-hint">{countries.length > 0 ? "Hover a country" : "No countries yet"}</span>
        )}
      </div>
      <svg
        viewBox={WORLD_VIEWBOX}
        role="img"
        aria-label={countries.length > 0 ? `World map of visitors by country. Top countries: ${top}.` : "World map of visitors by country. No visitors yet."}
        onMouseLeave={() => setActive(null)}
      >
        {WORLD_SHAPES.map((shape, i) => {
          const hit = shape.code ? byCode.get(shape.code) : undefined;
          const t = hit ? Math.sqrt(hit.visitors / max) : 0;
          return (
            <path
              key={`${shape.code}-${i}`}
              d={shape.d}
              className={`an-shape${hit ? " is-live" : ""}${active && active === shape.code ? " is-active" : ""}`}
              style={hit ? { fill: `color-mix(in srgb, var(--admin-c1) ${Math.round(22 + t * 70)}%, var(--admin-border-soft))` } : undefined}
              onMouseEnter={hit ? () => setActive(shape.code) : undefined}
              onClick={hit ? () => setActive(shape.code) : undefined}
              onFocus={hit ? () => setActive(shape.code) : undefined}
              tabIndex={hit ? 0 : undefined}
            >
              <title>{hit ? `${hit.name}: ${hit.visitors.toLocaleString()} visitors` : shape.name}</title>
            </path>
          );
        })}
      </svg>
      <div className="an-map-legend" aria-hidden>
        <span>Fewer visitors</span>
        <span className="an-map-scale" />
        <span>More</span>
      </div>
    </div>
  );
}
