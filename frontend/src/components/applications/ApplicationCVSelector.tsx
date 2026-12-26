"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  FileText,
  LayoutTemplate,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

import CVPreview from "@/components/cv-builder/CVPreview";
import type { CVContent, CVTemplate } from "@/modules/cv/cv.types";
import type { Resume } from "@/modules/resume/resume.types";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useApplicationStore } from "@/modules/applications/application.store";
import {
  APPLICATION_RESUME_MIME_TYPE,
  MAX_APPLICATION_RESUME_SIZE,
  MAX_APPLICATION_RESUME_SIZE_MB,
  validateApplicationResume,
} from "@/modules/applications/application.constants";

// ==========================================
// PROPS
// ==========================================

interface Props {
  content?: CVContent;
  jobTitle?: string;
  template?: CVTemplate;
  onTemplateChange?: (template: CVTemplate) => void;
  onAttach: (resume: Resume, template: CVTemplate) => void | Promise<void>;
  onGeneratingChange?: (generating: boolean) => void;
  disabled?: boolean;
}

// ==========================================
// TEMPLATE OPTIONS
// ==========================================

const DEFAULT_TEMPLATE: CVTemplate = "MODERN_PROFESSIONAL";

const TEMPLATE_OPTIONS: {
  value: CVTemplate;
  label: string;
  description: string;
  accent: string;
}[] = [
  {
    value: "MODERN_PROFESSIONAL",
    label: "Modern Professional",
    description: "Structured and contemporary",
    accent: "bg-indigo-700",
  },
  {
    value: "CREATIVE",
    label: "Creative",
    description: "Expressive, colorful layout",
    accent: "bg-violet-600",
  },
  {
    value: "ATS_FRIENDLY",
    label: "ATS Friendly",
    description: "Simple layout (image PDF export)",
    accent: "bg-slate-700",
  },
  {
    value: "EXECUTIVE",
    label: "Executive",
    description: "Formal and experienced",
    accent: "bg-amber-700",
  },
  {
    value: "FRESH_GRADUATE",
    label: "Fresh Graduate",
    description: "Education-focused layout",
    accent: "bg-cyan-700",
  },
  {
    value: "ELEGANT",
    label: "Elegant",
    description: "Classic, understated style",
    accent: "bg-stone-500",
  },
];

const PREVIEW_WIDTH = 794;
const MAX_CANVAS_PIXELS = 12_000_000;
const MAX_CANVAS_DIMENSION = 16_384;
const ASSET_TIMEOUT = 10_000;

type ExportPhase = "idle" | "generating" | "uploading" | "attaching";

// ==========================================
// ERROR HANDLING
// ==========================================

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    return error.message || "Unable to upload the CV.";
  }

  return error instanceof Error
    ? error.message
    : "Unable to generate the application CV.";
}

// ==========================================
// WAIT FOR FONTS AND IMAGES
// ==========================================

async function waitWithTimeout(
  promise: Promise<unknown>,
  milliseconds: number,
  message: string,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(message)), milliseconds);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function waitForPreview(element: HTMLElement) {
  if (document.fonts?.ready) {
    await waitWithTimeout(
      document.fonts.ready,
      ASSET_TIMEOUT,
      "CV fonts are still loading. Please try again.",
    );
  }

  const images = Array.from(element.querySelectorAll("img"));

  await Promise.all(
    images.map(async (image) => {
      if (!image.getAttribute("src")) return;

      if (image.complete && image.naturalWidth > 0) return;

      if (typeof image.decode === "function") {
        await waitWithTimeout(
          image.decode(),
          ASSET_TIMEOUT,
          "A CV image could not be loaded. Please try again.",
        );
      } else if (!image.complete || !image.naturalWidth) {
        throw new Error("A CV image is unavailable.");
      }
    }),
  );
}

// ==========================================
// SAFE PDF FILENAME
// ==========================================

