import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getPublicPortfolio, publicResumeUrl } from "../lib/portfolioApi.js";

function codingTopics(item) {
  return Object.entries(item.topicCounts ?? {})
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 8);
}

const themeClasses = { slate: "bg-slate-950 text-slate-100", blue: "bg-blue-950 text-blue-50", emerald: "bg-emerald-950 text-emerald-50" };

export function PublicPortfolioPage() {
  const { slug } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let active = true;
    getPublicPortfolio(slug).then((result) => { if (active) { setPortfolio(result); document.title = result.seo.title; } }).catch(() => { if (active) setMissing(true); });
    return () => { active = false; };
  }, [slug]);
  if (missing) return <main className="grid min-h-[75vh] place-items-center bg-slate-950 px-5 text-center text-white"><div><h1 className="text-4xl font-black">Portfolio not found</h1><p className="mt-3 text-slate-300">It may be private or unpublished.</p></div></main>;
  if (!portfolio) return <main className="grid min-h-[75vh] place-items-center bg-slate-950 text-sm font-semibold text-white">Loading public portfolio...</main>;
  const sections = {
    skills: portfolio.skills.length ? <PublicSection title="Evidence-backed skills"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{portfolio.skills.map((skill) => <article key={skill.id} className="rounded-2xl border border-white/15 bg-white/5 p-5"><h3 className="font-extrabold">{skill.name}</h3><p className="mt-2 text-sm opacity-75">{skill.sourceLabel}</p><p className="mt-2 text-xs uppercase tracking-wider opacity-60">{skill.provenance.replaceAll("_", " ")} · strength {skill.strength}/5</p></article>)}</div></PublicSection> : null,
    projects: portfolio.repositories.length ? <PublicSection title="Selected projects"><div className="grid gap-4 lg:grid-cols-2">{portfolio.repositories.map((repo) => <a key={repo.id} href={repo.url} target="_blank" rel="noreferrer" className="rounded-2xl border border-white/15 bg-white/5 p-5 transition hover:bg-white/10"><h3 className="font-extrabold">{repo.name}</h3><p className="mt-2 text-sm opacity-75">{repo.description || "No description supplied."}</p><p className="mt-3 text-xs opacity-60">{repo.topics.join(" · ")}</p></a>)}</div></PublicSection> : null,
    coding: portfolio.coding.length ? <PublicSection title="Coding profiles"><div className="grid gap-4 sm:grid-cols-2">{portfolio.coding.map((item) => { const topics = codingTopics(item); return <article key={item.provider} className="rounded-2xl border border-white/15 bg-white/5 p-5"><h3 className="font-extrabold capitalize">{item.provider} · @{item.handle}</h3><p className="mt-3 text-sm opacity-75">{item.solvedTotal} solved · {item.contests} contests{item.rating !== null && item.rating !== undefined ? ` · rating ${item.rating}` : ""}</p>{item.rank ? <p className="mt-2 text-xs opacity-70">Rank: {item.rank}</p> : null}{topics.length ? <div className="mt-3 flex flex-wrap gap-2">{topics.map(([topic, count]) => <span key={topic} className="rounded-full border border-white/15 px-2 py-1 text-xs opacity-75">{topic} · {count}</span>)}</div> : null}<p className="mt-3 text-xs opacity-60">{item.provenance.replaceAll("_", " ")}</p></article>; })}</div></PublicSection> : null,
    certificates: portfolio.certificates.length ? <PublicSection title="Certificates"><div className="grid gap-4 sm:grid-cols-2">{portfolio.certificates.map((item) => <article key={item.id} className="rounded-2xl border border-white/15 bg-white/5 p-5"><h3 className="font-extrabold">{item.title}</h3><p className="mt-2 text-sm opacity-75">{item.issuer}</p><p className="mt-2 text-xs opacity-60">{item.verification.state.replaceAll("_", " ")}</p></article>)}</div></PublicSection> : null,
  };
  return <main className={`min-h-screen ${themeClasses[portfolio.theme]}`}><div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24"><header><p className="text-sm font-bold uppercase tracking-[0.25em] opacity-60">CareerCompass portfolio</p><h1 className="mt-5 text-5xl font-black tracking-[-0.04em] sm:text-7xl">{portfolio.profile.fullName}</h1><p className="mt-4 text-xl opacity-80">{portfolio.profile.headline}</p><p className="mt-6 max-w-3xl text-base leading-8 opacity-70">{portfolio.summary}</p><div className="mt-6 flex flex-wrap gap-4 text-sm font-bold">{portfolio.profile.location ? <span>{portfolio.profile.location}</span> : null}{portfolio.profile.email ? <a href={`mailto:${portfolio.profile.email}`}>{portfolio.profile.email}</a> : null}{portfolio.profile.phone ? <span>{portfolio.profile.phone}</span> : null}{portfolio.resumeDownload ? <a href={publicResumeUrl(portfolio.slug)}>Download resume</a> : null}</div>{Object.keys(portfolio.profile.links).length ? <div className="mt-5 flex flex-wrap gap-4 text-sm">{Object.entries(portfolio.profile.links).filter(([, url]) => url).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-4">{label}</a>)}</div> : null}</header>{portfolio.sectionOrder.map((section) => <div key={section}>{sections[section]}</div>)}<footer className="mt-20 border-t border-white/15 pt-8 text-xs opacity-50">Published {new Date(portfolio.publishedAt).toLocaleDateString()} · Evidence provenance preserved by CareerCompass AI</footer></div></main>;
}

function PublicSection({ title, children }) {
  return <section className="mt-16"><h2 className="text-2xl font-extrabold">{title}</h2><div className="mt-6">{children}</div></section>;
}
