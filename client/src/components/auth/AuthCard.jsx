import { Link } from "react-router-dom";

export function AuthCard({ eyebrow, title, description, alternate, children }) {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-74px)] max-w-6xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="max-w-lg">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">
          {eyebrow}
        </p>
        <h1 className="mt-4 text-4xl font-black leading-tight tracking-[-0.035em] text-ink sm:text-5xl">
          {title}
        </h1>
        <p className="mt-5 text-base leading-7 text-muted">{description}</p>
        <div className="mt-8 rounded-2xl bg-ink p-5 text-sm leading-6 text-slate-300">
          <p className="font-bold text-white">Privacy from the first session</p>
          <p className="mt-2">
            Authentication tokens stay in HTTP-only cookies. The browser never stores
            them in local storage or exposes them to application JavaScript.
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_24px_70px_rgba(16,35,63,0.1)] sm:p-9">
        {children}
        <p className="mt-7 border-t border-slate-200 pt-6 text-center text-sm text-muted">
          {alternate.text}{" "}
          <Link className="font-bold text-brand hover:text-brand-dark" to={alternate.to}>
            {alternate.label}
          </Link>
        </p>
      </section>
    </main>
  );
}
