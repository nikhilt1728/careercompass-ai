import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/apiClient.js";
import { analyzeJob, createJob, deleteJob, listJobs } from "../lib/matchApi.js";

const emptyForm = {
  title: "",
  company: "",
  location: "",
  sourceText: "",
  requiredSkills: "",
  preferredSkills: "",
  responsibilities: "",
  experienceYears: "",
  education: "",
  certifications: "",
  domainKeywords: "",
};

function list(value) {
  return value.split(/,|\n/).map((item) => item.trim()).filter(Boolean);
}

function Result({ analysis }) {
  const labels = {
    requiredTechnicalSkills: "Required skills",
    preferredTechnicalSkills: "Preferred skills",
    projectRelevance: "Projects",
    experienceRelevance: "Experience",
    codingProfileEvidence: "Coding profile",
    educationAndCertifications: "Education & certificates",
  };
  return (
    <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{analysis.scoringVersion}</p><h2 className="mt-2 text-2xl font-extrabold">Explainable match result</h2></div><div className="rounded-2xl bg-ink px-6 py-4 text-center text-white"><p className="text-xs font-bold uppercase tracking-wider text-blue-200">Overall</p><p className="mt-1 text-4xl font-black">{analysis.overallScore}</p></div></div>
      <p className="mt-5 leading-7 text-muted">{analysis.explanation}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(analysis.categories).map(([key, category]) => <article key={key} className="rounded-2xl border border-slate-200 p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-extrabold">{labels[key]}</h3><span className="text-2xl font-black text-ink">{category.score}</span></div><p className="mt-2 text-xs font-bold uppercase tracking-wider text-muted">Weight {category.weight}% · {category.contribution} points</p><p className="mt-3 text-sm leading-6 text-muted">{category.note}</p>{category.missingData ? <p className="mt-3 text-xs font-bold text-warning">Insufficient source data</p> : null}</article>)}</div>
      <div className="mt-7 grid gap-4 md:grid-cols-2">{[["Matching skills", analysis.skillComparison.matching, "text-success"], ["Partial evidence", analysis.skillComparison.partial, "text-warning"], ["Missing required", analysis.skillComparison.missingRequired, "text-red-700"], ["Missing preferred", analysis.skillComparison.missingPreferred, "text-muted"]].map(([label, items, color]) => <div key={label} className="rounded-2xl bg-slate-50 p-5"><h3 className={`font-extrabold ${color}`}>{label}</h3><p className="mt-2 text-sm text-muted">{items.length ? items.join(", ") : "None"}</p></div>)}</div>
      {analysis.evidenceUsed.length ? <div className="mt-7"><h3 className="font-extrabold">Evidence used</h3><div className="mt-3 divide-y divide-slate-200">{analysis.evidenceUsed.map((item) => <div key={`${item.skillName}-${item.evidenceId}`} className="flex justify-between gap-4 py-3 text-sm"><span><strong>{item.skillName}</strong><span className="ml-2 text-muted">{item.sourceLabel}</span></span><span className="font-bold text-muted">quality {item.quality}</span></div>)}</div></div> : null}
    </section>
  );
}

