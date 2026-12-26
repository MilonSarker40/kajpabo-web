"use client";

import { useRef, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Resume } from "@/modules/resume/resume.types";
import {
  getResumeExtension,
  MAX_RESUME_FILE_BYTES,
} from "@/modules/resume/resume.constants";

interface Props {
  resume: Pick<
    Resume,
    "id" | "title" | "fileUrl" | "isDefault" | "createdAt" | "cvId"
  >;
  actionLoading: string | null;
  actionType?: "default" | "delete" | null;
  disabled?: boolean;
  onSetDefault: (id: string) => void;
  onDelete: (id: string) => void;
  fileUrl: string;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Dhaka",
      }).format(date);
}

function isSafeUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export default function ResumeCard({
  resume,
  actionLoading,
  actionType,
  disabled = false,
  onSetDefault,
  onDelete,
  fileUrl,
}: Props) {
  const [downloading, setDownloading] = useState(false);
  const downloadLock = useRef(false);
  const valid = isSafeUrl(fileUrl);
  const extension = getResumeExtension(fileUrl || resume.fileUrl);
  const busy = disabled || Boolean(actionLoading);
  const isPdf = extension === "pdf";

  async function download() {
    if (!valid || downloadLock.current) return;
    downloadLock.current = true;
    setDownloading(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30000);
    try {
      // A blob download also works when the file server is on another origin, if CORS permits it.
      const response = await fetch(fileUrl, {
        signal: controller.signal,
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("Download failed.");
      const contentType = response.headers.get("content-type") || "";
      if (contentType.toLowerCase().includes("text/html"))
        throw new Error("The document is unavailable.");
      const blob = await response.blob();
      if (!blob.size || blob.size > MAX_RESUME_FILE_BYTES)
        throw new Error("Unexpected document size.");
      const safe =
        (resume.title || "resume")
          .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
          .trim() || "resume";
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      try {
        anchor.href = url;
        anchor.download = extension ? `${safe}.${extension}` : safe;
        document.body.appendChild(anchor);
        anchor.click();
      } finally {
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }
    } catch {
      toast.error(
        "Download unavailable. Use Preview PDF or Open file to view or save the document.",
      );
    } finally {
      window.clearTimeout(timer);
      downloadLock.current = false;
      setDownloading(false);
    }
  }

  const actionClass =
    "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-45";

  return (
    <article
      className={`min-w-0 rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5 ${resume.isDefault ? "border-indigo-200" : "border-slate-200 hover:border-slate-300"}`}
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <div
          className={`grid size-12 shrink-0 place-items-center rounded-xl ${isPdf ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"}`}
        >
          <FileText size={25} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 break-words text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">
              {resume.title}
            </h3>
            {resume.isDefault && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 size={13} aria-hidden="true" /> Default
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="font-semibold uppercase text-slate-600">
              {extension || "Document"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={13} aria-hidden="true" />{" "}
              {formatDate(resume.createdAt)}
            </span>
            {resume.cvId && <span>CV Builder</span>}
          </div>
        </div>
      </div>

      {!valid && (
        <p role="status" className="mt-3 text-xs text-red-600">
          The file link is unavailable.
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        {valid && (
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={actionClass}
            title="Open document in a new tab"
          >
            <ExternalLink size={15} aria-hidden="true" />{" "}
            {isPdf ? "Preview PDF" : "Open file"}
          </a>
        )}
        <button
          type="button"
          onClick={() => void download()}
          disabled={!valid || downloading}
          className={actionClass}
        >
          {downloading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download size={15} aria-hidden="true" />
          )}{" "}
          Download
        </button>
        {!resume.isDefault && (
          <button
            type="button"
            onClick={() => onSetDefault(resume.id)}
            disabled={busy}
            className={actionClass}
          >
            {actionLoading === resume.id && actionType === "default" ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Star size={15} className="text-amber-600" aria-hidden="true" />
            )}{" "}
            Set default
          </button>
        )}
        <button
          type="button"
          onClick={() => onDelete(resume.id)}
          disabled={busy}
          className="ml-auto inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {actionLoading === resume.id && actionType === "delete" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 size={15} aria-hidden="true" />
          )}{" "}
          Delete
        </button>
      </div>
    </article>
  );
}
