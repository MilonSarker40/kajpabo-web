"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  HardDrive,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useResumes } from "@/modules/resume/hooks/useResumes";
import { getResumeFileUrl } from "@/modules/resume/resume.api";
import {
  MAX_RESUMES,
  getResumeExtension,
} from "@/modules/resume/resume.constants";
import type { Resume } from "@/modules/resume/resume.types";
import ResumeUpload from "@/components/resume/ResumeUpload";
import ResumeList from "@/components/resume/ResumeList";

type Filter = "ALL" | "PDF" | "WORD";

function ResumeWorkspace() {
  const {
    resumes,
    loading,
    refreshing,
    uploading,
    actionLoading,
    actionType,
    error,
    uploadResume,
    setDefaultResume,
    deleteResume,
    refreshResumes,
  } = useResumes();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmLock = useRef(false);
  const [deleting, setDeleting] = useState(false);

  const busy = uploading || Boolean(actionLoading) || refreshing || loading;
  const remaining = Math.max(0, MAX_RESUMES - resumes.length);
  const percentage = Math.min(
    100,
    Math.round((resumes.length / MAX_RESUMES) * 100),
  );
  const defaultResume = resumes.find((resume) => resume.isDefault);
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = Boolean(normalizedQuery) || filter !== "ALL";

  const visible = resumes.filter((resume) => {
    const extension = getResumeExtension(resume.fileUrl);
    const matchesType =
      filter === "ALL" ||
      (filter === "PDF"
        ? extension === "pdf"
        : ["doc", "docx"].includes(extension));
    return (
      matchesType &&
      (!normalizedQuery || resume.title.toLowerCase().includes(normalizedQuery))
    );
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (deleteTarget && !dialog.open) dialog.showModal();
    if (!deleteTarget && dialog.open) dialog.close();
  }, [deleteTarget]);

  function openDelete(id: string) {
    if (busy) return;
    const target = resumes.find((resume) => resume.id === id);
    if (target) setDeleteTarget(target);
  }

  function closeDelete() {
    if (confirmLock.current) return;
    setDeleteTarget(null);
  }

  async function confirmDelete() {
    if (!deleteTarget || confirmLock.current || busy) return;
    confirmLock.current = true;
    setDeleting(true);
    try {
      if (await deleteResume(deleteTarget.id)) setDeleteTarget(null);
    } finally {
      confirmLock.current = false;
      setDeleting(false);
    }
  }

  const statusLabel = loading ? "…" : `${resumes.length} of ${MAX_RESUMES}`;

  return (
    <main className="mx-auto w-full max-w-7xl min-w-0 space-y-6 pb-10">
      <Link
        href="/dashboard/employee/profile"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to profile
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Resumes
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Manage the documents you use for job applications.
          </p>
        </div>
        <Link
          href="/dashboard/employee/cv-builder"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <FileText size={17} aria-hidden="true" /> CV Builder{" "}
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <HardDrive size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500">
                Resume storage
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900">
                {statusLabel}
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Used slots</span>
            <span>{loading ? "…" : `${remaining} available`}</span>
          </div>
          <div
            role="progressbar"
            aria-label="Resume storage"
            aria-valuemin={0}
            aria-valuemax={MAX_RESUMES}
            aria-valuenow={Math.min(MAX_RESUMES, resumes.length)}
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all motion-reduce:transition-none"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck size={21} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-500">
                Default resume
              </p>
              <p className="mt-1 break-words text-lg font-bold text-slate-900 [overflow-wrap:anywhere]">
                {loading ? "Loading…" : defaultResume?.title || "Not selected"}
              </p>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {defaultResume
                  ? "Selected by default for job applications."
                  : "Upload a resume or select one from your documents."}
              </p>
            </div>
          </div>
        </section>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <div className="flex min-w-0 flex-1 gap-2 text-sm leading-6 text-red-700">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshResumes(true)}
            disabled={busy}
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Your documents
            </h2>
            <button
              type="button"
              onClick={() => void refreshResumes(true)}
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-45"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
                aria-hidden="true"
              />{" "}
              Refresh
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="relative min-w-[150px] flex-1">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                aria-label="Search resumes by title"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search resumes…"
                className="w-full rounded-lg border border-transparent bg-slate-50 py-2.5 pl-9 pr-9 text-sm outline-none focus:border-indigo-300 focus:bg-white"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-slate-500 hover:bg-slate-100"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
            <label className="sr-only" htmlFor="resume-filter">
              File format
            </label>
            <select
              id="resume-filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value as Filter)}
              className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="ALL">All formats</option>
              <option value="PDF">PDF</option>
              <option value="WORD">Word documents</option>
            </select>
          </div>
          {filtered && !loading && (
            <p role="status" className="text-xs text-slate-500">
              {visible.length} matching{" "}
              {visible.length === 1 ? "resume" : "resumes"}
            </p>
          )}

          {error && resumes.length === 0 && !loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-7 text-center text-sm text-slate-500">
              The resume list could not be loaded. Retry to see your documents.
            </div>
          ) : (
            <ResumeList
              resumes={visible}
              loading={loading}
              actionLoading={actionLoading}
              actionType={actionType}
              disabled={busy}
              getFileUrl={getResumeFileUrl}
              filtered={filtered}
              onClearFilter={() => {
                setFilter("ALL");
                setQuery("");
              }}
              onSetDefault={(id) => {
                if (!busy) void setDefaultResume(id);
              }}
              onDelete={openDelete}
            />
          )}
        </section>

        <aside className="min-w-0 space-y-4">
          <ResumeUpload
            onUpload={uploadResume}
            uploading={uploading}
            disabled={
              busy || Boolean(error && !resumes.length) || remaining === 0
            }
          />
          {remaining === 0 && !loading && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-800"
            >
              All 10 resume slots are in use. Delete an unused resume before
              uploading another.
            </div>
          )}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              Document guidelines
            </h2>
            <ul className="mt-3 space-y-2.5">
              {[
                "Maximum 10 resumes per account",
                "PDF, DOC and DOCX files up to 5 MB",
                "One default resume at a time",
                "Resumes attached to applications may not be deletable",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs leading-5 text-slate-600"
                >
                  <CheckCircle2
                    size={14}
                    className="mt-0.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />{" "}
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-resume-title"
        aria-describedby="delete-resume-description"
        onCancel={(event) => {
          event.preventDefault();
          closeDelete();
        }}
        onClose={() => {
          if (!confirmLock.current) setDeleteTarget(null);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/40"
      >
        <div className="p-6">
          <div className="grid size-12 place-items-center rounded-xl bg-red-50 text-red-600">
            <Trash2 size={24} aria-hidden="true" />
          </div>
          <h2
            id="delete-resume-title"
            className="mt-4 text-lg font-bold text-slate-900"
          >
            Delete resume?
          </h2>
          <p
            id="delete-resume-description"
            className="mt-2 break-words text-sm leading-6 text-slate-600 [overflow-wrap:anywhere]"
          >
            <strong>{deleteTarget?.title}</strong> will be removed from My
            Resumes. This action cannot be undone.
          </p>
          {deleteTarget?.isDefault && (
            <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              This is your default resume. If another resume is available, the
              server will select a replacement.
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDelete}
              disabled={deleting}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void confirmDelete()}
              disabled={deleting || busy}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50"
            >
              {deleting ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Trash2 size={16} aria-hidden="true" />
              )}
              {deleting ? "Deleting…" : "Delete resume"}
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}

export default function ResumeManagementPage() {
  const userId = useAuthStore((state) =>
    state.isAuthenticated ? state.user?.id : undefined,
  );
  return <ResumeWorkspace key={userId || "guest"} />;
}
