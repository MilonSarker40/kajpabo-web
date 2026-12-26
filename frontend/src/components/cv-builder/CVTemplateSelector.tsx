"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Eye,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";

import { CV_TEMPLATES } from "@/modules/cv/cv.constants";
import type { CVContent, CVTemplate } from "@/modules/cv/cv.types";
import CVPreview from "./CVPreview";

interface CVTemplateSelectorProps {
  value: CVTemplate;
  onChange: (template: CVTemplate) => void;
  content?: CVContent;
  disabled?: boolean;
}

const DOCUMENT_WIDTH = 794;
const DOCUMENT_HEIGHT = 1123;

// Sample data only for comparing designs. Never saved to the user's CV.
const SAMPLE_CONTENT: CVContent = {
  personalInfo: {
    fullName: "Alex Morgan",
    professionalTitle: "Frontend Developer",
    email: "alex@example.com",
    city: "Dhaka",
    country: "Bangladesh",
    summary:
      "A detail-oriented developer who builds accessible, responsive web applications and enjoys solving practical problems.",
  },
  experience: [
    {
      company: "Example Studio",
      position: "Frontend Developer",
      employmentType: "FULL_TIME",
      startDate: "2023-01",
      currentlyWorking: true,
      description:
        "Built responsive features and collaborated with product and design teams.",
    },
  ],
  education: [
    {
      institution: "Example University",
      degree: "Bachelor of Computer Science",
      startDate: "2018",
      endDate: "2022",
    },
  ],
  skills: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Git"],
  projects: [
    {
      name: "Job Search Platform",
      description:
        "A responsive platform for discovering career opportunities.",
      technologies: ["React", "TypeScript"],
    },
  ],
  certifications: [
    { name: "Web Development", issuingOrganization: "Example Institute" },
  ],
  languages: [
    { name: "Bangla", proficiency: "Native" },
    { name: "English", proficiency: "Professional" },
  ],
  references: null,
};

const TEMPLATE_DETAILS: Record<
  CVTemplate,
  { description: string; color: string }
> = {
  MODERN_PROFESSIONAL: {
    description: "Structured sections with an indigo gradient header.",
    color: "#3730a3",
  },
  CREATIVE: {
    description: "An expressive purple header with a centered profile.",
    color: "#a21caf",
  },
  ATS_FRIENDLY: {
    description: "A straightforward, single-column monochrome design.",
    color: "#334155",
  },
  EXECUTIVE: {
    description: "An understated gold accent for experienced professionals.",
    color: "#a16207",
  },
  FRESH_GRADUATE: {
    description: "A blue-cyan header with education prioritized.",
    color: "#0e7490",
  },
  ELEGANT: {
    description: "Classic serif typography with refined neutral details.",
    color: "#78716c",
  },
};

const focusClass =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

interface ScaledCVProps {
  template: CVTemplate;
  content: CVContent;
  thumbnail?: boolean;
}

// Displays the real React CV as a miniature A4 document. No image files required.
function ScaledCV({ template, content, thumbnail = false }: ScaledCVProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const documentRef = useRef<HTMLDivElement>(null);
  const previewId = useId();
  const [metrics, setMetrics] = useState({
    width: 0,
    height: DOCUMENT_HEIGHT,
  });

  useEffect(() => {
    const frame = frameRef.current;
    const document = documentRef.current;
    if (!frame || !document) return;

    const measure = () => {
      const width = frame.clientWidth;
      const height = Math.max(DOCUMENT_HEIGHT, document.offsetHeight);

      setMetrics((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height },
      );
    };

    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(document);

    return () => observer.disconnect();
  }, [template, content]);

  const scale = Math.min(metrics.width / DOCUMENT_WIDTH, 1);

  return (
    <div
      ref={frameRef}
      className={`relative w-full overflow-hidden bg-white ${thumbnail ? "aspect-[794/1123]" : "mx-auto max-w-[794px]"}`}
      style={
        thumbnail
          ? undefined
          : { height: Math.ceil((scale || 1) * metrics.height) }
      }
    >
      <div
        ref={documentRef}
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: DOCUMENT_WIDTH,
          transform: `scale(${scale})`,
          visibility: scale > 0 ? "visible" : "hidden",
          pointerEvents: thumbnail ? "none" : undefined,
        }}
      >
        <CVPreview
          content={content}
          template={template}
          previewId={previewId}
        />
      </div>
    </div>
  );
}

