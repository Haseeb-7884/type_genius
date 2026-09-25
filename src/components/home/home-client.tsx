"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

// ─── Data ───────────────────────────────────────────────────────────────────
// Every number and claim here is real: it mirrors lib/nav.ts, lib/games/catalog.ts
// and lib/types.ts (CERTIFICATE_WPM_THRESHOLD). No invented user counts or
// rankings — this app is guest-only with no backend leaderboard yet, and the
// rest of the site is careful about that (see the Leaderboard/FAQ pages), so
// the home page stays honest too.

const DEMO_SENTENCE = "The quick brown fox jumps over the lazy dog near the riverbank.";

const STATS = [
  { label: "Arcade Games", value: 21, suffix: "" },
  { label: "Practice Passages", value: 34, suffix: "" },
  { label: "WPM to Certify", value: 40, suffix: "+" },
  { label: "Free, No Signup", value: 100, suffix: "%" },
];

const GAMES = [
  {
    key: "word-rush",
    title: "Word Rush",
    blurb: "Type a stream of words against the clock before time runs out.",
    tag: "Speed",
    color: "#7c3aed",
  },
  {
    key: "letter-rain",
    title: "Letter Rain",
    blurb: "Letters fall from the top — type them before they hit the ground.",
    tag: "Reflex",
    color: "#22d3ee",
  },
  {
    key: "math-sprint",
    title: "Math Sprint",
    blurb: "Solve quick arithmetic problems as fast as you can.",
    tag: "Math",
    color: "#2563eb",
  },
  {
    key: "memory-matrix",
    title: "Memory Matrix",
    blurb: "Memorize a short word sequence, then type it back from memory.",
    tag: "Memory",
    color: "#b4822d",
  },
] as const;

const NAV_LINKS: { href: string; label: string }[] = [
  { href: "/practice", label: "Practice" },
  { href: "/games", label: "Games" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/certificates", label: "Certificates" },
];

// ─── Hooks ──────────────────────────────────────────────────────────────────

function useIntersection(ref: React.RefObject<Element | null>, threshold = 0.15) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, threshold]);
  return visible;
}

function useCountUp(target: number, active: boolean, duration = 2000) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setCount(Math.floor(eased * target));
      if (p < 1) frame = requestAnimationFrame(tick);
      else setCount(target);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target, duration]);
  return count;
}

// ─── Scroll-reveal wrapper ──────────────────────────────────────────────────

