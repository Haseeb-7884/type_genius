"use client";

import { useEffect } from "react";

// Motion layer for the Home page. Renders nothing: it only adds classes to
// the server-rendered sections (see home.css), so the page ships no extra
// markup or client state, and everything is plain transform/opacity work the
// browser runs on the compositor. What it does:
//  1. Scroll reveal: elements that start BELOW the fold fade/slide in once as
//     they scroll into view (anything already visible is never hidden, so
//     there is no flash). One IntersectionObserver, each target is
//     unobserved after it plays.
//  2. Pauses the looping decorations (hero float, drifting glow, keycaps,
//     caret, pulses) whenever their section is off screen.
//  3. Counts the hero preview numbers up.
// With prefers-reduced-motion the whole component does nothing and the CSS
// disables the remaining animations.

const REVEAL_SELECTOR = [
  ".hm-section-head",
  ".hm-split > *",
  ".hm-four-card",
  ".hm-progress-grid > *",
  ".hm-final-inner > *",
  ".hm-features li",
  ".hm-board-list li",
  ".hm-weak-group",
  ".hm-next-drill",
  ".hm-checks li",
  ".hm-chips span",
].join(",");

export function HomeMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hm-root");
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const cleanups: Array<() => void> = [];

    // 2 · Loop pausing: mark sections that are on screen.
    const live = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.classList.toggle("is-live", entry.isIntersecting);
      },
      { rootMargin: "80px 0px" },
    );
    const sections = root.querySelectorAll(".hm-hero, .hm-section, .hm-final");
    sections.forEach((el) => live.observe(el));
    cleanups.push(() => {
      live.disconnect();
      sections.forEach((el) => el.classList.remove("is-live"));
    });

    // 1 · Scroll reveal (below-the-fold targets only).
    const viewportH = window.innerHeight;
    const pending = Array.from(root.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)).filter(
      (el) => !el.closest(".hm-hero") && el.getBoundingClientRect().top > viewportH * 0.92,
    );
    const settle = (event: TransitionEvent) => {
      const el = event.currentTarget as HTMLElement;
      // Ignore the hide transition that plays when .hm-reveal is first added;
      // only the reveal itself (.is-in present) counts as "done".
      if (event.target !== el || event.propertyName !== "transform") return;
      if (!el.classList.contains("is-in")) return;
      // Done: drop the reveal classes so hover transforms work normally.
      el.classList.remove("hm-reveal", "is-in");
      el.style.removeProperty("--d");
      el.removeEventListener("transitionend", settle);
    };
    pending.forEach((el) => {
      const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
      const index = Math.max(0, siblings.indexOf(el));
      el.style.setProperty("--d", `${Math.min(index, 6) * 70}ms`);
      el.classList.add("hm-reveal");
      el.addEventListener("transitionend", settle);
    });
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          // Persistent flag (the reveal classes are removed once settled) for
          // effects that must keep playing, e.g. the chart line drawing in.
          (entry.target as HTMLElement).dataset.inview = "1";
          reveal.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    pending.forEach((el) => reveal.observe(el));
    cleanups.push(() => {
      reveal.disconnect();
      pending.forEach((el) => {
        el.classList.remove("hm-reveal", "is-in");
        delete el.dataset.inview;
        el.style.removeProperty("--d");
        el.removeEventListener("transitionend", settle);
      });
    });

    // 3 · Count-up for the hero preview numbers.
    root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix ?? "";
      if (!Number.isFinite(target)) return;
      const finalText = el.textContent ?? `${target}${suffix}`;
      let frame = 0;
      el.textContent = `0${suffix}`;
      const start = window.setTimeout(() => {
        const t0 = performance.now();
        const duration = 1100;
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = `${Math.round(target * eased)}${suffix}`;
          if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      }, 900);
      cleanups.push(() => {
        window.clearTimeout(start);
        cancelAnimationFrame(frame);
        el.textContent = finalText;
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
