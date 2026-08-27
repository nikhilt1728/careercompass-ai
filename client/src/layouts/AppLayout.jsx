import { Link, NavLink, Outlet } from "react-router-dom";
import { BrandMark } from "../components/BrandMark.jsx";
import { useAuth } from "../auth/useAuth.js";

function navigationClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-bold transition ${
    isActive
      ? "bg-blue-50 text-brand-dark"
      : "text-muted hover:bg-slate-100 hover:text-ink"
  }`;
}

const privateLinks = [["Dashboard", "/dashboard"], ["Profile", "/profile"], ["Integrations", "/integrations"], ["Documents", "/documents"], ["Skills", "/skills"], ["Jobs", "/jobs"], ["Roadmap", "/guidance"], ["Readiness", "/readiness"], ["Portfolio", "/portfolio"]];

function PrivateNavigation() {
  return privateLinks.map(([label, target]) => <NavLink key={target} className={navigationClass} to={target}>{label}</NavLink>);
}

export function AppLayout() {
  const { startupError, user } = useAuth();

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#main-content" className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-bold text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
      <header className="border-b border-slate-200/90 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="CareerCompass AI home">
            <BrandMark />
            <div className="min-w-0">
              <p className="truncate font-extrabold tracking-tight text-ink">
                CareerCompass AI
              </p>
              <p className="text-xs font-medium text-muted">Evidence before claims</p>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {user ? (
              <PrivateNavigation />
            ) : (
              <>
                <NavLink className={navigationClass} to="/login">
                  Sign in
                </NavLink>
                <Link
                  className="rounded-lg bg-ink px-3 py-2 text-sm font-bold text-white transition hover:bg-brand-dark"
                  to="/register"
                >
                  Create account
                </Link>
              </>
            )}
          </nav>
          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-ink">Menu</summary>
            <nav aria-label="Mobile navigation" className="absolute right-0 z-40 mt-2 grid min-w-56 gap-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
              {user ? <PrivateNavigation /> : <><NavLink className={navigationClass} to="/login">Sign in</NavLink><NavLink className={navigationClass} to="/register">Create account</NavLink></>}
            </nav>
          </details>
        </div>
      </header>

      {startupError ? (
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-center text-sm font-medium text-amber-900" role="status">
          {startupError}
        </div>
      ) : null}

      <div id="main-content" tabIndex="-1"><Outlet /></div>
    </div>
  );
}