function createPdfFileName(name: string, jobTitle?: string): string {
  const safeName = [name, jobTitle, "CV"]
    .filter(Boolean)
    .join("-")
    .normalize("NFKD")
    .replace(/[^a-z0-9_-]/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);

  return `${safeName || "application-cv"}.pdf`;
}

// ==========================================
// CREATE PAGINATED IMAGE-BASED PDF
// ==========================================

function createPdfBlob(canvas: HTMLCanvasElement, quality: number): Blob {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const margin = 8;
  const pageWidth = pdf.internal.pageSize.getWidth() - margin * 2;
  const pageHeight = pdf.internal.pageSize.getHeight() - margin * 2;

  const pixelsPerMm = canvas.width / pageWidth;
  const pixelsPerPage = Math.max(1, Math.floor(pageHeight * pixelsPerMm));

  const pageCanvas = document.createElement("canvas");
  const context = pageCanvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to prepare PDF pages.");
  }

  try {
    for (
      let offset = 0, page = 0;
      offset < canvas.height;
      offset += pixelsPerPage, page += 1
    ) {
      const sliceHeight = Math.min(pixelsPerPage, canvas.height - offset);

      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeight;

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, sliceHeight);

      // Capture each slice independently instead of offsetting
      // the entire image across multiple PDF pages.
      context.drawImage(
        canvas,
        0,
        offset,
        canvas.width,
        sliceHeight,
        0,
        0,
        canvas.width,
        sliceHeight,
      );

      if (page > 0) pdf.addPage();

      pdf.addImage(
        pageCanvas.toDataURL("image/jpeg", quality),
        "JPEG",
        margin,
        margin,
        pageWidth,
        sliceHeight / pixelsPerMm,
        undefined,
        "FAST",
      );
    }

    return pdf.output("blob");
  } finally {
    pageCanvas.width = 0;
    pageCanvas.height = 0;
  }
}

// ==========================================
// GENERATE PDF FILE
// ==========================================

