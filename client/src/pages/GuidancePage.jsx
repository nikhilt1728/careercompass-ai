import { useCallback, useEffect, useMemo, useState } from "react";
import { apiErrorMessage } from "../lib/apiClient.js";
import { generateGuidance, getGuidanceOverview, updateRoadmapTask } from "../lib/guidanceApi.js";

function Recommendation({ item, type }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4"><h3 className="font-extrabold text-ink">{type === "project" ? item.title : item.problem}</h3>{item.priority ? <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-muted">{item.priority}</span> : null}</div>
      <p className="mt-3 text-sm leading-6 text-muted">{type === "project" ? item.problem : item.reason}</p>
      {type === "project" ? <><p className="mt-3 text-sm"><strong>Architecture:</strong> {item.architecture}</p><p className="mt-2 text-sm"><strong>Milestones:</strong> {item.milestones.join(" · ")}</p><p className="mt-2 text-sm"><strong>Fit:</strong> {item.jobFitRationale}</p></> : <><p className="mt-3 text-sm"><strong>Action:</strong> {item.action}</p><p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-muted"><strong>Safe template:</strong> {item.example}</p></>}
      <p className="mt-3 text-xs text-muted">Evidence references: {item.evidenceIds.length ? item.evidenceIds.length : "none — gap explicitly reported"}</p>
    </article>
  );
}

export function GuidancePage() {
  const [data, setData] = useState(null);
  const [selectedAnalysis, setSelectedAnalysis] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const loaded = await getGuidanceOverview();
      setData(loaded);
      setSelectedAnalysis((current) => current || loaded.analyses[0]?._id || "");
    } catch (loadError) {
      setError(apiErrorMessage(loadError, "Guidance workspace could not be loaded."));
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const report = useMemo(() => data?.reports.find((item) => item.analysis === selectedAnalysis), [data, selectedAnalysis]);
  const roadmap = useMemo(() => data?.roadmaps.find((item) => item.analysis === selectedAnalysis), [data, selectedAnalysis]);

  async function action(task, success) {
    setError("");
    setNotice("");
    try {
      await task();
      setNotice(success);
      await load();
    } catch (actionError) {
      setError(apiErrorMessage(actionError, "The guidance action failed."));
    }
  }

  if (!data) return <main className="grid min-h-[65vh] place-items-center px-5 text-center text-sm font-semibold text-muted">{error || "Loading guidance..."}</main>;
  const completed = roadmap?.phases.flatMap((phase) => phase.tasks).filter((task) => task.status === "completed").length ?? 0;
  const taskCount = roadmap?.phases.flatMap((phase) => phase.tasks).length ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Evidence-backed guidance</p><h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">From gaps to a trackable plan.</h1><p className="mt-3 max-w-3xl leading-7 text-muted">Priorities and task order are deterministic. AI may improve wording when configured, but it cannot add evidence or change a score.</p></div><div className="rounded-2xl border border-slate-200 bg-white px-5 py-4"><p className="text-xs font-bold uppercase tracking-wider text-muted">AI enhancement</p><p className="mt-1 font-extrabold text-ink">{data.aiConfigured ? `${data.aiProvider ? `${data.aiProvider} · ` : ""}${data.aiModel} ready` : "Not configured — safe fallback active"}</p></div></div>
      {error ? <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div> : null}{notice ? <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{notice}</div> : null}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6"><label htmlFor="analysis-select" className="text-sm font-bold">Saved match analysis</label><div className="mt-3 flex flex-col gap-3 sm:flex-row"><select id="analysis-select" value={selectedAnalysis} onChange={(event) => setSelectedAnalysis(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3"><option value="">Choose an analysis</option>{data.analyses.map((analysis) => <option key={analysis._id} value={analysis._id}>{analysis.job?.title ?? "Deleted job"} · {analysis.overallScore}/100 · {new Date(analysis.createdAt).toLocaleDateString()}</option>)}</select><button disabled={!selectedAnalysis} type="button" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white disabled:opacity-40" onClick={() => action(() => generateGuidance(selectedAnalysis), report ? "Guidance regenerated; task progress preserved." : "Guidance and roadmap generated.")}>{report ? "Regenerate safely" : "Generate guidance"}</button></div></section>

      {report ? <><section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-brand">{report.generationVersion} · {report.mode.replace("_", " ")}</p><h2 className="mt-2 text-2xl font-extrabold">Guidance report</h2></div><span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${report.status === "complete" ? "bg-emerald-50 text-success" : "bg-amber-50 text-warning"}`}>{report.status}</span></div><p className="mt-5 leading-7 text-muted">{report.explanation}</p>{report.ai.status !== "complete" ? <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-muted">AI status: {report.ai.status.replace("_", " ")}. Safe code: {report.ai.safeErrorCode}. Deterministic guidance remains available.</p> : null}</section>
        <section className="mt-8"><h2 className="text-2xl font-extrabold">Resume actions</h2><div className="mt-5 grid gap-4 lg:grid-cols-2">{report.resumeRecommendations.map((item, index) => <Recommendation key={`${item.problem}-${index}`} item={item} type="resume" />)}</div></section>
        <section className="mt-8"><h2 className="text-2xl font-extrabold">Project recommendations</h2><div className="mt-5 grid gap-4 lg:grid-cols-2">{report.projectRecommendations.length ? report.projectRecommendations.map((item, index) => <Recommendation key={`${item.title}-${index}`} item={item} type="project" />) : <p className="text-sm text-muted">No project gap was required for this analysis.</p>}</div></section></> : null}

      {roadmap ? <section className="mt-8"><div className="flex items-end justify-between gap-4"><div><h2 className="text-2xl font-extrabold">Learning roadmap</h2><p className="mt-2 text-sm text-muted">{completed}/{taskCount} tasks completed · planned at {roadmap.weeklyLearningHours} hours/week</p></div></div><div className="mt-5 space-y-5">{roadmap.phases.map((phase) => <article key={phase._id} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-wider text-brand">Phase {phase.order}</p><h3 className="mt-2 text-xl font-extrabold">{phase.title}</h3><p className="mt-2 text-sm text-muted">{phase.focus}</p><div className="mt-5 divide-y divide-slate-200">{phase.tasks.length ? phase.tasks.map((task) => <div key={task._id} className="py-5"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><h4 className="font-extrabold">{task.skill}</h4><p className="mt-2 text-sm leading-6 text-muted">{task.practicalTask}</p><p className="mt-2 text-xs text-muted">{task.estimatedHours} hours · target {new Date(task.targetDate).toLocaleDateString()}</p><p className="mt-2 text-xs text-brand-dark">Current evidence: {task.currentEvidence}</p></div><select aria-label={`Status for ${task.skill}`} value={task.status} onChange={(event) => action(() => updateRoadmapTask(roadmap._id, task._id, event.target.value), "Task status saved.")} className="rounded-xl border border-slate-300 px-3 py-2 text-sm"><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="skipped">Skipped</option></select></div></div>) : <p className="py-4 text-sm text-muted">No task needed in this phase.</p>}</div></article>)}</div></section> : null}
    </main>
  );
}
