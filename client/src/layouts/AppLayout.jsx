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

export function AppLayout() {
  const { startupError, user } = useAuth();

  return (
    <div className="min-h-screen bg-canvas">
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

          <nav aria-label="Primary navigation" className="flex items-center gap-1">
            {user ? (
              <>
                <NavLink className={navigationClass} to="/dashboard">Dashboard</NavLink>
                <NavLink className={navigationClass} to="/profile">Profile</NavLink>
                <NavLink className={navigationClass} to="/integrations">Integrations</NavLink>
                <NavLink className={navigationClass} to="/documents">Documents</NavLink>
                <NavLink className={navigationClass} to="/skills">Skills</NavLink>
                <NavLink className={navigationClass} to="/jobs">Jobs</NavLink>
                <NavLink className={navigationClass} to="/guidance">Roadmap</NavLink>
                <NavLink className={navigationClass} to="/readiness">Readiness</NavLink>
                <NavLink className={navigationClass} to="/portfolio">Portfolio</NavLink>
              </>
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
        </div>
      </header>

      {startupError ? (
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-center text-sm font-medium text-amber-900" role="status">
          {startupError}
        </div>
      ) : null}

      <Outlet />
    </div>
  );
}
