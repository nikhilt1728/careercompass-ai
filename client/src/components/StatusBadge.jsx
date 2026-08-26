const styles = {
  healthy: "border-emerald-200 bg-emerald-50 text-success",
  degraded: "border-amber-200 bg-amber-50 text-warning",
  loading: "border-slate-200 bg-slate-50 text-muted",
  error: "border-red-200 bg-red-50 text-red-700",
};

const dots = {
  healthy: "bg-emerald-500",
  degraded: "bg-amber-500",
  loading: "animate-pulse bg-slate-400",
  error: "bg-red-500",
};

export function StatusBadge({ state, children }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold ${styles[state]}`}
    >
      <span className={`size-2 rounded-full ${dots[state]}`} />
      {children}
    </span>
  );
}
