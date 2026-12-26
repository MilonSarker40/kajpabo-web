"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  Loader2,
  Sparkles,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

import { useCVs } from "@/modules/cv/hooks/useCVs";
import type { CVTemplate } from "@/modules/cv/cv.types";
import CVTemplateSelector, {
  CVTemplateThumbnail,
} from "@/components/cv-builder/CVTemplateSelector";
import { profileApi } from "@/modules/profile/profile.api";

import {
  createEmptyCVContent,
  mapProfileToCVContent,
} from "@/modules/cv/cv-profile.mapper";

import {
  DEFAULT_CV_TEMPLATE,
  MAX_CVS,
  CV_TEMPLATES,
} from "@/modules/cv/cv.constants";

// ==========================================
// HELPERS
// ==========================================

function formatDate(date?: string) {
  if (!date) return "Recently";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Recently";
  }

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(parsedDate);
}

function formatTemplate(template: string) {
  const selectedTemplate = CV_TEMPLATES.find((item) => item.value === template);

  return selectedTemplate?.label ?? template.replaceAll("_", " ");
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function CVBuilderPage() {
  const router = useRouter();

  const { cvs, loading, submitting, error, createCV, deleteCV } = useCVs();

  const [selectedTemplate, setSelectedTemplate] =
    useState<CVTemplate>(DEFAULT_CV_TEMPLATE);

  const [createError, setCreateError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());

  // ==========================================
  // CREATE CV
  // ==========================================

  const handleCreateCV = async () => {
    setCreateError(null);
    setDeleteError(null);

    if (submitting) return;

    if (cvs.length >= MAX_CVS) {
      setCreateError(`You can create a maximum of ${MAX_CVS} CVs.`);
      return;
    }

    try {
      let content = createEmptyCVContent();

      // Profile information is optional.
      // If profile loading fails, create an empty CV instead.
      try {
        const user = await profileApi.getMyProfile();

        if (user) {
          content = mapProfileToCVContent(user);
        }
      } catch (profileError) {
        console.warn(
          "Could not load profile information. Creating an empty CV.",
          profileError,
        );
      }

      const newCV = await createCV({
        title: "My Professional CV",
        template: selectedTemplate,
        content,
      });

      if (!newCV) {
        setCreateError("Failed to create CV. Please try again.");
        return;
      }

      router.push(`/dashboard/employee/cv-builder/${newCV.id}/edit`);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : "Failed to create CV. Please try again.",
      );
    }
  };

  // ==========================================
  // DELETE CV
  // ==========================================

  const handleDeleteCV = async (id: string, title: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    if (deletingIds.has(id)) return;

    setDeleteError(null);

    setDeletingIds((previous) => {
      const next = new Set(previous);
      next.add(id);
      return next;
    });

    try {
      await deleteCV(id);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Failed to delete CV. Please try again.",
      );
    } finally {
      setDeletingIds((previous) => {
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
    }
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-8">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <FileText size={21} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">CV Builder</h1>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Create, customize and manage your professional CVs.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateCV}
          disabled={loading || submitting || cvs.length >= MAX_CVS}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}

          {submitting ? "Creating CV..." : "Create New CV"}
        </button>
      </div>

      {/* ERROR MESSAGES */}

      {(createError || deleteError || error) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" />

          <p className="text-sm text-red-700">
            {createError || deleteError || error}
          </p>
        </div>
      )}

      {/* CV STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-2">
        {/* TOTAL CVS */}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Total CVs</p>

              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                {cvs.length}

                <span className="ml-1 text-base font-medium text-slate-400">
                  / {MAX_CVS}
                </span>
              </h2>
            </div>

            <div className="flex size-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText size={24} />
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${Math.min((cvs.length / MAX_CVS) * 100, 100)}%`,
              }}
            />
          </div>

          <p className="mt-2 text-xs text-slate-400">
            {Math.max(MAX_CVS - cvs.length, 0)} CV slots remaining
          </p>
        </div>

        {/* STATUS */}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                CV Builder Status
              </p>

              <h2 className="mt-2 text-xl font-bold text-slate-900">
                {cvs.length > 0 ? "Ready to use" : "Get started"}
              </h2>
            </div>

            <div className="flex size-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
              {cvs.length > 0 ? (
                <CheckCircle2 size={24} />
              ) : (
                <Sparkles size={24} />
              )}
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            {cvs.length > 0
              ? "Your CVs are saved and ready to edit."
              : "Create your first CV using professional templates."}
          </p>
        </div>
      </div>

      {/* AVAILABLE TEMPLATES */}
      <div className="min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <CVTemplateSelector
          value={selectedTemplate}
          onChange={setSelectedTemplate}
          disabled={submitting}
        />
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-slate-900">
              {formatTemplate(selectedTemplate)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {cvs.length >= MAX_CVS
                ? "Delete an existing CV to free up a slot."
                : "Create a new CV with your selected design."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateCV}
            disabled={loading || submitting || cvs.length >= MAX_CVS}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            {submitting ? "Creating CV..." : "Create CV with this template"}
          </button>
        </div>
      </div>

      {/* LOADING */}

      {loading && cvs.length === 0 && (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <Loader2 className="size-9 animate-spin text-indigo-600" />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading your CVs...
          </p>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && cvs.length === 0 && (
        <div className="flex items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-white p-5">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
            <FileText size={24} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">No saved CVs yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose a template above to create your first CV.
            </p>
          </div>
        </div>
      )}

      {/* CV LIST */}

      {cvs.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Your CV Collection
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage and update your saved CVs.
              </p>
            </div>

            <span className="text-xs font-medium text-slate-400">
              {cvs.length} {cvs.length === 1 ? "CV" : "CVs"} created
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {cvs.map((cv) => {
              const isDeleting = deletingIds.has(cv.id);

              return (
                <article
                  key={cv.id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* SAVED CV PREVIEW */}
                  <Link
                    href={`/dashboard/employee/cv-builder/${cv.id}/edit`}
                    aria-label={`Edit ${cv.title}`}
                    className="relative flex justify-center overflow-hidden bg-slate-100 px-6 py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                  >
                    <div className="w-full max-w-[185px]">
                      <CVTemplateThumbnail
                        template={cv.template}
                        content={cv.content}
                      />
                    </div>
                    <span className="absolute right-3 top-3 rounded-full border border-indigo-100 bg-white px-3 py-1 text-[10px] font-semibold text-indigo-700 shadow-sm">
                      {formatTemplate(cv.template)}
                    </span>
                  </Link>

                  {/* CARD CONTENT */}

                  <div className="p-5">
                    <h3
                      className="truncate text-lg font-bold text-slate-900"
                      title={cv.title}
                    >
                      {cv.title}
                    </h3>

                    <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                      <CalendarDays size={15} />

                      <span>Updated {formatDate(cv.updatedAt)}</span>
                    </div>

                    {/* ACTIONS */}

                    <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
                      <Link
                        href={`/dashboard/employee/cv-builder/${cv.id}/edit`}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        <Pencil size={15} />
                        Edit CV
                        <ArrowRight size={14} />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDeleteCV(cv.id, cv.title)}
                        disabled={isDeleting}
                        aria-label={`Delete ${cv.title}`}
                        title="Delete CV"
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-red-200 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
