import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth.js";

export function ProtectedRoute() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <main className="grid min-h-[70vh] place-items-center px-5">
        <div className="text-center" aria-live="polite">
          <div className="mx-auto size-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand" />
          <p className="mt-4 text-sm font-semibold text-muted">Restoring your session...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, message: "Sign in to open your dashboard." }}
      />
    );
  }

  return <Outlet />;
}
