export function Footer() {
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
