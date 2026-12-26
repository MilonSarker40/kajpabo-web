"use client";

import { FileText, SearchX } from "lucide-react";
import type { Resume } from "@/modules/resume/resume.types";
import ResumeCard from "./ResumeCard";

interface Props {
  resumes: Array<
    Pick<
      Resume,
      "id" | "title" | "fileUrl" | "isDefault" | "createdAt" | "cvId"
    >
  >;
  loading: boolean;
  actionLoading: string | null;
  actionType?: "default" | "delete" | null;
  disabled?: boolean;
  filtered?: boolean;
  onClearFilter?: () => void;
  onSetDefault: (id: string) => void;
  onDelete: (id: string) => void;
  getFileUrl: (fileUrl: string) => string;
}

export default function ResumeList({
  resumes,
  loading,
  actionLoading,
  actionType,
  disabled,
  filtered,
  onClearFilter,
  onSetDefault,
  onDelete,
  getFileUrl,
}: Props) {
  if (loading)
    return (
      <div role="status" aria-label="Loading resumes" className="space-y-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex gap-3">
              <div className="size-12 rounded-xl bg-slate-100" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-4 w-2/3 rounded bg-slate-100" />
                <div className="h-3 w-1/3 rounded bg-slate-100" />
              </div>
            </div>
            <div className="mt-4 h-9 rounded-lg bg-slate-50" />
          </div>
        ))}
      </div>
    );

  if (!resumes.length)
    return (
      <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
          {filtered ? (
            <SearchX size={26} aria-hidden="true" />
          ) : (
            <FileText size={27} aria-hidden="true" />
          )}
        </div>
        <h3 className="mt-4 text-base font-bold text-slate-900">
          {filtered ? "No matching resumes" : "No resumes yet"}
        </h3>
        <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
          {filtered
            ? "Try another search or clear the filter."
            : "Upload a resume or export one from CV Builder to get started."}
        </p>
        {filtered && onClearFilter && (
          <button
            type="button"
            onClick={onClearFilter}
            className="mt-4 rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Clear filter
          </button>
        )}
      </div>
    );

  return (
    <div className="space-y-3">
      {resumes.map((resume) => {
        let url = "";
        try {
          url = getFileUrl(resume.fileUrl);
        } catch {
          /* show unavailable link in the card */
        }
        return (
          <ResumeCard
            key={resume.id}
            resume={resume}
            fileUrl={url}
            actionLoading={actionLoading}
            actionType={actionType}
            disabled={disabled}
            onSetDefault={onSetDefault}
            onDelete={onDelete}
          />
        );
      })}
    </div>
  );
}
