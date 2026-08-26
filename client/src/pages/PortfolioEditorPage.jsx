import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/apiClient.js";
import { getPortfolioEditor, publishPortfolio, unpublishPortfolio, updatePortfolio } from "../lib/portfolioApi.js";

function idList(values) {
  return values.map(String);
}

export function PortfolioEditorPage() {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const loaded = await getPortfolioEditor();
      setData(loaded);
      setDraft({
        slug: loaded.portfolio.slug,
        theme: loaded.portfolio.theme,
        summary: loaded.portfolio.summary,
        sectionOrder: loaded.portfolio.sectionOrder,
        selectedSkillEvidence: idList(loaded.portfolio.selectedSkillEvidence),
        selectedRepositories: idList(loaded.portfolio.selectedRepositories),
        selectedCertificates: idList(loaded.portfolio.selectedCertificates),
        selectedResume: loaded.portfolio.selectedResume ? String(loaded.portfolio.selectedResume) : null,
        visibility: loaded.portfolio.visibility,
      });
    } catch (loadError) {
      setError(apiErrorMessage(loadError, "Portfolio editor could not be loaded."));
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(load, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function action(task, success) {
    setError(""); setNotice("");
    try { await task(); setNotice(success); await load(); }
    catch (actionError) { setError(apiErrorMessage(actionError, "The portfolio action failed.")); }
  }

  function toggle(field, id) {
    const current = draft[field];
    setDraft({ ...draft, [field]: current.includes(id) ? current.filter((value) => value !== id) : [...current, id] });
  }

  if (!data || !draft) return <main className="grid min-h-[65vh] place-items-center px-5 text-sm font-semibold text-muted">{error || "Loading portfolio editor..."}</main>;
  const publicUrl = `${window.location.origin}/p/${data.portfolio.slug}`;
  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Owner-controlled publishing</p><h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">Your evidence, your public boundary.</h1><p className="mt-3 max-w-3xl leading-7 text-muted">Nothing becomes public merely because it exists. Save explicit selections, preview them, then publish or unpublish in one step.</p></div><span className={`rounded-full px-4 py-2 text-sm font-bold ${data.portfolio.published ? "bg-emerald-50 text-success" : "bg-slate-100 text-muted"}`}>{data.portfolio.published ? "Published" : "Private draft"}</span></div>
      {error ? <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div> : null}{notice ? <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{notice}</div> : null}
      <section className="mt-8 grid gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2 sm:p-8"><h2 className="text-xl font-extrabold sm:col-span-2">Identity and theme</h2><label className="text-sm font-bold">Public slug<input value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value.toLowerCase() })} className="mt-2 block w-full rounded-xl border border-slate-300 px-4 py-3 font-normal" /></label><label className="text-sm font-bold">Theme<select value={draft.theme} onChange={(event) => setDraft({ ...draft, theme: event.target.value })} className="mt-2 block w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"><option value="slate">Slate</option><option value="blue">Blue</option><option value="emerald">Emerald</option></select></label><label className="text-sm font-bold sm:col-span-2">Public summary<textarea rows="4" value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} className="mt-2 block w-full rounded-xl border border-slate-300 px-4 py-3 font-normal" /></label></section>
      <div className="mt-8 grid gap-6 lg:grid-cols-3"><Selection title="Skill evidence" items={data.options.skills} selected={draft.selectedSkillEvidence} onToggle={(id) => toggle("selectedSkillEvidence", id)} label={(item) => `${item.skill.canonicalName} — ${item.sourceLabel}`} /><Selection title="Repositories" items={data.options.repositories} selected={draft.selectedRepositories} onToggle={(id) => toggle("selectedRepositories", id)} label={(item) => `${item.name}${item.description ? ` — ${item.description}` : ""}`} /><Selection title="Certificates" items={data.options.certificates} selected={draft.selectedCertificates} onToggle={(id) => toggle("selectedCertificates", id)} label={(item) => `${item.title} — ${item.issuer}`} /></div>
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-extrabold">Privacy switches</h2><p className="mt-2 text-sm text-muted">Contact fields also require the matching profile visibility switch. Resume download requires a confirmed version.</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[["showEmail", "Show email"], ["showPhone", "Show phone"], ["showLocation", "Show location"], ["showLinks", "Show links"], ["showCodingStats", "Show coding stats"], ["resumeDownload", "Enable resume download"]].map(([key, label]) => <label key={key} className="flex items-center gap-3 text-sm font-bold"><input type="checkbox" checked={draft.visibility[key]} onChange={(event) => setDraft({ ...draft, visibility: { ...draft.visibility, [key]: event.target.checked } })} />{label}</label>)}</div><label className="mt-5 block text-sm font-bold">Public resume<select value={draft.selectedResume ?? ""} onChange={(event) => setDraft({ ...draft, selectedResume: event.target.value || null })} className="mt-2 block w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"><option value="">None</option>{data.options.resumes.map((resume) => <option key={resume._id} value={resume._id}>Version {resume.version} — {resume.originalName}</option>)}</select></label></section>
      <div className="mt-8 flex flex-wrap gap-3"><button type="button" onClick={() => action(() => updatePortfolio(draft), "Private portfolio draft saved.")} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white">Save selections</button><a href={publicUrl} target="_blank" rel="noreferrer" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold">Preview public URL</a>{data.portfolio.published ? <button type="button" onClick={() => action(unpublishPortfolio, "Portfolio unpublished immediately.")} className="rounded-xl border border-red-200 px-5 py-3 text-sm font-bold text-red-700">Unpublish</button> : <button disabled={!data.options.profileReady} type="button" onClick={() => action(async () => { await updatePortfolio(draft); await publishPortfolio(); }, "Portfolio published.")} className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-40">Publish</button>}</div>{!data.options.profileReady ? <p className="mt-3 text-sm text-warning">Add a full name and headline in Profile before publishing.</p> : null}
    </main>
  );
}

function Selection({ title, items, selected, onToggle, label }) {
  return <section className="rounded-3xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-extrabold">{title}</h2><div className="mt-4 max-h-80 space-y-3 overflow-auto">{items.length ? items.map((item) => <label key={item._id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm"><input type="checkbox" checked={selected.includes(String(item._id))} onChange={() => onToggle(String(item._id))} className="mt-1" /><span>{label(item)}</span></label>) : <p className="text-sm text-muted">No eligible items.</p>}</div></section>;
}