function Reveal({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useIntersection(ref);
  return (
    <div
      ref={ref}
      style={{
        ...style,
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(40px)",
        transition: `opacity 0.7s ease-out ${delay}ms, transform 0.7s ease-out ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// ─── Live typing widget (hero) ──────────────────────────────────────────────
// A genuinely typable showcase, not a screenshot: click it and type. It
// auto-plays a looping demo when idle. It doesn't save results — the real,
// full-featured test (with saved history) lives at /test.

function TypingWidget({ compact = false }: { compact?: boolean }) {
  const sentence = DEMO_SENTENCE;
  const [typed, setTyped] = useState("");
  const [active, setActive] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [autoPos, setAutoPos] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Indirection so the interval/timeout callbacks below can restart the loop
  // without referencing `startAutoType` before its own declaration finishes
  // (a direct self-reference inside useCallback trips the React Compiler's
  // "accessed before declared" check).
  const startAutoTypeRef = useRef<() => void>(() => {});

  const startAutoType = useCallback(() => {
    setTyped("");
    setAutoPos(0);
    setWpm(0);
    setAccuracy(100);
    let pos = 0;
    autoRef.current = setInterval(() => {
      pos++;
      setTyped(sentence.slice(0, pos));
      setAutoPos(pos);
      setWpm(Math.min(Math.floor(60 + pos * 1.2), 118));
      setAccuracy(pos > 10 ? 97 + Math.floor(Math.random() * 3) : 100);
      if (pos >= sentence.length) {
        if (autoRef.current) clearInterval(autoRef.current);
        idleRef.current = setTimeout(() => startAutoTypeRef.current(), 2000);
      }
    }, 80);
  }, [sentence]);

  useEffect(() => {
    startAutoTypeRef.current = startAutoType;
  }, [startAutoType]);

  useEffect(() => {
    idleRef.current = setTimeout(() => startAutoTypeRef.current(), 1200);
    return () => {
      if (autoRef.current) clearInterval(autoRef.current);
      if (idleRef.current) clearTimeout(idleRef.current);
    };
  }, []);

  function handleFocus() {
    if (autoRef.current) clearInterval(autoRef.current);
    if (idleRef.current) clearTimeout(idleRef.current);
    setActive(true);
    setTyped("");
    setWpm(0);
    setAccuracy(100);
    setStartTime(null);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    const effectiveStart = startTime ?? Date.now();
    if (!startTime) setStartTime(effectiveStart);
    setTyped(val);
    const elapsedMin = (Date.now() - effectiveStart) / 60000;
    const words = val.trim().split(/\s+/).filter(Boolean).length;
    setWpm(elapsedMin > 0.001 ? Math.round(words / elapsedMin) : 0);
    let correct = 0;
    for (let i = 0; i < val.length; i++) if (val[i] === sentence[i]) correct++;
    setAccuracy(val.length > 0 ? Math.round((correct / val.length) * 100) : 100);
    if (val.length >= sentence.length) {
      setActive(false);
      idleRef.current = setTimeout(() => startAutoTypeRef.current(), 3000);
    }
  }

  const displayLen = active ? typed.length : autoPos;

  if (compact) {
    return (
      <div className="hp-glass-strong" style={{ borderRadius: 20, padding: 16, width: 260 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <span className="hp-pulse-glow" style={{ width: 8, height: 8, borderRadius: "50%", background: "#22d3ee" }} />
          <span className="mono" style={{ fontSize: 11, color: "#22d3ee", fontWeight: 700 }}>LIVE</span>
          <span className="mono" style={{ marginLeft: "auto", fontSize: 11, color: "#93a3bd" }}>{wpm} WPM</span>
        </div>
        <div className="mono" style={{ fontSize: 11, color: "#64748b", lineHeight: 1.6, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
          {sentence.slice(0, 40)}…
        </div>
        <div style={{ marginTop: 8, height: 4, background: "#1e293b", borderRadius: 999, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${(displayLen / sentence.length) * 100}%`,
              background: "linear-gradient(90deg, #2563eb, #22d3ee)",
              transition: "width 0.1s ease",
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="hp-glass-strong"
      style={{ borderRadius: 20, padding: 28, width: "100%", maxWidth: 720, margin: "0 auto", cursor: "text" }}
      onClick={() => inputRef.current?.focus()}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 20 }}>
        <div style={{ textAlign: "center" }}>
          <div className="mono" style={{ fontSize: 30, fontWeight: 900, color: "#22d3ee" }}>{wpm}</div>
          <div style={{ fontSize: 11, color: "#93a3bd", fontWeight: 700, letterSpacing: "0.08em" }}>WPM</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div className="mono" style={{ fontSize: 30, fontWeight: 900, color: "#a78bfa" }}>{accuracy}%</div>
          <div style={{ fontSize: 11, color: "#93a3bd", fontWeight: 700, letterSpacing: "0.08em" }}>ACC</div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          {!active ? (
            <span className="mono" style={{ fontSize: 12, color: "#64748b" }}>click to start typing ↓</span>
          ) : (
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="hp-pulse-glow" style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ade80" }} />
              <span className="mono" style={{ fontSize: 12, color: "#4ade80", fontWeight: 700 }}>ACTIVE</span>
            </span>
          )}
        </div>
      </div>

      <div className="mono" style={{ position: "relative", fontSize: 19, lineHeight: 1.8, letterSpacing: "0.01em", userSelect: "none", marginBottom: 16 }}>
        {sentence.split("").map((char, i) => {
          let color = "rgba(255,255,255,0.25)";
          if (i < displayLen) color = typed[i] === char ? "#22d3ee" : "#ef4444";
          return (
            <span key={i} style={{ position: "relative", color }}>
              {i === displayLen && (
                <span
                  className="hp-caret-blink"
                  style={{ position: "absolute", left: 0, top: 0, width: 2, height: "1.2em", background: "#22d3ee", boxShadow: "0 0 8px #22d3ee" }}
                />
              )}
              {char}
            </span>
          );
        })}
      </div>

      <div style={{ height: 6, background: "#1e293b", borderRadius: 999, overflow: "hidden" }}>
        <div
          style={{
            height: "100%",
            width: `${(displayLen / sentence.length) * 100}%`,
            background: "linear-gradient(90deg, #2563eb, #7c3aed, #22d3ee)",
            boxShadow: "0 0 10px rgba(34,211,238,0.5)",
            transition: "width 0.1s ease",
          }}
        />
      </div>

      <input
        ref={inputRef}
        value={typed}
        onChange={handleChange}
        onFocus={handleFocus}
        aria-label="Try the typing test"
        style={{ position: "absolute", opacity: 0, pointerEvents: "none", width: 1, height: 1 }}
      />
    </div>
  );
}

// ─── Stat card ──────────────────────────────────────────────────────────────

function StatCard({ stat, active, delay }: { stat: (typeof STATS)[number]; active: boolean; delay: number }) {
  const count = useCountUp(stat.value, active, 1400);
  return (
    <div className="hp-glass hp-card-hover" style={{ borderRadius: 20, padding: 22, textAlign: "center", flex: 1, minWidth: 140, transitionDelay: `${delay}ms` }}>
      <div className="mono" style={{ fontSize: 32, fontWeight: 900, color: "#22d3ee" }}>{count}{stat.suffix}</div>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#93a3bd", letterSpacing: "0.05em", textTransform: "uppercase", marginTop: 4 }}>
        {stat.label}
      </div>
    </div>
  );
}

// ─── Game previews (hover-triggered) ───────────────────────────────────────

function LetterRainPreview({ active }: { active: boolean }) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const cols = [15, 35, 55, 75];
  return (
    <div style={{ position: "relative", width: "100%", height: 130, background: "#0f172a", borderRadius: 12, overflow: "hidden" }}>
      {active &&
        cols.map((left, i) => (
          <div
            key={i}
            className="mono"
            style={{
              position: "absolute",
              left: `${left}%`,
              top: 0,
              fontWeight: 900,
              fontSize: 18,
              color: "#22d3ee",
              textShadow: "0 0 10px #22d3ee",
              animation: `hp-falling-letter ${1.5 + i * 0.4}s ease-in ${i * 0.3}s infinite`,
            }}
          >
            {letters[(i * 7) % 26]}
          </div>
        ))}
      <div style={{ position: "absolute", bottom: 10, left: "50%", transform: "translateX(-50%)", fontSize: 10 }} className="mono">
        <span style={{ color: "#22d3ee", opacity: 0.6 }}>CATCH THEM ALL</span>
      </div>
    </div>
  );
}

