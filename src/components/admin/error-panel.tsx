// Every admin/*.tsx page fetches with the service-role client, which I
// can't exercise against the real project from here (the sandbox's
// network policy blocks *.supabase.co — see the project's own notes on
// this). Each page wraps its fetch in try/catch and renders this instead
// of crashing if a query fails, so a schema mismatch or RLS surprise
// shows up as a readable message here rather than a 500.
export function ErrorPanel({ message }: { message: string }) {
  return (
    <div className="admin-panel">
      <div className="admin-empty" style={{ color: "var(--bad-text)" }}>
        Couldn&apos;t load this data: {message}
      </div>
    </div>
  );
}
