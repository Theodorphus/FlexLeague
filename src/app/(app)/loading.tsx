export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-9 w-64 rounded-md bg-muted" />
      <div className="h-4 w-48 rounded bg-muted" />
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-lg border bg-muted" />
        ))}
      </div>
      <div className="h-64 rounded-lg border bg-muted" />
    </div>
  );
}