function WordRushPreview({ active }: { active: boolean }) {
  const words = ["SPEED", "TYPE", "RUSH", "BLAZE", "FAST"];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setIdx((p) => (p + 1) % words.length), 800);
    return () => clearInterval(t);
  }, [active, words.length]);

  return (
    <div style={{ width: "100%", height: 130, background: "#0f172a", borderRadius: 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
      {active ? (
        <div className="mono" style={{ fontSize: 24, fontWeight: 900, color: "#fff", animation: "hp-word-flash 0.8s ease-in-out infinite", textShadow: "0 0 20px #7c3aed" }}>
          {words[idx]}
        </div>
      ) : (
        <div className="mono" style={{ fontSize: 24, fontWeight: 900, color: "#fff", opacity: 0.3 }}>READY?</div>
      )}
      <div style={{ display: "flex", gap: 4 }}>
        {[1, 2, 3, 4, 5].map((s) => (
          <div key={s} style={{ width: 22, height: 5, borderRadius: 999, background: s <= 3 ? "#7c3aed" : "rgba(255,255,255,0.1)" }} />
        ))}
      </div>
    </div>
  );
}

function MathSprintPreview({ active }: { active: boolean }) {
  const problems = ["7 + 8", "12 × 3", "9 - 4"];
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setIdx((p) => (p + 1) % problems.length), 900);
    return () => clearInterval(t);
  }, [active, problems.length]);
  return (
    <div style={{ width: "100%", height: 130, background: "#0b1220", borderRadius: 12, padding: 12 }} className="mono">
      <div style={{ display: "flex", gap: 5, marginBottom: 10 }}>
        {["#ef4444", "#f59e0b", "#22c55e"].map((c) => (
          <div key={c} style={{ width: 8, height: 8, borderRadius: "50%", background: c }} />
        ))}
      </div>
      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 10 }}>{"// math sprint"}</div>
      <div style={{ textAlign: "center", fontSize: 22, fontWeight: 900, color: active ? "#2563eb" : "rgba(255,255,255,0.25)" }}>
        {problems[idx]} = ?
      </div>
    </div>
  );
}

