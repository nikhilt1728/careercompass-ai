import { useCallback, useEffect, useState } from "react";
import {
  connectCodeforces,
  disconnectGitHub,
  getIntegrations,
  importLeetCode,
  setRepositoryVisibility,
  startGitHubConnection,
  syncCodeforces,
  syncGitHub,
} from "../lib/integrationApi.js";
import { apiErrorMessage } from "../lib/apiClient.js";

function accountFor(data, provider) {
  return data.accounts.find((account) => account.provider === provider);
}

function codingProfileFor(data, provider) {
  return data.codingProfiles.find((profile) => profile.provider === provider);
}

function topTopics(profile) {
  return Object.entries(profile?.topicCounts ?? {})
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 8);
}

function CodingSummary({ profile }) {
  if (!profile) return null;
  const topics = topTopics(profile);
  return (
    <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div><span className="block text-xs font-bold uppercase tracking-wider text-muted">Rating</span><strong>{profile.rating ?? "Not supplied"}</strong></div>
        <div><span className="block text-xs font-bold uppercase tracking-wider text-muted">Contests</span><strong>{profile.contests}</strong></div>
        <div><span className="block text-xs font-bold uppercase tracking-wider text-muted">Solved</span><strong>{profile.solvedTotal}</strong></div>
        <div><span className="block text-xs font-bold uppercase tracking-wider text-muted">Rank</span><strong>{profile.rank || "Not supplied"}</strong></div>
      </div>
      {topics.length ? <div className="mt-4"><span className="block text-xs font-bold uppercase tracking-wider text-muted">Top topics</span><div className="mt-2 flex flex-wrap gap-2">{topics.map(([topic, count]) => <span key={topic} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink">{topic} · {count}</span>)}</div></div> : <p className="mt-4 text-xs text-muted">No topic tags were available in the latest snapshot.</p>}
    </div>
  );
}

function optionalNumber(value) {
  return value === "" ? undefined : Number(value);
}

function ProviderCard({ title, badge, children }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-ink">{title}</h2>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted">{badge}</span>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function IntegrationsPage() {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [codeforcesHandle, setCodeforcesHandle] = useState("");
  const [leetcodeHandle, setLeetcodeHandle] = useState("");
  const [leetcodeContent, setLeetcodeContent] = useState('{"solved": []}');
  const [leetcodeFormat, setLeetcodeFormat] = useState("json");
  const [leetcodeRating, setLeetcodeRating] = useState("");
  const [leetcodeContests, setLeetcodeContests] = useState("");
  const [leetcodeRanking, setLeetcodeRanking] = useState("");
  const [leetcodeTotalSolved, setLeetcodeTotalSolved] = useState("");

  const load = useCallback(async () => {
    setState("loading");
    try {
      setData(await getIntegrations());
      setState("ready");
    } catch (loadError) {
      setError(apiErrorMessage(loadError, "Integration status could not be loaded."));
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
      await task();
      setNotice(success);
      await load();
    } catch (actionError) {
      setError(apiErrorMessage(actionError, "The provider request failed."));
    }
  }

  if (state === "loading" && !data) return <main className="grid min-h-[65vh] place-items-center text-sm font-semibold text-muted">Loading integrations...</main>;
  if (state === "error" && !data) return <main className="grid min-h-[65vh] place-items-center px-5 text-center"><div><h1 className="text-2xl font-extrabold">Integrations unavailable</h1><p className="mt-2 text-muted">{error}</p><button className="mt-5 rounded-xl bg-ink px-5 py-3 text-sm font-bold text-white" type="button" onClick={load}>Try again</button></div></main>;

  const github = accountFor(data, "github");
  const codeforces = accountFor(data, "codeforces");
  const leetcode = accountFor(data, "leetcode");
  const codeforcesProfile = codingProfileFor(data, "codeforces");
  const leetcodeProfile = codingProfileFor(data, "leetcode");

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Verified evidence sources</p>
      <h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">Connect your work, safely.</h1>
      <p className="mt-3 max-w-3xl leading-7 text-muted">Provider data remains private. GitHub uses OAuth, Codeforces uses its public API, and LeetCode accepts owner-supplied exports only.</p>
      {error ? <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div> : null}
      {notice ? <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{notice}</div> : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <ProviderCard title="GitHub" badge={github?.syncStatus ?? (data.providers.github.configured ? "not connected" : "setup required")}>
          {github ? <p className="text-sm text-muted">Connected as <strong className="text-ink">@{github.handle}</strong>. {data.repositories.length} repository snapshots.</p> : <p className="text-sm text-muted">OAuth credentials must be configured by the server operator before connection.</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            {!github ? <button disabled={!data.providers.github.configured} type="button" className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={() => action(async () => { window.location.assign(await startGitHubConnection()); }, "Opening GitHub...")}>Connect GitHub</button> : <><button type="button" className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white" onClick={() => action(syncGitHub, "GitHub synced.")}>Sync</button><button type="button" className="rounded-xl border border-red-200 px-4 py-2 text-sm font-bold text-red-700" onClick={() => action(disconnectGitHub, "GitHub disconnected and snapshots removed.")}>Disconnect</button></>}
          </div>
        </ProviderCard>

        <ProviderCard title="Codeforces" badge={codeforces?.syncStatus ?? "public API"}>
          <label htmlFor="codeforces-handle" className="text-sm font-bold text-ink">Public handle</label>
          <input id="codeforces-handle" value={codeforcesHandle} onChange={(event) => setCodeforcesHandle(event.target.value)} placeholder={codeforces?.handle ?? "tourist"} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-brand" />
          <div className="mt-4 flex gap-3"><button type="button" disabled={!codeforcesHandle.trim()} className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={() => action(() => connectCodeforces(codeforcesHandle.trim()), "Codeforces connected and synced.")}>{codeforces ? "Change handle" : "Connect"}</button>{codeforces ? <button type="button" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold" onClick={() => action(syncCodeforces, "Codeforces synced.")}>Sync</button> : null}</div>
          <CodingSummary profile={codeforcesProfile} />
        </ProviderCard>

        <ProviderCard title="LeetCode" badge={leetcode?.syncStatus ?? "manual only"}>
          <p className="text-sm text-muted">No password or session cookie is requested. Imports are marked owner-supplied, not provider-verified.</p>
          <input aria-label="LeetCode handle" value={leetcodeHandle} onChange={(event) => setLeetcodeHandle(event.target.value)} placeholder="LeetCode handle" className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-3" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input aria-label="LeetCode rating" type="number" min="0" value={leetcodeRating} onChange={(event) => setLeetcodeRating(event.target.value)} placeholder="Contest rating" className="rounded-xl border border-slate-300 px-4 py-3" />
            <input aria-label="LeetCode contests" type="number" min="0" value={leetcodeContests} onChange={(event) => setLeetcodeContests(event.target.value)} placeholder="Contests attended" className="rounded-xl border border-slate-300 px-4 py-3" />
            <input aria-label="LeetCode ranking" value={leetcodeRanking} onChange={(event) => setLeetcodeRanking(event.target.value)} placeholder="Global ranking" className="rounded-xl border border-slate-300 px-4 py-3" />
            <input aria-label="LeetCode total solved" type="number" min="0" value={leetcodeTotalSolved} onChange={(event) => setLeetcodeTotalSolved(event.target.value)} placeholder="Total solved" className="rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <select aria-label="Import format" value={leetcodeFormat} onChange={(event) => setLeetcodeFormat(event.target.value)} className="mt-3 w-full rounded-xl border border-slate-300 px-4 py-3"><option value="json">JSON</option><option value="csv">CSV</option></select>
          <textarea aria-label="LeetCode import content" value={leetcodeContent} onChange={(event) => setLeetcodeContent(event.target.value)} rows="4" className="mt-3 w-full rounded-xl border border-slate-300 px-4 py-3 font-mono text-xs" />
          <p className="mt-2 text-xs text-muted">Problem entries may include a <code>tags</code> array (JSON) or pipe-separated <code>tags</code> column (CSV). Those tags become topic evidence.</p>
          <button type="button" disabled={!leetcodeHandle.trim() || !leetcodeContent.trim()} className="mt-3 rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={() => action(() => importLeetCode({ handle: leetcodeHandle.trim(), format: leetcodeFormat, content: leetcodeContent, rating: optionalNumber(leetcodeRating), contests: optionalNumber(leetcodeContests), ranking: leetcodeRanking.trim() || undefined, totalSolved: optionalNumber(leetcodeTotalSolved) }), "LeetCode owner-supplied data imported.")}>Import</button>
          <CodingSummary profile={leetcodeProfile} />
        </ProviderCard>
      </div>

      {data.repositories.length ? <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-xl font-extrabold">GitHub repositories</h2><p className="mt-2 text-sm text-muted">Selecting a repository makes it eligible for your portfolio draft; it remains private until you explicitly publish.</p><div className="mt-5 divide-y divide-slate-200">{data.repositories.map((repository) => <label key={repository._id} className="flex items-start justify-between gap-5 py-4"><span><strong className="block text-ink">{repository.name}</strong><span className="mt-1 block text-sm text-muted">{repository.description || "No repository description."}</span></span><input type="checkbox" checked={repository.publicSelected} onChange={(event) => action(() => setRepositoryVisibility(repository._id, event.target.checked), "Repository selection saved.")} aria-label={`Select ${repository.name} for portfolio`} /></label>)}</div></section> : null}
    </main>
  );
}