export function CVTemplateThumbnail({
  template,
  content = SAMPLE_CONTENT,
}: {
  template: CVTemplate;
  content?: CVContent;
}) {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-sm border border-slate-200 bg-white shadow-sm"
    >
      <ScaledCV template={template} content={content} thumbnail />
    </div>
  );
}

export default function CVTemplateSelector({
  value,
  onChange,
  content,
  disabled = false,
}: CVTemplateSelectorProps) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [preview, setPreview] = useState<CVTemplate | null>(null);
  const [showSample, setShowSample] = useState(
    !content?.personalInfo?.fullName?.trim(),
  );
  const [actualSize, setActualSize] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();
  const modalPreviewId = useId();

  const selectedTemplate = CV_TEMPLATES.find((item) => item.value === value);
  const previewTemplate = CV_TEMPLATES.find((item) => item.value === preview);
  const hasPersonalContent = Boolean(content?.personalInfo?.fullName?.trim());

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (galleryOpen && !dialog.open) {
      dialog.showModal();
    } else if (!galleryOpen && dialog.open) {
      dialog.close();
    }
  }, [galleryOpen]);

  function openGallery() {
    setPreview(null);
    setGalleryOpen(true);
  }

  function openPreview(template: CVTemplate) {
    setShowSample(!hasPersonalContent);
    setActualSize(false);
    setPreview(template);
  }

  function closeGallery() {
    setGalleryOpen(false);
    setPreview(null);
  }

  function backToGallery() {
    setPreview(null);
  }

  function selectTemplate(template: CVTemplate) {
    if (disabled) return;
    onChange(template);
    closeGallery();
  }

  const previewContent = !showSample && content ? content : SAMPLE_CONTENT;

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          CV Templates
        </h2>
        <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
          {CV_TEMPLATES.length} templates available
        </span>
      </div>

      <div className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="w-24 shrink-0 sm:w-28">
          <CVTemplateThumbnail template={value} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
            <Check size={14} aria-hidden="true" />
            Selected template
          </p>
          <h3 className="mt-1.5 text-lg font-bold text-slate-900">
            {selectedTemplate?.label ?? value}
          </h3>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            {TEMPLATE_DETAILS[value]?.description}
          </p>
          <button
            type="button"
            onClick={openGallery}
            aria-haspopup="dialog"
            aria-expanded={galleryOpen}
            className={`mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 ${focusClass}`}
          >
            <LayoutTemplate size={17} aria-hidden="true" />
            Choose your CV template
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClose={closeGallery}
        onCancel={closeGallery}
        className="fixed inset-0 m-auto max-h-[94dvh] w-[calc(100%-1rem)] max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65"
      >
        {galleryOpen && !previewTemplate && (
          <div className="flex max-h-[94dvh] flex-col">
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
              <div>
                <h2
                  id={dialogTitleId}
                  className="flex items-center gap-2 text-xl font-bold text-slate-900"
                >
                  <LayoutTemplate
                    size={20}
                    className="text-indigo-600"
                    aria-hidden="true"
                  />
                  Choose your CV template
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {CV_TEMPLATES.length} professional templates · Click any
                  design to preview.
                </p>
              </div>
              <button
                type="button"
                onClick={closeGallery}
                aria-label="Close template gallery"
                className={`grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 ${focusClass}`}
              >
                <X size={20} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6">
              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {CV_TEMPLATES.map((item) => {
                  const active = value === item.value;
                  const details = TEMPLATE_DETAILS[item.value];

                  return (
                    <article
                      key={item.value}
                      className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white transition-shadow hover:shadow-md ${active ? "border-indigo-500 ring-1 ring-indigo-500" : "border-slate-200"}`}
                    >
                      <div className="relative flex items-center justify-center bg-slate-100 px-5 pb-5 pt-8 sm:px-6">
                        <div className="w-full max-w-[260px]">
                          <CVTemplateThumbnail template={item.value} />
                        </div>

                        <button
                          type="button"
                          aria-label={`Preview ${item.label}`}
                          onClick={() => openPreview(item.value)}
                          className={`absolute inset-0 rounded-t-2xl ${focusClass}`}
                        >
                          <span className="sr-only">Preview {item.label}</span>
                        </button>

                        {active && (
                          <span className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                            <Check size={13} aria-hidden="true" /> Selected
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: details.color }}
                            aria-hidden="true"
                          />
                          <h3 className="text-[15px] font-bold text-slate-900">
                            {item.label}
                          </h3>
                        </div>
                        <p className="mb-4 mt-1.5 text-sm leading-5 text-slate-500">
                          {details.description}
                        </p>

                        <div className="mt-auto grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openPreview(item.value)}
                            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 ${focusClass}`}
                          >
                            <Eye size={15} aria-hidden="true" /> Preview
                          </button>
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => selectTemplate(item.value)}
                            disabled={active || disabled}
                            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold ${focusClass} ${active ? "bg-indigo-50 text-indigo-700" : "bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"}`}
                          >
                            {active && <Check size={15} aria-hidden="true" />}
                            {active ? "Selected" : "Use template"}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
              <p className="flex items-center gap-2 text-sm text-slate-600">
                <Check
                  size={16}
                  className="text-indigo-600"
                  aria-hidden="true"
                />
                Selected:{" "}
                <strong className="text-slate-900">
                  {selectedTemplate?.label ?? value}
                </strong>
              </p>
              <button
                type="button"
                onClick={closeGallery}
                className={`rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${focusClass}`}
              >
                Done
              </button>
            </footer>
          </div>
        )}

        {galleryOpen && previewTemplate && (
          <div className="flex max-h-[94dvh] flex-col">
            <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={backToGallery}
                  className={`mb-2 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-indigo-600 hover:text-indigo-800 ${focusClass}`}
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  Back to templates
                </button>
                <h2
                  id={dialogTitleId}
                  className="text-lg font-bold text-slate-900"
                >
                  {previewTemplate.label}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {showSample ? "Sample information" : "Your CV information"} ·
                  A4 preview
                </p>
              </div>
              <button
                type="button"
                onClick={closeGallery}
                aria-label="Close CV preview"
                className={`grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 ${focusClass}`}
              >
                <X size={20} />
              </button>

              <div className="flex w-full flex-wrap items-center gap-2">
                {hasPersonalContent && (
                  <div className="flex rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      aria-pressed={showSample}
                      onClick={() => setShowSample(true)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium ${showSample ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600"} ${focusClass}`}
                    >
                      Sample CV
                    </button>
                    <button
                      type="button"
                      aria-pressed={!showSample}
                      onClick={() => setShowSample(false)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium ${!showSample ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600"} ${focusClass}`}
                    >
                      My CV
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setActualSize((previous) => !previous)}
                  aria-pressed={actualSize}
                  className={`ml-auto inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 ${focusClass}`}
                >
                  {actualSize ? (
                    <Minimize2 size={14} />
                  ) : (
                    <Maximize2 size={14} />
                  )}
                  {actualSize ? "Fit to screen" : "Actual size"}
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-3 sm:p-6">
              {actualSize ? (
                <div className="mx-auto w-[794px] shadow-sm">
                  <CVPreview
                    template={previewTemplate.value}
                    content={previewContent}
                    previewId={modalPreviewId}
                  />
                </div>
              ) : (
                <div className="mx-auto w-full max-w-[794px] shadow-sm">
                  <ScaledCV
                    template={previewTemplate.value}
                    content={previewContent}
                  />
                </div>
              )}
            </div>

            <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-200 bg-white p-4 sm:px-6">
              <button
                type="button"
                onClick={closeGallery}
                className={`rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${focusClass}`}
              >
                Close
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => selectTemplate(previewTemplate.value)}
                className={`inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 ${focusClass}`}
              >
                <Check size={16} />{" "}
                {value === previewTemplate.value
                  ? "Keep this template"
                  : "Use this template"}
              </button>
            </footer>
          </div>
        )}
      </dialog>
    </section>
  );
}
