export function FormField({
  label,
  name,
  type = "text",
  autoComplete,
  error,
  registration,
  hint,
}) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;

  return (
    <label className="block" htmlFor={name}>
      <span className="text-sm font-bold text-ink">{label}</span>
      <input
        id={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-100"
        {...registration}
      />
      {error ? (
        <span id={errorId} className="mt-2 block text-sm font-medium text-red-700">
          {error.message}
        </span>
      ) : hint ? (
        <span id={hintId} className="mt-2 block text-xs leading-5 text-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}