async function generatePdfFile(
  element: HTMLElement,
  filename: string,
): Promise<File> {
  await waitForPreview(element);

  const width = Math.max(1, element.scrollWidth);
  const height = Math.max(1, element.scrollHeight);

  // Bound canvas size on long resumes and memory-constrained devices.
  const scale = Math.min(
    2,
    Math.sqrt(MAX_CANVAS_PIXELS / (width * height)),
    MAX_CANVAS_DIMENSION / width,
    MAX_CANVAS_DIMENSION / height,
  );

  if (scale < 1) {
    throw new Error(
      "This CV is too long to export reliably. Shorten the content or upload an existing PDF.",
    );
  }

  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    allowTaint: false,
    logging: false,
    backgroundColor: "#ffffff",
    imageTimeout: ASSET_TIMEOUT,
    windowWidth: Math.max(PREVIEW_WIDTH, width),
    windowHeight: Math.max(1123, height),
    scrollX: 0,
    scrollY: 0,

    // Make the offscreen source visible only inside the capture clone.
    // The actual application UI is never moved or exposed.
    onclone: (clonedDocument) => {
      const clonedPreview = clonedDocument.getElementById(element.id);
      const captureHost = clonedPreview?.parentElement;

      if (!captureHost) return;

      Object.assign(captureHost.style, {
        position: "absolute",
        left: "0",
        top: "0",
        width: `${PREVIEW_WIDTH}px`,
        backgroundColor: "#ffffff",
        pointerEvents: "none",
      });

      // Keep the element in its existing layout tree; moving it out of
      // the clone's tree can break html2canvas's tracked source.
    },
  });

  try {
    if (!canvas.width || !canvas.height) {
      throw new Error("Could not capture the CV preview.");
    }

    // Try smaller JPEG quality levels before rejecting large files.
    for (const quality of [0.92, 0.8, 0.65, 0.5]) {
      const blob = createPdfBlob(canvas, quality);

      if (blob.size > 0 && blob.size <= MAX_APPLICATION_RESUME_SIZE) {
        const file = new File([blob], filename, {
          type: APPLICATION_RESUME_MIME_TYPE,
        });

        const validationError = validateApplicationResume(file);

        if (validationError) {
          throw new Error(validationError);
        }

        return file;
      }
    }

    throw new Error(
      `The generated PDF exceeds ${MAX_APPLICATION_RESUME_SIZE_MB} MB. Try a simpler layout or shorten the content.`,
    );
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

// ==========================================
// COMPONENT
// ==========================================

export default function ApplicationCVSelector({
  content,
  jobTitle,
  template,
  onTemplateChange,
  onAttach,
  onGeneratingChange,
  disabled = false,
}: Props) {
  // ========================================
  // AUTH & STORE
  // ========================================

  const employeeId = useAuthStore((state) =>
    state.isAuthenticated && state.user?.role === "EMPLOYEE"
      ? state.user.id
      : null,
  );

  const uploadApplicationResume = useApplicationStore(
    (state) => state.uploadApplicationResume,
  );

  const uploadingResume = useApplicationStore((state) => state.uploadingResume);

  // ========================================
  // STATE & REFS
  // ========================================

  const instanceId = useId().replace(/[^a-z0-9_-]/gi, "");
  const previewId = `application-cv-preview-${instanceId}`;
  const previewTitleId = `${previewId}-title`;

  const [localTemplate, setLocalTemplate] = useState<CVTemplate>(
    template ?? DEFAULT_TEMPLATE,
  );

  const selectedTemplate = localTemplate;

  const [phase, setPhase] = useState<ExportPhase>("idle");
  const [error, setError] = useState("");

  const dialogRef = useRef<HTMLDialogElement>(null);
  const mountedRef = useRef(false);
  const exportingRef = useRef(false);
  const previewViewportRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const [fitPreview, setFitPreview] = useState(true);

  useEffect(() => {
    const viewport = previewViewportRef.current;
    if (!viewport || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (viewport.clientWidth > 0) {
        setPreviewScale(
          Math.min(
            1,
            Math.max(0.25, (viewport.clientWidth - 32) / PREVIEW_WIDTH),
          ),
        );
      }
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [content]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const exporting = phase !== "idle";
  const busy = disabled || exporting || uploadingResume;

  const fullName = content?.personalInfo?.fullName?.trim() || "";
  const email = content?.personalInfo?.email?.trim() || "";

  const hasRequiredInfo = Boolean(
    fullName && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  );

  const chosenTemplate = TEMPLATE_OPTIONS.find(
    (option) => option.value === selectedTemplate,
  );

  const progressLabel =
    phase === "generating"
      ? "Generating CV..."
      : phase === "uploading"
        ? "Uploading PDF..."
        : phase === "attaching"
          ? "Attaching Resume..."
          : "Generate PDF & Attach";

  // ========================================
  // CHECK CURRENT SESSION
  // ========================================

  function isCurrentEmployee() {
    const auth = useAuthStore.getState();

    return Boolean(
      mountedRef.current &&
      employeeId &&
      auth.isAuthenticated &&
      auth.user?.id === employeeId &&
      auth.user.role === "EMPLOYEE",
    );
  }

  // ========================================
  // TEMPLATE SELECTION
  // ========================================

  function handleTemplateChange(value: CVTemplate) {
    if (busy || exportingRef.current) return;

    if (!TEMPLATE_OPTIONS.some((option) => option.value === value)) {
      return;
    }

    setLocalTemplate(value);
    setError("");
  }

  // ========================================
  // PREVIEW MODAL
  // ========================================

  function openPreview() {
    if (!content || busy || exportingRef.current) return;

    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      setLocalTemplate(template ?? localTemplate);
      setError("");
      setFitPreview(true);
      dialog.showModal();
    }
  }

  function closePreview() {
    if (exportingRef.current) return;
    dialogRef.current?.close();
  }

  // ========================================
  // GENERATE & ATTACH CV
  // ========================================

  async function handleGeneratePDF() {
    if (busy || exportingRef.current || !dialogRef.current?.open) return;

    if (!employeeId || !isCurrentEmployee()) {
      toast.error("Please log in as an employee.");
      return;
    }

    if (!content || !hasRequiredInfo) {
      toast.error("Complete your name and email before generating a CV.");
      return;
    }

    const element = document.getElementById(previewId);

    if (!(element instanceof HTMLElement)) {
      toast.error("CV preview is not ready. Please try again.");
      return;
    }

    exportingRef.current = true;
    setPhase("generating");
    setError("");

    const toastId = toast.loading("Generating your application CV...");

    try {
      // Lock the parent wizard before asynchronous capture begins.
      onGeneratingChange?.(true);

      const file = await generatePdfFile(
        element,
        createPdfFileName(fullName, jobTitle),
      );

      if (!isCurrentEmployee()) {
        toast.dismiss(toastId);
        return;
      }

      setPhase("uploading");
      toast.loading("Uploading your application CV...", { id: toastId });

      // Uses the shared application-only upload endpoint.
      // Does not create a profile CV or change the default resume.
      const uploaded = await uploadApplicationResume(file);

      if (!isCurrentEmployee()) {
        toast.dismiss(toastId);
        return;
      }

      if (!uploaded?.id || !uploaded.fileUrl || !uploaded.createdAt) {
        throw new Error("The uploaded resume details were not returned.");
      }

      // Commit the generated template and resume together in the parent.
      const resume: Resume = {
        id: uploaded.id,
        userId: employeeId,
        title: uploaded.title || file.name.replace(/\.pdf$/i, ""),
        fileUrl: uploaded.fileUrl,
        isDefault: false,
        createdAt: uploaded.createdAt,
      };

      setPhase("attaching");

      await onAttach(resume, selectedTemplate);

      if (!isCurrentEmployee()) {
        toast.dismiss(toastId);
        return;
      }

      onTemplateChange?.(selectedTemplate);
      dialogRef.current?.close();
      toast.success("CV generated and attached to your application.", {
        id: toastId,
      });
    } catch (requestError) {
      if (!isCurrentEmployee()) {
        toast.dismiss(toastId);
        return;
      }

      const message = getErrorMessage(requestError);
      setError(message);
      toast.error(message, { id: toastId });
    } finally {
      exportingRef.current = false;

      if (mountedRef.current) {
        setPhase("idle");
      }

      // Release the wizard lock after success, failure or cancellation.
      onGeneratingChange?.(false);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <>
      <button
        type="button"
        disabled={busy || !content}
        onClick={openPreview}
        aria-haspopup="dialog"
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LayoutTemplate size={18} aria-hidden="true" />
        Create CV
      </button>

      {content && (
        <>
          {/* Preserve the fixed-width capture source independently of the modal zoom. */}
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              left: "-10000px",
              top: 0,
              width: PREVIEW_WIDTH,
              backgroundColor: "#ffffff",
              pointerEvents: "none",
            }}
          >
            <CVPreview
              content={content}
              template={selectedTemplate}
              previewId={previewId}
            />
          </div>

          <dialog
            ref={dialogRef}
            aria-labelledby={previewTitleId}
            onCancel={(event) => {
              if (exportingRef.current) event.preventDefault();
            }}
            className="fixed inset-0 m-auto w-full max-w-[1240px] max-h-[100dvh] overflow-hidden border-0 bg-white p-0 shadow-2xl backdrop:bg-slate-950/60 sm:w-[calc(100%-2rem)] sm:max-h-[88dvh] sm:rounded-2xl sm:border sm:border-slate-200"
          >
            <div className="flex h-[100dvh] flex-col sm:h-[88dvh]">
              <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:flex">
                    <LayoutTemplate size={22} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id={previewTitleId}
                      className="text-lg font-bold text-slate-900 sm:text-xl"
                    >
                      Create your CV
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                      Choose a template and preview your CV using your
                      application details.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={closePreview}
                  aria-label="Close CV builder"
                  className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-40"
                >
                  <X size={22} aria-hidden="true" />
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:overflow-hidden">
                <aside className="border-b border-slate-200 bg-white p-4 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-5">
                  <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                    <p className="break-words text-sm font-semibold text-slate-900">
                      {fullName || "Name not provided"}
                    </p>
                    {jobTitle && (
                      <p className="mt-1 break-words text-xs text-slate-600">
                        {jobTitle}
                      </p>
                    )}
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Automatically filled from your application.
                    </p>
                  </div>
                  <fieldset disabled={busy} className="min-w-0">
                    <legend className="mb-3 text-sm font-bold text-slate-900">
                      Choose CV template
                    </legend>
                    <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 lg:grid-cols-1">
                      {TEMPLATE_OPTIONS.map((option) => {
                        const selected = selectedTemplate === option.value;
                        return (
                          <label
                            key={option.value}
                            className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 transition ${selected ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500" : "border-slate-200 hover:border-blue-300"} ${busy ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                          >
                            <input
                              type="radio"
                              name={`${previewId}-template`}
                              value={option.value}
                              checked={selected}
                              onChange={() =>
                                handleTemplateChange(option.value)
                              }
                              className="size-4 shrink-0 accent-blue-600"
                            />
                            <div
                              aria-hidden="true"
                              className="w-9 shrink-0 overflow-hidden rounded border border-slate-200 bg-white"
                            >
                              <div className={`h-3 ${option.accent}`} />
                              <div className="space-y-1 p-1.5">
                                <div className="h-1 rounded bg-slate-300" />
                                <div className="h-1 w-4/5 rounded bg-slate-200" />
                                <div className="h-1 rounded bg-slate-200" />
                                <div className="h-1 w-2/3 rounded bg-slate-200" />
                              </div>
                            </div>
                            <span className="min-w-0">
                              <span className="block text-xs font-bold leading-5 text-slate-900">
                                {option.label}
                              </span>
                              <span className="block text-[11px] leading-4 text-slate-500">
                                {option.description}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </aside>

                <section className="flex min-h-0 min-w-0 flex-col bg-slate-100">
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Live preview
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {chosenTemplate?.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFitPreview((value) => !value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-700"
                    >
                      {fitPreview ? "Actual size" : "Fit to screen"}
                    </button>
                  </div>
                  <div
                    ref={previewViewportRef}
                    className="min-h-0 min-w-0 flex-1 overflow-auto p-4"
                  >
                    <div
                      className="mx-auto bg-white shadow-sm"
                      style={{
                        width: PREVIEW_WIDTH,
                        zoom: fitPreview ? previewScale : 1,
                      }}
                    >
                      <CVPreview
                        content={content}
                        template={selectedTemplate}
                        previewId={`${previewId}-visible`}
                      />
                    </div>
                  </div>
                </section>
              </div>

              <footer className="shrink-0 space-y-3 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
                {!hasRequiredInfo && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 text-xs text-amber-800"
                  >
                    <AlertCircle
                      size={16}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    Complete your name and email in the application before
                    generating a CV.
                  </p>
                )}
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    <AlertCircle
                      size={17}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <p className="break-words">{error}</p>
                  </div>
                )}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-2 text-xs leading-5 text-slate-500">
                    <FileText
                      size={16}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p>
                      PDF · Up to {MAX_APPLICATION_RESUME_SIZE_MB} MB.
                      Image-based export; upload a text-based PDF if
                      ATS-readable text is required. Saved profile resumes are
                      unchanged.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-stretch gap-2">
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={closePreview}
                      className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:flex-none"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy || !hasRequiredInfo || !employeeId}
                      onClick={() => void handleGeneratePDF()}
                      aria-busy={exporting}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                    >
                      {exporting ? (
                        <Loader2
                          size={18}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Paperclip size={18} aria-hidden="true" />
                      )}
                      {progressLabel}
                    </button>
                  </div>
                </div>
              </footer>
            </div>
          </dialog>
        </>
      )}
    </>
  );
}
