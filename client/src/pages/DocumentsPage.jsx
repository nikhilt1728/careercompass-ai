import { useCallback, useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/apiClient.js";
import {
  confirmResume,
  deleteCertificate,
  deleteResume,
  downloadUrl,
  listDocuments,
  reviewResume,
  updateCertificate,
  uploadCertificate,
  uploadResume,
} from "../lib/documentApi.js";

function Status({ value }) {
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted">{value.replaceAll("_", " ")}</span>;
}

export function DocumentsPage() {
  const [documents, setDocuments] = useState({ resumes: [], certificates: [] });
  const [loadState, setLoadState] = useState("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [editingResume, setEditingResume] = useState(null);
  const [certificateFile, setCertificateFile] = useState(null);
  const [certificate, setCertificate] = useState({ title: "", issuer: "", issueDate: "", expiryDate: "", credentialUrl: "" });

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      setDocuments(await listDocuments());
      setLoadState("ready");
    } catch (loadError) {
      setError(apiErrorMessage(loadError, "Documents could not be loaded."));
      setLoadState("error");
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
      setError(apiErrorMessage(actionError, "The document action failed."));
    }
  }

  if (loadState === "loading" && !documents.resumes.length && !documents.certificates.length) return <main className="grid min-h-[65vh] place-items-center text-sm font-semibold text-muted">Loading private documents...</main>;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand">Private evidence vault</p>
      <h1 className="mt-3 text-4xl font-black tracking-[-0.03em] text-ink">Review every extracted claim.</h1>
      <p className="mt-3 max-w-3xl leading-7 text-muted">Uploads are private. Parsed resume text cannot contribute evidence until you review and confirm it; certificates remain owner-supplied unless independently verified later.</p>
      {error ? <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</div> : null}
      {notice ? <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-success">{notice}</div> : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-extrabold">Resume versions</h2>
          <p className="mt-2 text-sm text-muted">PDF or DOCX, maximum 5 MB.</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row"><input aria-label="Resume file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)} className="min-w-0 flex-1 text-sm" /><button type="button" disabled={!resumeFile} className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={() => action(() => uploadResume(resumeFile), "Resume uploaded. Review its text below.")}>Upload</button></div>
          <div className="mt-6 space-y-4">{documents.resumes.length ? documents.resumes.map((resume) => <article key={resume._id} className="rounded-2xl border border-slate-200 p-5"><div className="flex items-start justify-between gap-4"><div><strong className="text-ink">Version {resume.version}: {resume.originalName}</strong><p className="mt-1 text-xs text-muted">{Math.ceil(resume.size / 1024)} KB · extracted with {resume.extraction.method.replace("_", " ")}</p></div><Status value={resume.status} /></div><div className="mt-4 flex flex-wrap gap-3"><button className="text-sm font-bold text-brand" type="button" onClick={() => setEditingResume({ ...resume })}>Review text</button><a className="text-sm font-bold text-brand" href={downloadUrl("resumes", resume._id)}>Download</a>{resume.status !== "confirmed" ? <button className="text-sm font-bold text-success" type="button" onClick={() => action(() => confirmResume(resume._id), "Resume confirmed.")}>Confirm</button> : null}<button className="text-sm font-bold text-red-700" type="button" onClick={() => action(() => deleteResume(resume._id), "Resume deleted.")}>Delete</button></div></article>) : <p className="text-sm text-muted">No resume versions uploaded.</p>}</div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-extrabold">Certificates</h2>
          <p className="mt-2 text-sm text-muted">PDF, PNG, or JPEG. Dates and issuer are owner-reviewed metadata.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2"><input aria-label="Certificate title" placeholder="Certificate title" value={certificate.title} onChange={(event) => setCertificate({ ...certificate, title: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><input aria-label="Certificate issuer" placeholder="Issuer" value={certificate.issuer} onChange={(event) => setCertificate({ ...certificate, issuer: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3" /><label className="text-xs font-bold text-muted">Issue date<input type="date" value={certificate.issueDate} onChange={(event) => setCertificate({ ...certificate, issueDate: event.target.value })} className="mt-1 block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-ink" /></label><label className="text-xs font-bold text-muted">Expiry date<input type="date" value={certificate.expiryDate} onChange={(event) => setCertificate({ ...certificate, expiryDate: event.target.value })} className="mt-1 block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-ink" /></label><input aria-label="Credential URL" type="url" placeholder="Credential URL (optional)" value={certificate.credentialUrl} onChange={(event) => setCertificate({ ...certificate, credentialUrl: event.target.value })} className="rounded-xl border border-slate-300 px-4 py-3 sm:col-span-2" /><input aria-label="Certificate file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(event) => setCertificateFile(event.target.files?.[0] ?? null)} className="text-sm sm:col-span-2" /><button type="button" disabled={!certificateFile || !certificate.title || !certificate.issuer} className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-40 sm:col-span-2" onClick={() => action(() => uploadCertificate(certificateFile, certificate), "Certificate uploaded for review.")}>Upload certificate</button></div>
          <div className="mt-6 space-y-4">{documents.certificates.length ? documents.certificates.map((item) => <article key={item._id} className="rounded-2xl border border-slate-200 p-5"><div className="flex justify-between gap-4"><div><strong>{item.title}</strong><p className="mt-1 text-sm text-muted">{item.issuer} · {item.verification.state.replace("_", " ")}</p></div><Status value={item.status} /></div><div className="mt-4 flex flex-wrap gap-3"><a className="text-sm font-bold text-brand" href={downloadUrl("certificates", item._id)}>Download</a>{item.status !== "confirmed" ? <button type="button" className="text-sm font-bold text-success" onClick={() => action(() => updateCertificate(item._id, { title: item.title, issuer: item.issuer, issueDate: item.issueDate?.slice(0, 10) ?? "", expiryDate: item.expiryDate?.slice(0, 10) ?? "", credentialUrl: item.credentialUrl, publicSelected: item.publicSelected, confirmed: true }), "Certificate metadata confirmed.")}>Confirm metadata</button> : null}<button type="button" className="text-sm font-bold text-red-700" onClick={() => action(() => deleteCertificate(item._id), "Certificate deleted.")}>Delete</button></div></article>) : <p className="text-sm text-muted">No certificates uploaded.</p>}</div>
        </section>
      </div>

      {editingResume ? <div className="fixed inset-0 z-20 grid place-items-center bg-slate-950/60 p-5" role="dialog" aria-modal="true" aria-labelledby="resume-review-title"><div className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-3xl bg-white p-6 sm:p-8"><h2 id="resume-review-title" className="text-2xl font-extrabold">Review extracted resume text</h2><p className="mt-2 text-sm text-muted">Correct parser mistakes. Confirmation means you reviewed this text; it does not independently verify every claim.</p><textarea value={editingResume.extractedText} onChange={(event) => setEditingResume({ ...editingResume, extractedText: event.target.value })} rows="18" className="mt-5 w-full rounded-xl border border-slate-300 p-4 font-mono text-sm" /><textarea value={editingResume.ownerNotes ?? ""} onChange={(event) => setEditingResume({ ...editingResume, ownerNotes: event.target.value })} placeholder="Owner notes (optional)" rows="3" className="mt-3 w-full rounded-xl border border-slate-300 p-4 text-sm" /><div className="mt-5 flex justify-end gap-3"><button type="button" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold" onClick={() => setEditingResume(null)}>Cancel</button><button type="button" className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-white" onClick={() => action(async () => { await reviewResume(editingResume._id, { extractedText: editingResume.extractedText, ownerNotes: editingResume.ownerNotes ?? "" }); setEditingResume(null); }, "Resume review saved.")}>Save review</button></div></div></div> : null}
    </main>
  );
}
