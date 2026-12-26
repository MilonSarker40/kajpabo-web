"use client";

import { useId, useMemo, useRef, useState } from "react";
import Link from "next/link";

import {
  FileText,
  ExternalLink,
  CheckCircle2,
  Star,
  AlertCircle,
  FolderOpen,
  X,
} from "lucide-react";

import type { ApplicationResume } from "@/modules/applications/application.types";

import { getResumeFileUrl } from "@/modules/resume/resume.api";

// ==========================================
// PROPS
// ==========================================

interface ResumeSelectorProps {
  resumes: ApplicationResume[];

  value: string;

  onChange: (value: string) => void;

  disabled?: boolean;

  className?: string;
}

// ==========================================
// SELECTABLE RESUME
// ==========================================

interface SelectableResume extends ApplicationResume {
  previewUrl: string;

  isApplicationUpload: boolean;
}

// ==========================================
// RESOLVE RESUME URL
// ==========================================

function resolveResumeUrl(fileUrl: string): string {
  if (typeof fileUrl !== "string" || !fileUrl.trim()) {
    return "";
  }

  try {
    const resolvedUrl = getResumeFileUrl(fileUrl.trim());

    if (!resolvedUrl) {
      return "";
    }

    const url = new URL(resolvedUrl);

    const isHttpUrl = url.protocol === "http:" || url.protocol === "https:";

    if (!isHttpUrl || url.username || url.password) {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

// ==========================================
// CHECK PDF FILE
// ==========================================

function isPdfResume(previewUrl: string): boolean {
  try {
    const url = new URL(previewUrl);

    return url.pathname.toLowerCase().endsWith(".pdf");
  } catch {
    return false;
  }
}

// ==========================================
// CHECK APPLICATION-ONLY RESUME
// ==========================================

function isApplicationResume(previewUrl: string): boolean {
  try {
    const url = new URL(previewUrl);

    const backendUrl = new URL(
      resolveResumeUrl("/uploads/application-resumes/"),
    );

    return (
      url.origin === backendUrl.origin &&
      /^\/uploads\/application-resumes\/[a-z0-9._-]+\.pdf$/i.test(url.pathname)
    );
  } catch {
    return false;
  }
}

// ==========================================
// PREPARE SELECTABLE RESUMES
// ==========================================

function prepareResumes(
  resumes: ApplicationResume[],

  selectedUrl: string,
): SelectableResume[] {
  const uniqueResumes = new Map<string, SelectableResume>();

  for (const resume of resumes) {
    if (!resume.id || !resume.fileUrl) {
      continue;
    }

    const previewUrl = resolveResumeUrl(resume.fileUrl);

    if (!previewUrl || !isPdfResume(previewUrl)) {
      continue;
    }

    const preparedResume: SelectableResume = {
      ...resume,

      previewUrl,

      isApplicationUpload: isApplicationResume(previewUrl),
    };

    const existing = uniqueResumes.get(previewUrl);

    // Preserve the exact currently selected
    // fileUrl when duplicate URLs exist.

    if (
      !existing ||
      resume.fileUrl === selectedUrl ||
      (existing.fileUrl !== selectedUrl &&
        resume.isDefault &&
        !existing.isDefault)
    ) {
      uniqueResumes.set(previewUrl, preparedResume);
    }
  }

  // Default resume first.

  return Array.from(uniqueResumes.values()).sort(
    (a, b) => Number(b.isDefault) - Number(a.isDefault),
  );
}

// ==========================================
// RESUME SELECTOR
// ==========================================

export default function ResumeSelector({
  resumes,
  value,
  onChange,
  disabled = false,
  className = "",
}: ResumeSelectorProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState("");
  const availableResumes = useMemo(
    () => prepareResumes(resumes, value),
    [resumes, value],
  );
  const selectedResume = availableResumes.find(
    (resume) => resume.fileUrl === value,
  );
  const invalid = Boolean(value) && !selectedResume;
  const pendingResume = availableResumes.find(
    (resume) => resume.fileUrl === pending,
  );

  function openPicker() {
    if (disabled || !availableResumes.length || dialogRef.current?.open) return;
    setPending(selectedResume?.fileUrl ?? availableResumes[0]?.fileUrl ?? "");
    dialogRef.current?.showModal();
  }

  function confirmSelection() {
    if (disabled || !pendingResume) return;
    onChange(pendingResume.fileUrl);
    dialogRef.current?.close();
  }

  const actionClass =
    "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className={["min-w-0 space-y-3", className].join(" ")}>
      <div
        className={`rounded-xl border p-4 sm:p-5 ${selectedResume ? "border-emerald-200 bg-emerald-50/40" : invalid ? "border-amber-200 bg-amber-50/40" : "border-dashed border-slate-300 bg-slate-50/50"}`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${selectedResume ? "bg-emerald-100 text-emerald-700" : "bg-white text-slate-500"}`}
            >
              <FileText size={23} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="break-words text-sm font-semibold text-slate-900">
                  {selectedResume
                    ? selectedResume.title || "PDF resume"
                    : invalid
                      ? "Resume unavailable"
                      : "No resume attached"}
                </p>
                {selectedResume?.isDefault && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Star size={12} aria-hidden="true" /> Default
                  </span>
                )}
              </div>
              {selectedResume ? (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  {selectedResume.isApplicationUpload
                    ? "Attached for this application"
                    : "Saved PDF selected"}
                </p>
              ) : (
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {invalid
                    ? "Choose a different PDF or clear this selection."
                    : "Choose a saved PDF, upload one, or create a CV."}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedResume && (
              <a
                href={selectedResume.previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={actionClass}
              >
                <ExternalLink size={14} aria-hidden="true" /> View PDF
              </a>
            )}
            {availableResumes.length > 0 && (
              <button
                type="button"
                onClick={openPicker}
                disabled={disabled}
                aria-haspopup="dialog"
                className={actionClass}
              >
                <FolderOpen size={15} aria-hidden="true" />
                {selectedResume ? "Change" : "Choose saved PDF"}
              </button>
            )}
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                disabled={disabled}
                className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500 disabled:opacity-50"
              >
                <X size={15} aria-hidden="true" /> Remove
              </button>
            )}
          </div>
        </div>
        {invalid && (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 text-xs leading-5 text-amber-800"
          >
            <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
            Your previously selected resume is not available.
          </p>
        )}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-xl max-h-[85dvh] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/60"
        onCancel={(event) => {
          if (disabled) event.preventDefault();
        }}
      >
        <div className="flex max-h-[85dvh] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h3
                id={`${id}-title`}
                className="text-lg font-bold text-slate-900"
              >
                Choose a resume
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Select one PDF to attach to this application.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              disabled={disabled}
              aria-label="Close resume picker"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <fieldset
            disabled={disabled}
            className="min-h-0 space-y-3 overflow-y-auto p-5"
          >
            <legend className="sr-only">Available PDF resumes</legend>
            {availableResumes.map((resume) => (
              <div
                key={resume.previewUrl}
                className={`flex items-center gap-3 rounded-xl border p-3 ${pending === resume.fileUrl ? "border-blue-500 bg-blue-50" : "border-slate-200"}`}
              >
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name={`${id}-resume`}
                    value={resume.fileUrl}
                    checked={pending === resume.fileUrl}
                    onChange={() => setPending(resume.fileUrl)}
                    className="size-4 shrink-0 accent-blue-600"
                  />
                  <FileText
                    size={21}
                    className="shrink-0 text-blue-600"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-semibold text-slate-800">
                      {resume.title || "PDF resume"}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {resume.isDefault
                        ? "Default resume"
                        : resume.isApplicationUpload
                          ? "Application-only PDF"
                          : "Saved PDF"}
                    </span>
                  </span>
                </label>
                <a
                  href={resume.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Preview ${resume.title || "resume"}`}
                  className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-white hover:text-blue-700"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            ))}
            {!availableResumes.length && (
              <p className="text-sm text-slate-500">
                No saved PDF resumes available.
              </p>
            )}
          </fieldset>
          <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-100 p-4">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              disabled={disabled}
              className={actionClass}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmSelection}
              disabled={disabled || !pendingResume}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <CheckCircle2 size={16} aria-hidden="true" /> Use selected resume
            </button>
          </footer>
        </div>
      </dialog>
      {!availableResumes.length && (
        <Link
          href="/dashboard/employee/resumes"
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
        >
          Manage saved resumes <ExternalLink size={12} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
