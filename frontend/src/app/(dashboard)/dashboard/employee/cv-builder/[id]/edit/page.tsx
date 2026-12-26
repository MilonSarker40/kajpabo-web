"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  RotateCcw,
  Save,
} from "lucide-react";
import { useCVs } from "@/modules/cv/hooks/useCVs";
import { useCVStore } from "@/modules/cv/cv.store";
import type { CVContent, CVTemplate } from "@/modules/cv/cv.types";
import CVEditor, {
  getCVValidationIssue,
} from "@/components/cv-builder/CVEditor";
import CVDownloadButton from "@/components/cv-builder/CVDownloadButton";

const BACK_URL = "/dashboard/employee/cv-builder";
const MAX_CV_TITLE = 150;

type CVForm = { title: string; template: CVTemplate; content: CVContent };
const serialize = (form: CVForm) => JSON.stringify(form);

function EditCVWorkspace({ id }: { id: string }) {
  const { fetchCVById, updateCV, clearError } = useCVs(false);
  const [form, setForm] = useState<CVForm | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const mounted = useRef(false);
  const saveLock = useRef(false);
  const exportLock = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setForm(null);
    setSavedSnapshot("");
    setSavedAt(null);
    setLoadError("");
    setSaveError("");
    clearError();

    async function load() {
      try {
        const cv = await fetchCVById(id);
        if (!active) return;
        if (!cv || cv.id !== id) {
          setLoadError(
            useCVStore.getState().error || "This CV is unavailable.",
          );
          return;
        }
        const next = {
          title: cv.title,
          content: cv.content,
          template: cv.template,
        };
        setForm(next);
        setSavedSnapshot(serialize(next));
        setSavedAt(cv.updatedAt);
      } catch (error) {
        if (active)
          setLoadError(
            error instanceof Error ? error.message : "Unable to load CV.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [id, retry, fetchCVById, clearError]);

  const dirty = form !== null && serialize(form) !== savedSnapshot;
  const busy = saving || exporting;

  useEffect(() => {
    if (!dirty) return;
    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [dirty]);

  function changeForm(patch: Partial<CVForm>) {
    if (saveLock.current || exportLock.current) return;
    setSaveError("");
    setForm((previous) => (previous ? { ...previous, ...patch } : previous));
  }

  function showError(message: string) {
    if (!mounted.current) return;
    setSaveError(message);
    requestAnimationFrame(() =>
      errorRef.current?.scrollIntoView({ block: "nearest" }),
    );
  }

  async function persistCV(): Promise<boolean> {
    if (!form || saveLock.current) return false;
    const title = form.title.trim();

    if (title.length < 2 || title.length > MAX_CV_TITLE) {
      showError(`CV title must contain 2–${MAX_CV_TITLE} characters.`);
      return false;
    }

    const issue = getCVValidationIssue(form.content);
    if (issue) {
      showError(`Step ${issue.step + 1}: ${issue.message}`);
      return false;
    }

    setSaveError("");
    const payload = { title, template: form.template, content: form.content };

    if (serialize(payload) === savedSnapshot) {
      setForm(payload);
      return true;
    }

    saveLock.current = true;
    setSaving(true);
    clearError();

    try {
      const updatedCV = await updateCV(id, payload);
      if (!updatedCV || updatedCV.id !== id) {
        showError(
          useCVStore.getState().error || "Unable to save CV. Please try again.",
        );
        return false;
      }
      if (!mounted.current) return false;

      const next = {
        title: updatedCV.title,
        template: updatedCV.template,
        content: updatedCV.content,
      };
      // Commit the saved data to the mounted preview before the export callback returns.
      flushSync(() => {
        setForm(next);
        setSavedSnapshot(serialize(next));
        setSavedAt(updatedCV.updatedAt);
      });
      return true;
    } catch (error) {
      showError(error instanceof Error ? error.message : "Unable to save CV.");
      return false;
    } finally {
      saveLock.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  function handleExportingChange(value: boolean) {
    exportLock.current = value;
    if (mounted.current) setExporting(value);
  }

  function handleBack(event: MouseEvent<HTMLAnchorElement>) {
    if (busy || saveLock.current || exportLock.current) {
      event.preventDefault();
      return;
    }
    if (
      dirty &&
      !window.confirm("You have unsaved changes. Leave without saving?")
    ) {
      event.preventDefault();
    }
  }

  if (loading) {
    return (
      <section aria-busy="true" className="mx-auto max-w-6xl space-y-6 pb-8">
        <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 h-12 animate-pulse rounded-xl bg-slate-100" />
        </div>
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white">
          <Loader2
            className="size-8 animate-spin text-indigo-600"
            aria-hidden="true"
          />
          <p role="status" className="text-sm font-medium text-slate-500">
            Loading your CV…
          </p>
        </div>
      </section>
    );
  }

  if (!form || loadError) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-14">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-50 text-red-600">
          <AlertCircle size={26} aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-xl font-bold text-slate-900">
          CV unavailable
        </h1>
        <p
          role="alert"
          className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500"
        >
          {loadError ||
            "This CV may have been deleted, or you may not have access."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={BACK_URL}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to CV Builder
          </Link>
          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </button>
        </div>
      </section>
    );
  }

  const saveTime =
    savedAt && !Number.isNaN(Date.parse(savedAt))
      ? new Intl.DateTimeFormat("en-BD", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Dhaka",
        }).format(new Date(savedAt))
      : null;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 pb-10">
      <Link
        href={BACK_URL}
        onClick={handleBack}
        aria-disabled={busy}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to CV Builder
      </Link>

      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText size={24} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Edit CV
              </h1>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Update your information, choose a design and export your CV.
              </p>
              <div
                role="status"
                className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-medium"
              >
                {busy ? (
                  <span className="inline-flex items-center gap-1.5 text-indigo-700">
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    {exporting ? "Preparing export…" : "Saving changes…"}
                  </span>
                ) : dirty ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <Clock3 size={14} aria-hidden="true" /> Unsaved changes
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 size={14} aria-hidden="true" /> All changes
                    saved
                  </span>
                )}
                {saveTime && (
                  <span className="text-slate-500">· {saveTime}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <CVDownloadButton
              cvId={id}
              title={form.title}
              previewId="cv-preview"
              disabled={busy}
              beforeExport={persistCV}
              onExportingChange={handleExportingChange}
            />
            <button
              type="button"
              onClick={() => {
                if (!exportLock.current && !saveLock.current) void persistCV();
              }}
              disabled={busy || !dirty}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save size={17} aria-hidden="true" />
              )}
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </header>

      {saveError && (
        <div
          ref={errorRef}
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700"
        >
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Check your CV information</p>
            <p>{saveError}</p>
          </div>
        </div>
      )}

      <fieldset disabled={busy} aria-busy={busy} className="min-w-0 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <label
              htmlFor="cv-title"
              className="text-sm font-semibold text-slate-800"
            >
              CV title
            </label>
            <span className="text-xs tabular-nums text-slate-500">
              {form.title.length}/{MAX_CV_TITLE}
            </span>
          </div>
          <input
            id="cv-title"
            value={form.title}
            onChange={(event) => changeForm({ title: event.target.value })}
            minLength={2}
            maxLength={MAX_CV_TITLE}
            placeholder="e.g. Frontend Developer CV"
            required
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-50"
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Use a recognizable name. Titles longer than 100 characters are
            shortened when uploaded to My Resumes.
          </p>
        </section>
        <CVEditor
          initialContent={form.content}
          template={form.template}
          onChange={(content) => changeForm({ content })}
          onTemplateChange={(template) => changeForm({ template })}
        />
      </fieldset>
    </main>
  );
}

export default function EditCVPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  if (!id) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p role="alert" className="text-sm text-red-600">
          Invalid CV ID.
        </p>
        <Link
          href={BACK_URL}
          className="mt-3 inline-block text-sm font-semibold text-indigo-600"
        >
          Back to CV Builder
        </Link>
      </div>
    );
  }
  return <EditCVWorkspace key={id} id={id} />;
}
