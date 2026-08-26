import { useCallback, useEffect, useMemo, useState } from "react";
import { apiErrorMessage } from "../lib/apiClient.js";
import {
  addSkillEvidence,
  deleteManualSkillEvidence,
  getSkills,
  refreshSkills,
  updateSkillEvidence,
} from "../lib/skillApi.js";

const emptyManual = { skillName: "", sourceLabel: "", excerpt: "", ownerNote: "", strength: 2, observedAt: "" };

function EvidenceCard({ item, names, onReview, onDelete }) {
  const rejected = item.reviewState === "owner_rejected";
  const [skillName, setSkillName] = useState(item.skill.canonicalName);
  const [strength, setStrength] = useState(item.strength);
  const [ownerNote, setOwnerNote] = useState(item.ownerNote ?? "");
  return (
    <article className={`rounded-2xl border p-5 ${rejected ? "border-red-200 bg-red-50/40" : "border-slate-200 bg-white"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-extrabold text-ink">{item.skill.canonicalName}</h3><p className="mt-1 text-xs font-bold uppercase tracking-wider text-muted">{item.skill.category.replace("_", " ")} · strength {item.strength}/5 · {Math.round(item.confidence * 100)}% source confidence</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted">{item.reviewState.replace("owner_", "")}</span></div>
      <p className="mt-4 text-sm font-bold text-ink">{item.sourceLabel}</p>
      <p className="mt-1 text-sm leading-6 text-muted">{item.excerpt || "No source excerpt."}</p>
      <p className="mt-3 text-xs text-muted">Provenance: {item.provenance.replaceAll("_", " ")}</p>
      {item.ownerNote ? <p className="mt-2 rounded-lg bg-blue-50 p-3 text-sm text-brand-dark">Owner note: {item.ownerNote}</p> : null}
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => onReview(item, "owner_confirmed")} className="text-sm font-bold text-success">Confirm</button><button type="button" onClick={() => onReview(item, "owner_rejected")} className="text-sm font-bold text-red-700">Reject</button>{item.sourceType === "manual" ? <button type="button" onClick={() => onDelete(item._id)} className="text-sm font-bold text-red-700">Delete</button> : null}</div>
      <details className="mt-4 border-t border-slate-200 pt-4"><summary className="cursor-pointer text-sm font-bold text-brand">Correct mapping or strength</summary><div className="mt-3 grid gap-3 sm:grid-cols-2"><select aria-label={`Correct skill for ${item.sourceLabel}`} value={skillName} onChange={(event) => setSkillName(event.target.value)} className="rounded-xl border border-slate-300 px-3 py-2">{names.map((name) => <option key={name}>{name}</option>)}</select><select aria-label={`Correct strength for ${item.sourceLabel}`} value={strength} onChange={(event) => setStrength(Number(event.target.value))} className="rounded-xl border border-slate-300 px-3 py-2">{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>Strength {value}/5</option>)}</select><textarea aria-label={`Owner note for ${item.sourceLabel}`} value={ownerNote} onChange={(event) => setOwnerNote(event.target.value)} placeholder="Explain your correction" rows="2" className="rounded-xl border border-slate-300 px-3 py-2 sm:col-span-2" /><button type="button" className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white sm:col-span-2" onClick={() => onReview(item, item.reviewState, { skillName, strength, ownerNote })}>Save correction</button></div></details>
    </article>
  );
}

export function SkillsPage() {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [manual, setManual] = useState(emptyManual);

  const load = useCallback(async () => {
    setState("loading");
    try {
      setData(await getSkills());
      setState("ready");
    } catch (loadError) {
      setError(apiErrorMessage(loadError, "Skill evidence could not be loaded."));
      setState("error");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const names = useMemo(() => data?.catalog.map((skill) => skill.canonicalName).sort() ?? [], [data]);

  async function action(task, success) {
    setError("");
    setNotice("");
    try {
      const result = await task();
      if (result?.evidence) setData(result);
      else await load();
      setNotice(success);
    } catch (actionError) {
      setError(apiErrorMessage(actionError, "The skill evidence action failed."));
    }
  }

  if (state === "loading" && !data) return <main className="grid min-h-[65vh] place-items-center text-sm font-semibold text-muted">Loading skill evidence...</main>;
  if (!data) return <main className="grid min-h-[65vh] place-items-center text-sm font-semibold text-red-700">{error || "Skill evidence unavailable."}</main>;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Evidence graph · {data.taxonomyVersion}</p><h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">Skills with receipts.</h1><p className="mt-3 max-w-3xl leading-7 text-muted">Every skill stays linked to its source. Rejecting an item excludes it from future scores without rewriting what the source originally said.</p></div><button type="button" onClick={() => action(refreshSkills, "Evidence refreshed from eligible sources.")} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white">Refresh evidence</button></div>
      {error ? <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div> : null}{notice ? <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{notice}</div> : null}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">{[["Accepted skills", data.summary.acceptedSkills], ["Evidence items", data.summary.evidenceItems], ["Rejected", data.summary.rejectedItems]].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p><p className="mt-2 text-3xl font-black text-ink">{value}</p></div>)}</div>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-extrabold">Add owner-entered evidence</h2><p className="mt-2 text-sm text-muted">Manual evidence receives lower source confidence and is clearly labeled.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><select aria-label="Skill name" value={manual.skillName} onChange={(event) => setManual({ ...manual, skillName: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3"><option value="">Choose a skill</option>{names.map((name) => <option key={name}>{name}</option>)}</select><input aria-label="Evidence label" placeholder="Course, project, or activity" value={manual.sourceLabel} onChange={(event) => setManual({ ...manual, sourceLabel: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><select aria-label="Evidence strength" value={manual.strength} onChange={(event) => setManual({ ...manual, strength: Number(event.target.value) })} className="rounded-xl border border-slate-300 px-4 py-3">{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>Strength {value}/5</option>)}</select><input aria-label="Evidence excerpt" placeholder="What demonstrates this skill?" value={manual.excerpt} onChange={(event) => setManual({ ...manual, excerpt: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 sm:col-span-2" /><button type="button" disabled={!manual.skillName || !manual.sourceLabel} className="rounded-xl bg-ink px-4 py-3 text-sm font-bold text-white disabled:opacity-40" onClick={() => action(async () => { await addSkillEvidence({ ...manual, observedAt: manual.observedAt ? new Date(manual.observedAt).toISOString() : "" }); setManual(emptyManual); }, "Manual evidence added.")}>Add evidence</button></div></section>

      <section className="mt-8"><div className="flex items-center justify-between"><h2 className="text-2xl font-extrabold">Evidence items</h2><p className="text-sm text-muted">{data.evidence.length} total</p></div><div className="mt-5 grid gap-4 lg:grid-cols-2">{data.evidence.length ? data.evidence.map((item) => <EvidenceCard key={item._id} item={item} names={names} onReview={(evidence, reviewState, override = {}) => action(() => updateSkillEvidence(evidence._id, { skillName: override.skillName ?? evidence.skill.canonicalName, reviewState, strength: override.strength ?? evidence.strength, ownerNote: override.ownerNote ?? evidence.ownerNote ?? "" }), override.skillName ? "Evidence correction saved." : reviewState === "owner_rejected" ? "Evidence rejected." : "Evidence confirmed.")} onDelete={(id) => action(() => deleteManualSkillEvidence(id), "Manual evidence deleted.")} />) : <p className="text-sm text-muted">No evidence yet. Confirm a resume, sync providers, or add an owner-entered item, then refresh.</p>}</div></section>
    </main>
  );
}