export function JobAnalysisPage() {
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [analysis, setAnalysis] = useState(null);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    try {
      const loaded = await listJobs();
      setJobs(loaded);
      setState("ready");
    } catch (loadError) {
      setError(apiErrorMessage(loadError, "Saved jobs could not be loaded."));
      setState("error");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function action(task, success) {
    setError("");
    setNotice("");
    try {
      const result = await task();
      setNotice(success);
      await load();
      return result;
    } catch (actionError) {
      setError(apiErrorMessage(actionError, "The analysis action failed."));
      return null;
    }
  }

  async function submit(event) {
    event.preventDefault();
    const payload = {
      ...form,
      requiredSkills: list(form.requiredSkills),
      preferredSkills: list(form.preferredSkills),
      responsibilities: list(form.responsibilities),
      experienceYears: form.experienceYears === "" ? null : Number(form.experienceYears),
      certifications: list(form.certifications),
      domainKeywords: list(form.domainKeywords),
      confirmed: true,
    };
    const job = await action(() => createJob(payload), "Job saved with reviewed requirements.");
    if (job) {
      setForm(emptyForm);
      const result = await action(() => analyzeJob(job._id), "Deterministic match completed.");
      if (result) setAnalysis(result);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Job match · deterministic</p><h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">Turn a job description into a gap map.</h1><p className="mt-3 max-w-3xl leading-7 text-muted">Paste untrusted job text as data, review the structured requirements, then calculate the versioned score. Explanations cannot alter the number.</p>
      {error ? <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div> : null}{notice ? <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{notice}</div> : null}
      <form onSubmit={submit} className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-extrabold">New analysis</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><input required aria-label="Job title" placeholder="Job title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><input aria-label="Company" placeholder="Company" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><textarea required minLength="30" aria-label="Job description" placeholder="Paste the full job description" value={form.sourceText} onChange={(event) => setForm({ ...form, sourceText: event.target.value })} rows="10" className="rounded-xl border border-slate-300 px-4 py-3 sm:col-span-2" /><input aria-label="Required skills" placeholder="Required skills, comma-separated (blank = deterministic parse)" value={form.requiredSkills} onChange={(event) => setForm({ ...form, requiredSkills: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><input aria-label="Preferred skills" placeholder="Preferred skills, comma-separated" value={form.preferredSkills} onChange={(event) => setForm({ ...form, preferredSkills: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><textarea aria-label="Responsibilities" placeholder="Responsibilities, one per line" value={form.responsibilities} onChange={(event) => setForm({ ...form, responsibilities: event.target.value })} rows="3" className="rounded-xl border border-slate-300 px-4 py-3 sm:col-span-2" /><input aria-label="Experience years" type="number" min="0" max="50" placeholder="Required years" value={form.experienceYears} onChange={(event) => setForm({ ...form, experienceYears: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><input aria-label="Education requirement" placeholder="Education requirement" value={form.education} onChange={(event) => setForm({ ...form, education: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><input aria-label="Certification requirements" placeholder="Required certifications, comma-separated" value={form.certifications} onChange={(event) => setForm({ ...form, certifications: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><input aria-label="Domain keywords" placeholder="Domain keywords, comma-separated" value={form.domainKeywords} onChange={(event) => setForm({ ...form, domainKeywords: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /></div><label className="mt-5 flex items-start gap-3 text-sm text-muted"><input required type="checkbox" className="mt-1" />I reviewed these requirements and want a deterministic analysis.</label><button type="submit" disabled={state === "loading" || form.sourceText.length < 30 || !form.title} className="mt-5 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white disabled:opacity-40">Save and analyse</button></form>

      {analysis ? <Result analysis={analysis} /> : null}
      <section className="mt-8"><h2 className="text-2xl font-extrabold">Saved analyses</h2><div className="mt-5 grid gap-4 lg:grid-cols-2">{jobs.length ? jobs.map((job) => <article key={job._id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex justify-between gap-4"><div><h3 className="font-extrabold">{job.title}</h3><p className="mt-1 text-sm text-muted">{job.company || "Company not specified"} · {job.analysisCount} analysis run{job.analysisCount === 1 ? "" : "s"}</p></div>{job.latestAnalysis ? <span className="text-3xl font-black text-ink">{job.latestAnalysis.overallScore}</span> : null}</div><div className="mt-4 flex gap-3"><button type="button" className="text-sm font-bold text-brand" onClick={async () => { const result = await action(() => analyzeJob(job._id), "New immutable analysis saved."); if (result) setAnalysis(result); }}>Analyse again</button>{job.latestAnalysis ? <button type="button" className="text-sm font-bold text-brand" onClick={() => setAnalysis(job.latestAnalysis)}>View latest</button> : null}<button type="button" className="text-sm font-bold text-red-700" onClick={() => action(() => deleteJob(job._id), "Job and analysis history deleted.")}>Delete</button></div></article>) : <p className="text-sm text-muted">No saved jobs yet.</p>}</div></section>
    </main>
  );
}
