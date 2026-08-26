import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiErrorMessage } from "../lib/apiClient.js";
import { calculateReadiness, getReadiness } from "../lib/readinessApi.js";

const labels = {
  dsaAndCodingPerformance: "DSA & coding",
  projectQualityAndDepth: "Projects",
  technicalSkillCoverage: "Skills",
  resumeCompletenessAndQuality: "Resume",
  learningConsistencyAndActivity: "Learning",
};

export function ReadinessPage() {
  const [data, setData] = useState({ latest: null, history: [] });
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    try {
      setData(await getReadiness());
      setState("ready");
    } catch (loadError) {
      setError(apiErrorMessage(loadError, "Readiness history could not be loaded."));
      setState("error");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function recalculate() {
    setError("");
    setState("loading");
    try {
      await calculateReadiness();
      await load();
    } catch (actionError) {
      setError(apiErrorMessage(actionError, "Readiness could not be calculated."));
      setState("ready");
    }
  }

  const categoryData = useMemo(() => data.latest ? Object.entries(data.latest.categories).map(([key, value]) => ({ name: labels[key], score: value.score, confidence: Math.round(value.confidence * 100) })) : [], [data.latest]);
  const historyData = useMemo(() => [...data.history].reverse().map((item) => ({ date: new Date(item.evaluatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }), score: item.overallScore, confidence: Math.round(item.overallConfidence * 100) })), [data.history]);

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">General SDE readiness</p><h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">A score that shows its homework.</h1><p className="mt-3 max-w-3xl leading-7 text-muted">Readiness is independent from any one job. Each immutable snapshot separates low performance from missing evidence and names one next action.</p></div><button type="button" disabled={state === "loading"} onClick={recalculate} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{state === "loading" ? "Calculating..." : "Calculate snapshot"}</button></div>
      {error ? <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div> : null}
      {!data.latest ? <section className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center"><h2 className="text-2xl font-extrabold">No readiness snapshot yet</h2><p className="mt-3 text-muted">Calculate one now; incomplete sources will be reported, never filled with invented data.</p></section> : <>
        <section className="mt-8 grid gap-5 lg:grid-cols-[0.35fr_0.65fr]"><div className="grid place-items-center rounded-3xl bg-ink p-8 text-center text-white"><div><p className="text-xs font-bold uppercase tracking-wider text-blue-200">{data.latest.scoringVersion}</p><p className="mt-3 text-7xl font-black">{data.latest.overallScore}</p><p className="mt-2 text-sm text-blue-100">Confidence {Math.round(data.latest.overallConfidence * 100)}%</p></div></div><div className="rounded-3xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-extrabold">Category scores</h2><div className="mt-4 h-72" aria-label="Readiness category chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData} layout="vertical" margin={{ left: 20, right: 20 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" domain={[0, 100]} /><YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="score" fill="#1367d1" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div></div></section>
        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-wider text-brand">Prioritized next action</p><h2 className="mt-2 text-2xl font-extrabold">{data.latest.nextAction}</h2>{data.latest.missingDataFlags.length ? <p className="mt-4 text-sm text-warning">Insufficient evidence: {data.latest.missingDataFlags.map((key) => labels[key]).join(", ")}</p> : <p className="mt-4 text-sm text-success">All readiness categories have at least one evidence source.</p>}</section>
        <section className="mt-8 grid gap-4 lg:grid-cols-2">{Object.entries(data.latest.categories).map(([key, category]) => <article key={key} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex justify-between gap-4"><div><h3 className="font-extrabold">{labels[key]}</h3><p className="mt-1 text-xs font-bold uppercase tracking-wider text-muted">Weight {category.weight}% · confidence {Math.round(category.confidence * 100)}%</p></div><span className="text-3xl font-black">{category.score}</span></div>{category.strengths.map((item) => <p key={item} className="mt-3 text-sm text-success">Strength: {item}</p>)}{category.weaknesses.map((item) => <p key={item} className="mt-3 text-sm text-warning">Gap: {item}</p>)}<p className="mt-3 text-sm text-muted">Next: {category.nextAction}</p></article>)}</section>
      </>}
      {historyData.length > 1 ? <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-extrabold">Readiness history</h2><div className="mt-4 h-72" aria-label="Readiness history chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={historyData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis domain={[0, 100]} /><Tooltip /><Line type="monotone" dataKey="score" stroke="#1367d1" strokeWidth={3} /><Line type="monotone" dataKey="confidence" stroke="#0b7a53" strokeWidth={2} /></LineChart></ResponsiveContainer></div></section> : null}
    </main>
  );
}
