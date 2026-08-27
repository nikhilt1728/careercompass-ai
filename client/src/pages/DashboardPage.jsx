import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { changePasswordFormSchema } from "../auth/schemas.js";
import { useAuth } from "../auth/useAuth.js";
import { FormField } from "../components/auth/FormField.jsx";
import { applyApiFormError } from "../lib/formErrors.js";
import { getGuidanceOverview } from "../lib/guidanceApi.js";
import { getIntegrations } from "../lib/integrationApi.js";
import { listJobs } from "../lib/matchApi.js";
import { getProfile } from "../lib/profileApi.js";
import { getReadiness } from "../lib/readinessApi.js";
import { exportAccountData } from "../lib/authApi.js";

export function DashboardPage() {
  const { changePassword, deleteAccount, logout, user } = useAuth();
  const navigate = useNavigate();
  const [passwordNotice, setPasswordNotice] = useState(null);
  const [showDeletion, setShowDeletion] = useState(false);
  const [deletionConfirmed, setDeletionConfirmed] = useState(false);
  const [accountError, setAccountError] = useState(null);
  const [exportState, setExportState] = useState("idle");
  const [exportError, setExportError] = useState("");
  const [workspace, setWorkspace] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(changePasswordFormSchema) });

  useEffect(() => {
    let active = true;
    Promise.allSettled([getProfile(), getIntegrations(), getReadiness(), listJobs(), getGuidanceOverview()]).then((results) => {
      if (!active) return;
      setWorkspace({
        profile: results[0].status === "fulfilled" ? results[0].value : null,
        integrations: results[1].status === "fulfilled" ? results[1].value : null,
        readiness: results[2].status === "fulfilled" ? results[2].value : null,
        jobs: results[3].status === "fulfilled" ? results[3].value : null,
        guidance: results[4].status === "fulfilled" ? results[4].value : null,
        unavailable: results.filter((result) => result.status === "rejected").length,
      });
    });
    return () => { active = false; };
  }, []);

  async function signOut() {
    navigate("/", { replace: true });
    await logout();
  }

  async function submitPassword({ currentPassword, newPassword }) {
    setPasswordNotice(null);
    try {
      await changePassword({ currentPassword, newPassword });
      reset();
      setPasswordNotice("Password changed. Every older session has been revoked.");
    } catch (error) {
      applyApiFormError(error, setError, "Unable to change your password.");
    }
  }

  async function confirmDeletion() {
    setAccountError(null);
    try {
      await deleteAccount();
      navigate("/", { replace: true });
    } catch (error) {
      setAccountError(error?.response?.data?.message ?? "Unable to delete the account.");
    }
  }

  async function downloadExport() {
    setExportError("");
    setExportState("loading");
    try {
      const accountExport = await exportAccountData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(accountExport, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `careercompass-export-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setExportState("complete");
    } catch (error) {
      setExportError(error?.response?.data?.message ?? "Unable to create the private data export.");
      setExportState("idle");
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Protected workspace</p>
          <h1 className="mt-3 text-3xl font-black tracking-[-0.03em] text-ink sm:text-5xl">Welcome back.</h1>
          <p className="mt-3 text-base text-muted">Signed in as <strong className="text-ink">{user.email}</strong></p>
        </div>
        <button type="button" onClick={signOut} className="self-start rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:border-brand hover:text-brand">
          Sign out
        </button>
      </section>

      <section className="mt-9 grid gap-5 md:grid-cols-3">
        <article className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-success">Session</p>
          <h2 className="mt-4 text-xl font-extrabold text-ink">Secure and active</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Access and refresh tokens are protected by HTTP-only cookies.</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Role</p>
          <h2 className="mt-4 text-xl font-extrabold capitalize text-ink">{user.roles.join(", ")}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Private API routes verify authentication and authorization directly.</p>
        </article>
        <article className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Profile</p>
          <h2 className="mt-4 text-xl font-extrabold text-ink">Complete your foundation</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Add education, links, goals, and explicit visibility preferences.</p>
          <Link to="/profile" className="mt-4 inline-block text-sm font-bold text-brand-dark">Edit profile →</Link>
        </article>
      </section>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Product overview</p><h2 className="mt-2 text-2xl font-extrabold">Your current evidence state</h2></div>{workspace?.unavailable ? <p className="text-sm text-warning">{workspace.unavailable} dashboard source{workspace.unavailable === 1 ? " is" : "s are"} temporarily unavailable</p> : null}</div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/profile" className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted">Profile</p><p className="mt-3 text-3xl font-black">{workspace?.profile?.completion?.percentage ?? "—"}{workspace?.profile ? "%" : ""}</p><p className="mt-2 text-sm text-muted">{workspace?.profile?.completion?.missingFields?.length ? `${workspace.profile.completion.missingFields.length} fields remain` : workspace?.profile ? "Foundation complete" : "Loading"}</p></Link>
          <Link to="/integrations" className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted">Providers</p><p className="mt-3 text-3xl font-black">{workspace?.integrations?.accounts?.length ?? "—"}</p><p className="mt-2 text-sm text-muted">{workspace?.integrations ? `${workspace.integrations.codingProfiles.length} coding snapshots · ${workspace.integrations.repositories.length} repositories` : "Loading"}</p></Link>
          <Link to="/readiness" className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted">Readiness</p><p className="mt-3 text-3xl font-black">{workspace?.readiness?.latest?.overallScore ?? "—"}</p><p className="mt-2 text-sm text-muted">{workspace?.readiness?.latest ? `${Math.round(workspace.readiness.latest.overallConfidence * 100)}% evidence confidence` : "Calculate your first snapshot"}</p></Link>
          <Link to="/jobs" className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted">Job analyses</p><p className="mt-3 text-3xl font-black">{workspace?.jobs?.reduce((sum, job) => sum + job.analysisCount, 0) ?? "—"}</p><p className="mt-2 text-sm text-muted">{workspace?.jobs?.length ? `${workspace.jobs.length} saved job${workspace.jobs.length === 1 ? "" : "s"}` : "No target jobs yet"}</p></Link>
        </div>
        {workspace?.guidance?.roadmaps?.length ? <Link to="/guidance" className="mt-5 block rounded-2xl border border-blue-200 bg-blue-50 p-5"><p className="text-xs font-bold uppercase tracking-wider text-brand">Roadmap next action</p><p className="mt-2 font-extrabold">{workspace.guidance.roadmaps[0].phases.flatMap((phase) => phase.tasks).find((task) => task.status !== "completed" && task.status !== "skipped")?.practicalTask ?? "All current roadmap tasks are complete."}</p></Link> : null}
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_16px_50px_rgba(16,35,63,0.06)] sm:p-8">
          <h2 className="text-2xl font-extrabold text-ink">Change password</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Changing it rotates this session and revokes every older refresh session.</p>

          <form className="mt-6 grid gap-5 sm:grid-cols-2" onSubmit={handleSubmit(submitPassword)} noValidate>
            <div className="sm:col-span-2">
              <FormField label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={errors.currentPassword} registration={register("currentPassword")} />
            </div>
            <FormField label="New password" name="newPassword" type="password" autoComplete="new-password" error={errors.newPassword} registration={register("newPassword")} />
            <FormField label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" error={errors.confirmPassword} registration={register("confirmPassword")} />

            {errors.root ? <div role="alert" className="sm:col-span-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{errors.root.message}</div> : null}
            {passwordNotice ? <div role="status" className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{passwordNotice}</div> : null}

            <button type="submit" disabled={isSubmitting} className="sm:col-span-2 justify-self-start rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60">
              {isSubmitting ? "Changing password..." : "Change password"}
            </button>
          </form>
        </article>

        <div className="space-y-6">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Account portability</p>
          <h2 className="mt-3 text-2xl font-extrabold text-ink">Download your data</h2>
          <p className="mt-3 text-sm leading-6 text-muted">Create a JSON copy of your profile, evidence, analyses, roadmaps, readiness history, and portfolio settings. Passwords, sessions, provider tokens, and storage keys are excluded.</p>
          <button type="button" disabled={exportState === "loading"} onClick={downloadExport} className="mt-6 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-ink disabled:opacity-50">{exportState === "loading" ? "Preparing export..." : "Download private data"}</button>
          {exportState === "complete" ? <p role="status" className="mt-3 text-sm font-medium text-success">Private export downloaded.</p> : null}
          {exportError ? <p role="alert" className="mt-3 text-sm font-medium text-red-700">{exportError}</p> : null}
        </article>
        <article className="rounded-3xl border border-red-200 bg-red-50 p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-700">Danger zone</p>
          <h2 className="mt-3 text-2xl font-extrabold text-ink">Delete account</h2>
          <p className="mt-3 text-sm leading-6 text-red-900">This permanently removes the account, private files, provider connections, evidence, analyses, roadmaps, readiness history, portfolio, operations, and active sessions.</p>

          {!showDeletion ? (
            <button type="button" onClick={() => setShowDeletion(true)} className="mt-6 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100">Review deletion</button>
          ) : (
            <div className="mt-6 rounded-xl border border-red-300 bg-white p-4">
              <label className="flex items-start gap-3 text-sm leading-6 text-red-900">
                <input type="checkbox" checked={deletionConfirmed} onChange={(event) => setDeletionConfirmed(event.target.checked)} className="mt-1 size-4 accent-red-700" />
                I understand that account deletion cannot be undone.
              </label>
              {accountError ? <p role="alert" className="mt-3 text-sm font-medium text-red-700">{accountError}</p> : null}
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" onClick={confirmDeletion} disabled={!deletionConfirmed} className="rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Delete permanently</button>
                <button type="button" onClick={() => { setShowDeletion(false); setDeletionConfirmed(false); }} className="rounded-lg px-4 py-2 text-sm font-bold text-muted hover:bg-slate-100">Cancel</button>
              </div>
            </div>
          )}
        </article>
        </div>
      </section>
    </main>
  );
}
