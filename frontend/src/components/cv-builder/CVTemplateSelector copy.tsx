"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import {
  Check,
  Eye,
  LayoutTemplate,
  X,
  ArrowRight,
  Star,
  Sparkles,
} from "lucide-react";

import { CV_TEMPLATES } from "@/modules/cv/cv.constants";
import type { CVContent, CVTemplate } from "@/modules/cv/cv.types";

import CVPreview from "./CVPreview";

interface CVTemplateSelectorProps {
  value: CVTemplate;
  onChange: (template: CVTemplate) => void;
  content: CVContent;
}

const templateStyles: Record<
  CVTemplate,
  {
    header: string;
    accent: string;
    line: string;
    sidebar?: string;
    layout: "classic" | "sidebar" | "minimal" | "creative";
  }
> = {
  MODERN_PROFESSIONAL: {
    header: "bg-slate-800",
    accent: "bg-indigo-600",
    line: "bg-slate-200",
    layout: "classic",
  },
  CREATIVE: {
    header: "bg-purple-700",
    accent: "bg-pink-500",
    line: "bg-purple-100",
    sidebar: "bg-purple-50",
    layout: "creative",
  },
  ATS_FRIENDLY: {
    header: "bg-white",
    accent: "bg-slate-800",
    line: "bg-slate-200",
    layout: "minimal",
  },
  EXECUTIVE: {
    header: "bg-slate-950",
    accent: "bg-amber-600",
    line: "bg-amber-100",
    layout: "classic",
  },
  FRESH_GRADUATE: {
    header: "bg-blue-700",
    accent: "bg-blue-600",
    line: "bg-blue-100",
    sidebar: "bg-blue-50",
    layout: "sidebar",
  },
  ELEGANT: {
    header: "bg-stone-800",
    accent: "bg-rose-700",
    line: "bg-stone-200",
    layout: "minimal",
  },
};