function MemoryMatrixPreview({ active }: { active: boolean }) {
  return (
    <div
      style={{
        width: "100%",
        height: 130,
        borderRadius: 12,
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        background: "radial-gradient(ellipse at center, rgba(180,130,45,0.15) 0%, #0b1220 70%)",
      }}
    >
      {active && (
        <div
          style={{ position: "absolute", inset: 0, borderRadius: 12, background: "rgba(180,130,45,0.06)", animation: "hp-radar-ping 2s ease-out infinite" }}
        />
      )}
      <div className="mono" style={{ fontSize: 15, fontWeight: 800, color: "#f0c060", letterSpacing: "0.06em" }}>
        RECALL THE SEQUENCE
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              width: 4,
              borderRadius: 999,
              background: "#b4822d",
              opacity: 0.8,
              height: active ? 14 + i * 6 : 8,
              transition: `height 0.5s ease ${i * 0.1}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

const GAME_PREVIEWS: Record<string, React.FC<{ active: boolean }>> = {
  "letter-rain": LetterRainPreview,
  "word-rush": WordRushPreview,
  "math-sprint": MathSprintPreview,
  "memory-matrix": MemoryMatrixPreview,
};

function GameCard({ game, index }: { game: (typeof GAMES)[number]; index: number }) {
  const [hovered, setHovered] = useState(false);
  const Preview = GAME_PREVIEWS[game.key];

  return (
    <Reveal delay={index * 100}>
      <Link
        href={`/games/${game.key}`}
        className="hp-glass hp-card-hover"
        style={{ display: "block", borderRadius: 20, overflow: "hidden" }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          {["#ef4444", "#f59e0b", "#22c55e"].map((c) => (
            <div key={c} style={{ width: 7, height: 7, borderRadius: "50%", background: c }} />
          ))}
          <div className="mono" style={{ margin: "0 auto", fontSize: 11, color: "#475569" }}>/games/{game.key}</div>
        </div>

        <div style={{ padding: 12 }}>
          <Preview key={String(hovered)} active={hovered} />
        </div>

        <div style={{ padding: "0 16px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#fff" }}>{game.title}</h3>
            <span
              className="mono"
              style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: `${game.color}22`, color: game.color, border: `1px solid ${game.color}44` }}
            >
              {game.tag}
            </span>
          </div>
          <p style={{ fontSize: 12, color: "#93a3bd", margin: "0 0 12px", lineHeight: 1.6 }}>{game.blurb}</p>
          <span
            style={{
              display: "block",
              textAlign: "center",
              padding: "9px 0",
              borderRadius: 12,
              fontSize: 13,
              fontWeight: 800,
              color: "#fff",
              background: `linear-gradient(135deg, ${game.color}cc, ${game.color}88)`,
              boxShadow: hovered ? `0 0 20px ${game.color}66` : "none",
              transition: "box-shadow 0.2s ease",
            }}
          >
            ▶ Play Now
          </span>
        </div>
      </Link>
    </Reveal>
  );
}

// ─── Certificate showcase ───────────────────────────────────────────────────

function CertificateCard() {
  return (
    <div style={{ position: "relative", maxWidth: 440, margin: "0 auto" }}>
      <div
        className="hp-tilt-anim"
        style={{
          borderRadius: 20,
          padding: 32,
          textAlign: "center",
          background: "linear-gradient(135deg, rgba(30,20,5,0.95), rgba(50,35,10,0.9))",
          border: "1px solid rgba(180,130,45,0.4)",
          boxShadow: "0 0 60px rgba(180,130,45,0.15), 0 0 120px rgba(180,130,45,0.08)",
        }}
      >
        <div style={{ fontSize: 42, marginBottom: 8 }}>🏆</div>
        <div className="mono" style={{ fontSize: 11, letterSpacing: "0.15em", color: "#b4822d", marginBottom: 8 }}>
          CERTIFICATE OF PROFICIENCY
        </div>
        <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", marginBottom: 4 }}>Your Name Here</div>
        <div style={{ fontSize: 13, color: "#93a3bd", marginBottom: 14 }}>has achieved</div>
        <div className="hp-text-gradient-gold mono" style={{ fontSize: 34, fontWeight: 900, marginBottom: 4 }}>62 WPM</div>
        <div style={{ fontSize: 13, color: "#93a3bd", marginBottom: 16 }}>98% accuracy · 55 net WPM</div>

        <div style={{ display: "flex", justifyContent: "center", gap: 22, paddingTop: 16, borderTop: "1px solid rgba(180,130,45,0.25)" }}>
          {[
            { label: "Threshold", value: "40+ WPM" },
            { label: "Format", value: "PDF" },
            { label: "Signup", value: "None" },
          ].map((s) => (
            <div key={s.label} style={{ textAlign: "center" }}>
              <div className="mono" style={{ fontWeight: 800, color: "#f0c060", fontSize: 13 }}>{s.value}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Floating key particles (CTA background) ───────────────────────────────

function KeyParticles() {
  const keys = ["A", "S", "D", "F", "J", "K", "L", "W", "E", "R", "T", "Y", "U", "I", "O", "P"];
  // Starts empty on purpose: Math.random() in a lazy initializer runs once
  // on the server and once more on the client, giving each side different
  // positions/timings for the exact same DOM nodes — a hydration mismatch
  // (the red "didn't match" console error), even though the letters
  // themselves lined up. An empty first render is identical on the server
  // and the client, so there's nothing to mismatch; the mount effect below
  // fills in the real randomized positions a moment later, which is
  // imperceptible for a purely decorative background animation.
  const [particles, setParticles] = useState<
    { key: string; left: number; delay: number; duration: number }[]
  >([]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setParticles(
        Array.from({ length: 18 }, (_, i) => ({
          key: keys[i % keys.length],
          left: Math.round(Math.random() * 1000) / 10,
          delay: Math.round(Math.random() * 400) / 100,
          duration: 3 + Math.round(Math.random() * 300) / 100,
        }))
      );
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }} aria-hidden>
      {particles.map((p, i) => (
        <div
          key={i}
          className="mono"
          style={{
            position: "absolute",
            left: `${p.left}%`,
            bottom: 0,
            fontWeight: 700,
            fontSize: "1rem",
            color: "rgba(34,211,238,0.6)",
            opacity: 0,
            textShadow: "0 0 10px rgba(34,211,238,0.6)",
            animation: `hp-float-up ${p.duration}s ease-out ${p.delay}s infinite`,
          }}
        >
          {p.key}
        </div>
      ))}
    </div>
  );
}

// ─── Sticky nav ─────────────────────────────────────────────────────────────

function HomeNav({ scrolled }: { scrolled: boolean }) {
  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 40,
        transition: "all 0.3s ease",
        background: scrolled ? "rgba(11,18,32,0.85)" : "transparent",
        backdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(255,255,255,0.06)" : "none",
      }}
    >
      <div className="wrap" style={{ height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            aria-hidden
            style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg,#2563eb,#7c3aed)", color: "#fff", display: "grid", placeItems: "center", fontFamily: "var(--font-mono)", fontWeight: 800, fontSize: 13, letterSpacing: "-0.06em" }}
          >
            &gt;_
          </span>
          <span style={{ fontWeight: 900, fontSize: 17, color: "#fff", letterSpacing: "-0.01em" }}>
            Type<span className="hp-text-gradient">Genius</span>
          </span>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: 26 }} className="hp-nav-links">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} style={{ fontSize: 13, fontWeight: 700, color: "#93a3bd" }}>
              {l.label}
            </Link>
          ))}
        </div>

        <Link href="/test" className="hp-btn-primary" style={{ padding: "9px 18px", borderRadius: 10, fontSize: 13, fontWeight: 800, textDecoration: "none" }}>
          Start Typing
        </Link>
      </div>
    </nav>
  );
}

// ─── Hero ───────────────────────────────────────────────────────────────────

function HeroSection({ onScrollPast }: { onScrollPast: (past: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => onScrollPast(!entry.isIntersecting), { threshold: 0.1 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [onScrollPast]);

  return (
    <section ref={ref} className="hp-hero-bg" style={{ position: "relative", minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingTop: 64, overflow: "hidden" }}>
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.2,
          backgroundImage:
            "linear-gradient(rgba(37,99,235,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.15) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
      <div aria-hidden style={{ position: "absolute", top: 100, left: -150, width: 380, height: 380, borderRadius: "50%", background: "radial-gradient(circle, rgba(37,99,235,0.2) 0%, transparent 70%)", filter: "blur(40px)" }} />
      <div aria-hidden style={{ position: "absolute", bottom: 60, right: -150, width: 380, height: 380, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,58,237,0.2) 0%, transparent 70%)", filter: "blur(40px)" }} />

      <div className="wrap" style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
        <div className="hp-slide-up-anim mono" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "7px 16px", borderRadius: 999, fontSize: 12, fontWeight: 700, marginBottom: 24, background: "rgba(34,211,238,0.1)", border: "1px solid rgba(34,211,238,0.3)", color: "#22d3ee" }}>
          <span className="hp-pulse-glow" style={{ width: 6, height: 6, borderRadius: "50%", background: "#22d3ee" }} />
          FREE FOREVER · NO ADS · NO SIGNUP
        </div>

        <h1 className="hp-slide-up-anim" style={{ fontSize: "clamp(2.4rem, 7vw, 5rem)", fontWeight: 900, lineHeight: 1.05, marginBottom: 16, animationDelay: "80ms" }}>
          <span style={{ color: "#fff" }}>Free Typing Test.</span>
          <br />
          <span className="hp-text-gradient">Type Faster, Game Harder.</span>
        </h1>

        <p className="hp-slide-up-anim" style={{ color: "#93a3bd", fontSize: 18, maxWidth: 560, margin: "0 auto 32px", fontWeight: 500, animationDelay: "160ms" }}>
          A free typing test and typing practice platform — live WPM &amp; accuracy, structured lessons, arcade typing games, a real progress dashboard and shareable certificates. No account needed.
        </p>

        <div className="hp-slide-up-anim" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginBottom: 48, animationDelay: "240ms" }}>
          <Link href="/test" className="hp-btn-primary" style={{ padding: "14px 30px", borderRadius: 12, fontSize: 15, fontWeight: 800, textDecoration: "none" }}>
            ▶ Start Typing Free
          </Link>
          <a href="#arcade" style={{ padding: "14px 30px", borderRadius: 12, fontSize: 15, fontWeight: 800, color: "#e2e8f0", textDecoration: "none", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)" }}>
            Explore Games
          </a>
        </div>

        <div className="hp-slide-up-anim" style={{ animationDelay: "320ms" }}>
          <TypingWidget />
        </div>

        <div style={{ marginTop: 40, opacity: 0.4 }}>
          <div className="mono" style={{ fontSize: 11, color: "#93a3bd", letterSpacing: "0.2em", marginBottom: 6 }}>SCROLL</div>
          <div style={{ width: 1, height: 30, margin: "0 auto", background: "linear-gradient(to bottom, rgba(34,211,238,0.8), transparent)" }} />
        </div>
      </div>
    </section>
  );
}

// ─── Main export ────────────────────────────────────────────────────────────

export function HomeClient() {
  const [scrolled, setScrolled] = useState(false);
  const [heroPast, setHeroPast] = useState(false);
  const [year] = useState(() => new Date().getFullYear());
  const statsRef = useRef<HTMLDivElement>(null);
  const statsVisible = useIntersection(statsRef);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 40);
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="hp-root">
      <HomeNav scrolled={scrolled} />
      <HeroSection onScrollPast={setHeroPast} />

      <div
        className="hp-floating-widget"
        style={{
          opacity: heroPast ? 1 : 0,
          transform: heroPast ? "scale(1) translateY(0)" : "scale(0.8) translateY(20px)",
          pointerEvents: heroPast ? "auto" : "none",
        }}
      >
        <TypingWidget compact />
      </div>

      {/* Stats */}
      <section style={{ padding: "56px 0", borderTop: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.01)" }}>
        <div className="wrap" ref={statsRef} style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {STATS.map((stat, i) => (
            <StatCard key={stat.label} stat={stat} active={statsVisible} delay={i * 120} />
          ))}
        </div>
      </section>

      {/* Games — real, playable, right here */}
      <section id="arcade" style={{ padding: "88px 0" }}>
        <div className="wrap">
          <Reveal style={{ textAlign: "center", marginBottom: 44 }}>
            <div className="mono" style={{ display: "inline-block", fontSize: 11, fontWeight: 700, padding: "5px 14px", borderRadius: 999, marginBottom: 16, background: "rgba(124,58,237,0.15)", color: "#a78bfa", border: "1px solid rgba(124,58,237,0.3)" }}>
              ARCADE
            </div>
            <h2 style={{ color: "#fff", fontSize: "clamp(1.9rem, 5vw, 3rem)", marginBottom: 12 }}>
              Play a game. <span className="hp-text-gradient">Build real speed.</span>
            </h2>
            <p style={{ color: "#93a3bd", maxWidth: 520, margin: "0 auto", fontWeight: 500 }}>
              Hover any card for a live preview — click Play Now to jump straight into that game.
            </p>
          </Reveal>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 20 }}>
            {GAMES.map((game, i) => (
              <GameCard key={game.key} game={game} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Certificate showcase */}
      <section style={{ padding: "88px 0", background: "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(30,20,5,0.4) 0%, transparent 70%)" }}>
        <div className="wrap" style={{ display: "grid", gridTemplateColumns: "1fr", gap: 48, alignItems: "center" }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 48, alignItems: "center" }} className="hp-cert-grid">
            <Reveal>
              <div className="mono" style={{ display: "inline-block", fontSize: 11, fontWeight: 700, padding: "5px 14px", borderRadius: 999, marginBottom: 16, background: "rgba(180,130,45,0.15)", color: "#f0c060", border: "1px solid rgba(180,130,45,0.3)" }}>
                CERTIFICATES
              </div>
              <h2 style={{ color: "#fff", fontSize: "clamp(1.7rem, 4vw, 2.7rem)", lineHeight: 1.15, marginBottom: 16 }}>
                Reach 40+ WPM.<br />
                <span className="hp-text-gradient-gold">Download proof of it.</span>
              </h2>
              <p style={{ color: "#93a3bd", marginBottom: 24, lineHeight: 1.7, fontWeight: 500 }}>
                Every test that clears the threshold can generate a real, downloadable certificate PDF —
                right in your browser, with a verification code, no account required.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: "0 0 28px", display: "grid", gap: 10 }}>
                {["Instant PDF download", "Unique verification code", "No sign-up, ever"].map((t) => (
                  <li key={t} style={{ display: "flex", alignItems: "center", gap: 10, color: "#cbd5e1", fontWeight: 600, fontSize: 14 }}>
                    <span style={{ color: "#f0c060" }}>✓</span> {t}
                  </li>
                ))}
              </ul>
              <Link
                href="/certificates"
                style={{ display: "inline-block", padding: "12px 26px", borderRadius: 12, fontSize: 14, fontWeight: 800, color: "#fff", textDecoration: "none", background: "linear-gradient(135deg, #b4822d, #f0c060)" }}
              >
                View Certificates
              </Link>
            </Reveal>

            <Reveal delay={150}>
              <CertificateCard />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section
        style={{
          position: "relative",
          padding: "110px 0",
          textAlign: "center",
          overflow: "hidden",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          background: "linear-gradient(135deg, rgba(37,99,235,0.15) 0%, rgba(124,58,237,0.2) 50%, rgba(34,211,238,0.1) 100%)",
        }}
      >
        <KeyParticles />
        <div className="wrap" style={{ position: "relative", zIndex: 1, maxWidth: 640, margin: "0 auto" }}>
          <Reveal>
            <h2 style={{ color: "#fff", fontSize: "clamp(2rem, 6vw, 3.8rem)", lineHeight: 1.15, marginBottom: 16 }}>
              Ready to Become a<br />
              <span className="hp-text-gradient">Typing Legend?</span>
            </h2>
            <p style={{ color: "#93a3bd", fontSize: 17, marginBottom: 36, fontWeight: 500 }}>
              No signup required — click below and start typing in seconds.
            </p>
            <Link href="/test" className="hp-btn-primary" style={{ display: "inline-block", padding: "16px 36px", borderRadius: 14, fontSize: 17, fontWeight: 900, textDecoration: "none" }}>
              ▶ Start Typing — It&apos;s Free
            </Link>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 20, marginTop: 32, fontSize: 13, fontWeight: 700 }}>
              {["✓ No signup required", "✓ No ads, ever", "✓ Your progress, saved locally"].map((t) => (
                <span key={t} style={{ color: "#22d3ee" }}>{t}</span>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: "40px 0", borderTop: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.3)" }}>
        <div className="wrap" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span aria-hidden style={{ width: 26, height: 26, borderRadius: 7, background: "linear-gradient(135deg,#2563eb,#7c3aed)", color: "#fff", display: "grid", placeItems: "center", fontFamily: "var(--font-mono)", fontWeight: 800, fontSize: 11, letterSpacing: "-0.06em" }}>&gt;_</span>
            <span style={{ fontWeight: 900, color: "#fff" }}>TypeGenius</span>
          </div>
          <div style={{ display: "flex", gap: 20, fontSize: 13, fontWeight: 700, color: "#64748b" }}>
            {[
              { label: "Guide", href: "/guide" },
              { label: "FAQ", href: "/faq" },
              { label: "Practice", href: "/practice" },
              { label: "Games", href: "/games" },
            ].map((l) => (
              <Link key={l.href} href={l.href} style={{ color: "#94a3b8" }}>{l.label}</Link>
            ))}
          </div>
          <div className="mono" style={{ fontSize: 11, color: "#475569" }}>© {year} TypeGenius</div>
        </div>
      </footer>
    </div>
  );
}
