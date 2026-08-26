import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="mx-auto grid min-h-[70vh] max-w-2xl place-items-center px-5 text-center">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">404</p>
        <h1 className="mt-4 text-4xl font-black tracking-[-0.03em] text-ink">This path is not on the roadmap.</h1>
        <p className="mt-4 leading-7 text-muted">The page may have moved, or it may belong to a future CareerCompass milestone.</p>
        <Link to="/" className="mt-7 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-brand-dark">Return home</Link>
      </div>
    </main>
  );
}
