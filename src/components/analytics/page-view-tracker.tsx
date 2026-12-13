"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { sendPageview } from "@/lib/tracking/client";

/**
 * Counts one page view per route (first-party, cookieless; see
 * lib/tracking/client.ts). Renders nothing. The referrer and ?utm_source are
 * only sent for the first page of a visit; later clicks inside the site are
 * recorded as internal navigation.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const first = useRef(true);
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === last.current) return;
    last.current = pathname;
    const firstLoad = first.current;
    first.current = false;
    sendPageview(pathname, firstLoad);
  }, [pathname]);

  return null;
}