function TemplateThumbnail({ template }: { template: CVTemplate }) {
  const style = templateStyles[template];

  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <div
        className={`${style.header} rounded-sm p-3 ${
          template === "ATS_FRIENDLY" ? "border-b-2 border-slate-800" : ""
        }`}
      >
        <div
          className={`mb-2 h-2 w-2/3 rounded-full ${
            template === "ATS_FRIENDLY" ? "bg-slate-800" : "bg-white"
          }`}
        />

        <div
          className={`h-1.5 w-1/2 rounded-full ${
            template === "ATS_FRIENDLY" ? "bg-slate-400" : "bg-white/60"
          }`}
        />

        <div className="mt-3 flex flex-wrap gap-1">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={`h-1 w-8 rounded-full ${
                template === "ATS_FRIENDLY" ? "bg-slate-300" : "bg-white/40"
              }`}
            />
          ))}
        </div>
      </div>

      <div
        className={`mt-3 flex gap-2 ${
          style.layout === "sidebar" ? "flex-row" : "flex-col"
        }`}
      >
        {style.layout === "sidebar" && (
          <div className="w-[30%] space-y-2">
            <div className={`h-16 rounded-sm ${style.sidebar}`} />
            <div className={`h-1.5 w-full rounded ${style.accent}`} />
            <div className={`h-1 w-4/5 rounded ${style.line}`} />
            <div className={`h-1 w-full rounded ${style.line}`} />
            <div className={`h-1 w-3/4 rounded ${style.line}`} />
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-3">
          {["PROFILE", "EXPERIENCE", "EDUCATION", "SKILLS"].map(
            (section, index) => (
              <div key={section}>
                <div className="mb-1 flex items-center gap-1">
                  <div className={`h-1 w-1 rounded-full ${style.accent}`} />

                  <div className="text-[5px] font-bold tracking-wider text-slate-700">
                    {section}
                  </div>
                </div>

                <div className={`mb-1 h-1 rounded ${style.line}`} />

                <div className="space-y-1">
                  <div
                    className={`h-1 rounded ${
                      index === 0 ? "w-full" : "w-5/6"
                    } bg-slate-200`}
                  />

                  <div className="h-1 w-4/5 rounded bg-slate-200" />

                  {index !== 3 && (
                    <div className="h-1 w-2/3 rounded bg-slate-100" />
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      </div>

      {style.layout === "creative" && (
        <div className="absolute bottom-0 right-0 h-12 w-12 rounded-tl-full bg-pink-100/70" />
      )}

      {template === "EXECUTIVE" && (
        <div className="absolute bottom-3 left-3 right-3 h-0.5 bg-amber-600" />
      )}

      {template === "ELEGANT" && (
        <div className="absolute bottom-3 left-3 right-3 border-t border-stone-300" />
      )}
    </div>
  );
}

export default function CVTemplateSelector({
  value,
  onChange,
  content,
}: CVTemplateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [previewTemplate, setPreviewTemplate] = useState<CVTemplate | null>(
    null,
  );

  // Prevent document access during server-side rendering.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const sortedTemplates = useMemo(() => {
    return [...CV_TEMPLATES].sort(
      (a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)),
    );
  }, []);

  const selectedTemplate = CV_TEMPLATES.find((item) => item.value === value);

  const activePreview = CV_TEMPLATES.find(
    (item) => item.value === previewTemplate,
  );

  const handleClose = () => {
    setIsOpen(false);
    setPreviewTemplate(null);
  };

  const handleSelect = (template: CVTemplate) => {
    onChange(template);
    handleClose();
  };

  return (
    <>
      {/* SELECTED TEMPLATE */}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Choose CV Template
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select a professional design for your CV.
          </p>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 sm:flex-row sm:items-center">
          <div className="w-24 shrink-0">
            <TemplateThumbnail template={value} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Check className="size-4 text-indigo-600" />

              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                Currently Selected
              </span>

              {selectedTemplate?.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase text-amber-700">
                  <Star className="size-3 fill-current" />
                  Featured
                </span>
              )}
            </div>

            <h3 className="font-bold text-slate-900">
              {selectedTemplate?.label}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {selectedTemplate?.description}
            </p>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              <LayoutTemplate className="size-4" />
              Choose CV Template
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </section>

      {/* MODALS RENDERED DIRECTLY INSIDE DOCUMENT BODY */}

      {mounted &&
        createPortal(
          <>
            {/* GALLERY MODAL */}

            {isOpen && (
              <div
                className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    handleClose();
                  }
                }}
              >
                <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        CV Template Gallery
                      </h2>

                      <p className="mt-1 text-xs text-slate-500">
                        Choose a design that matches your professional style.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleClose}
                      aria-label="Close template gallery"
                      className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
                    >
                      <X className="size-5" />
                    </button>
                  </div>

                  <div className="border-b border-amber-100 bg-amber-50/50 px-5 py-3 sm:px-6">
                    <div className="flex items-center gap-2">
                      <Sparkles className="size-4 text-amber-600" />

                      <h3 className="text-sm font-bold text-slate-800">
                        Featured Templates
                      </h3>

                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        {CV_TEMPLATES.filter((item) => item.isFeatured).length}{" "}
                        Featured
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {sortedTemplates.map((item) => {
                        const active = value === item.value;

                        return (
                          <div
                            key={item.value}
                            className={`overflow-hidden rounded-xl border-2 transition ${
                              active
                                ? "border-indigo-600 bg-indigo-50/40 shadow-md"
                                : item.isFeatured
                                  ? "border-amber-200 bg-white hover:border-amber-400 hover:shadow-md"
                                  : "border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md"
                            }`}
                          >
                            <div className="relative bg-slate-100 p-3">
                              <TemplateThumbnail template={item.value} />

                              {item.isFeatured && (
                                <div className="absolute left-5 top-5 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-1 text-[9px] font-bold uppercase text-white shadow">
                                  <Star className="size-3 fill-current" />
                                  Featured
                                </div>
                              )}

                              {active && (
                                <div className="absolute right-5 top-5 flex size-7 items-center justify-center rounded-full bg-indigo-600 text-white shadow">
                                  <Check className="size-4" />
                                </div>
                              )}
                            </div>

                            <div className="p-3">
                              <h3 className="text-sm font-bold text-slate-900">
                                {item.label}
                              </h3>

                              <p className="mt-1 min-h-10 text-xs leading-5 text-slate-500">
                                {item.description}
                              </p>

                              <div className="mt-3 flex flex-col gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPreviewTemplate(item.value)}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                  <Eye className="size-3.5" />
                                  Preview
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSelect(item.value)}
                                  disabled={active}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-default disabled:bg-indigo-100 disabled:text-indigo-700"
                                >
                                  {active ? (
                                    <>
                                      <Check className="size-3.5" />
                                      Selected
                                    </>
                                  ) : (
                                    "Select Template"
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3 sm:px-6">
                    <p className="text-xs text-slate-500">
                      {CV_TEMPLATES.length} professional templates available
                    </p>

                    <button
                      type="button"
                      onClick={handleClose}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ACTUAL CV PREVIEW MODAL */}

            {activePreview && (
              <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/80 p-2 backdrop-blur-sm sm:p-5">
                <div className="flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">
                          {activePreview.label}
                        </h3>

                        {activePreview.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-700">
                            <Star className="size-3 fill-current" />
                            Featured
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        Your actual CV content with this template design.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(null)}
                      aria-label="Close preview"
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                      <X className="size-5" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-auto bg-slate-100 p-3 sm:p-6">
                    <div className="mx-auto w-full max-w-[794px]">
                      <CVPreview
                        content={content}
                        template={activePreview.value}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(null)}
                      className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Back to Gallery
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelect(activePreview.value)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Check className="size-4" />
                      Use This Template
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>,
          document.body,
        )}
    </>
  );
}
