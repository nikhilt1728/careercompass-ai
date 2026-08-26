export function ServiceCard({ eyebrow, title, detail, state }) {
  const stripe =
    state === "healthy"
      ? "bg-emerald-500"
      : state === "degraded"
        ? "bg-amber-500"
        : state === "error"
          ? "bg-red-500"
          : "bg-slate-300";

  return (
    <article className="relative overflow-hidden rounded-2xl border border-slate-200 bg-surface p-5 shadow-[0_12px_35px_rgba(16,35,63,0.06)]">
      <div className={`absolute inset-y-0 left-0 w-1 ${stripe}`} />
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
        {eyebrow}
      </p>
      <div className="mt-5 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold capitalize text-ink">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-muted">{detail}</p>
        </div>
        <div className={`mb-1 size-3 shrink-0 rounded-full ${stripe}`} />
      </div>
    </article>
  );
}
