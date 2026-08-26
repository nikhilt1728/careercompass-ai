import { useCallback, useEffect, useState } from "react";
import { BrandMark } from "./components/BrandMark.jsx";
import { ServiceCard } from "./components/ServiceCard.jsx";
import { StatusBadge } from "./components/StatusBadge.jsx";
import { getHealth } from "./lib/healthApi.js";

function errorMessage(error) {
  if (error?.code === "ERR_CANCELED") {
    return null;
  }

  return (
    error?.response?.data?.message ??
    "The API did not respond. Confirm that the server is running, then try again."
  );
}

export default function App() {
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async (signal) => {
    try {
      const response = await getHealth({ signal });
      setHealth(response.data);
      setStatus(response.data.status);
    } catch (requestError) {
      const message = errorMessage(requestError);
      if (message) {
        setHealth(null);
        setStatus("error");
        setError(message);
      }
    }
  }, []);

  function retryHealthCheck() {
    setStatus("loading");
    setError(null);
    checkHealth();
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => checkHealth(controller.signal), 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [checkHealth]);

  const databaseState = health?.database?.status ?? "checking";
  const checkedAt = health?.timestamp
    ? new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "medium",
      }).format(new Date(health.timestamp))
    : "Waiting for the first response";

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-slate-200/90 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="font-extrabold tracking-tight text-ink">
                CareerCompass AI
              </p>
              <p className="text-xs font-medium text-muted">Foundation status</p>
            </div>
          </div>
          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-dark">
            Milestone 1
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <section className="grid items-end gap-8 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">
              Evidence-backed career readiness
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-black leading-[1.08] tracking-[-0.035em] text-ink sm:text-6xl">
              One profile. Clearer proof. Better next steps.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg">
              CareerCompass AI will connect verified developer evidence to
              explainable job-match and readiness guidance. This foundation proves
              the client, API, and database are working together.
            </p>
          </div>

          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(16,35,63,0.07)]">
            <p className="text-sm font-semibold text-muted">System state</p>
            <div className="mt-3">
              <StatusBadge state={status}>
                {status === "loading"
                  ? "Checking services"
                  : status === "healthy"
                    ? "All systems operational"
                    : status === "degraded"
                      ? "Service degraded"
                      : "Connection failed"}
              </StatusBadge>
            </div>
            <p className="mt-5 text-xs leading-5 text-muted" aria-live="polite">
              Last check: {checkedAt}
            </p>
          </aside>
        </section>

        <section aria-labelledby="service-health" className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-brand">Live vertical slice</p>
              <h2 id="service-health" className="mt-1 text-2xl font-extrabold text-ink">
                Service health
              </h2>
            </div>
            <button
              type="button"
              onClick={retryHealthCheck}
              disabled={status === "loading"}
              className="rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-50"
            >
              {status === "loading" ? "Checking..." : "Check again"}
            </button>
          </div>

          {error ? (
            <div
              role="alert"
              className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm leading-6 text-red-800"
            >
              {error}
            </div>
          ) : null}

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <ServiceCard
              eyebrow="Frontend"
              title="React client"
              detail="Rendered in the browser with responsive, accessible states."
              state="healthy"
            />
            <ServiceCard
              eyebrow="Backend"
              title={health ? "API connected" : status === "error" ? "API unavailable" : "API checking"}
              detail={health ? `${health.service} v${health.version}` : "Waiting for the Express health endpoint."}
              state={health ? "healthy" : status}
            />
            <ServiceCard
              eyebrow="Persistence"
              title={`MongoDB ${databaseState}`}
              detail={
                health
                  ? `Mongoose ready state: ${health.database.readyState}`
                  : "Waiting for a real database connection state."
              }
              state={
                databaseState === "connected"
                  ? "healthy"
                  : databaseState === "checking"
                    ? status
                    : "degraded"
              }
            />
          </div>
        </section>

        <section className="mt-12 rounded-3xl bg-ink px-6 py-8 text-white sm:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-300">
            What comes later
          </p>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <div>
              <h2 className="font-bold">Verified evidence</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                GitHub, coding profiles, resumes, and certificates with visible provenance.
              </p>
            </div>
            <div>
              <h2 className="font-bold">Deterministic scoring</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Reproducible job-match and readiness scores with category breakdowns.
              </p>
            </div>
            <div>
              <h2 className="font-bold">Actionable guidance</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Evidence-backed improvements, projects, and a trackable learning roadmap.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
