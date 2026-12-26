"use client";

import { useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";
import { resumeApi } from "@/modules/resume/resume.api";

interface CVDownloadButtonProps {
  cvId: string;
  title: string;
  previewId?: string;
  disabled?: boolean;
  /** Return false if validation or saving the current CV fails. */
  beforeExport?: () => Promise<boolean>;
  onExportingChange?: (exporting: boolean) => void;
}

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const A4_WIDTH_PX = 794;
// Floor to whole CSS pixels to avoid a fractional-height extra blank page.
const A4_HEIGHT_PX = Math.floor((A4_WIDTH_PX * 297) / 210) - 1;
const ASSET_TIMEOUT_MS = 15_000;
const MODERN_COLOR_PATTERN = /\b(?:oklch|oklab|lch|lab|color-mix|color)\s*\(/gi;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message: unknown = error.response?.data?.message;
    if (typeof message === "string") return message;
  }
  return error instanceof Error
    ? error.message
    : "Unable to complete the export.";
}

function toRgb(value: string, ctx: CanvasRenderingContext2D): string {
  // Two sentinel values distinguish a rejected assignment from a valid black color.
  ctx.fillStyle = "#010203";
  ctx.fillStyle = value;
  const first = ctx.fillStyle;
  ctx.fillStyle = "#040506";
  ctx.fillStyle = value;
  if (ctx.fillStyle !== first) {
    throw new Error("A CV color could not be converted for PDF export.");
  }

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, alpha = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgba(${r}, ${g}, ${b}, ${(alpha / 255).toFixed(3)})`;
}

/** Convert color functions, including nested color-mix expressions, not whole gradients. */
function convertModernColors(
  value: string,
  ctx: CanvasRenderingContext2D,
): string {
  const regex = new RegExp(MODERN_COLOR_PATTERN.source, "gi");
  let cursor = 0;
  let result = "";
  let match: RegExpExecArray | null;
  while ((match = regex.exec(value)) !== null) {
    let depth = 1;
    let end = regex.lastIndex;
    while (depth > 0 && end < value.length) {
      const char = value[end++];
      if (char === "(") depth++;
      if (char === ")") depth--;
    }
    if (depth !== 0) throw new Error("Invalid color expression in CV preview.");
    result +=
      value.slice(cursor, match.index) +
      toRgb(value.slice(match.index, end), ctx);
    cursor = end;
    regex.lastIndex = end;
  }
  return result + value.slice(cursor);
}

function sanitizeExportColors(clonedDocument: Document, root?: HTMLElement) {
  const view = clonedDocument.defaultView;
  const exportRoot =
    root ?? clonedDocument.querySelector<HTMLElement>(".html2pdf__container");
  if (!view || !exportRoot)
    throw new Error("PDF preview could not be prepared.");

  const canvas = clonedDocument.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("PDF color converter is unavailable.");

  // Only edit the PDF clone. Do not modify the live dashboard or its styles.
  const elements: Element[] = [
    exportRoot,
    ...Array.from(exportRoot.querySelectorAll("*")),
  ];
  for (const el of elements) {
    if (!("style" in el)) continue;
    const style = (el as HTMLElement | SVGElement).style;
    const computed = view.getComputedStyle(el);
    const updates: Array<[string, string]> = [];
    for (let i = 0; i < computed.length; i++) {
      const property = computed.item(i);
      if (property.startsWith("--")) continue;
      const value = computed.getPropertyValue(property);
      if (!new RegExp(MODERN_COLOR_PATTERN.source, "i").test(value)) continue;
      updates.push([property, convertModernColors(value, context)]);
    }
    for (const [property, converted] of updates) {
      style.setProperty(property, converted, "important");
    }
  }
}

async function withTimeout<T>(
  promise: Promise<T>,
  message: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), ASSET_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function waitForAssets(element: HTMLElement) {
  if ("fonts" in document) {
    await withTimeout(
      document.fonts.ready,
      "Fonts did not finish loading. Please try again.",
    );
  }

  await Promise.all(
    Array.from(element.querySelectorAll("img")).map(async (img) => {
      if (img.complete && img.naturalWidth > 0) return;
      try {
        await withTimeout(img.decode(), "Image loading timed out.");
        if (!img.naturalWidth) throw new Error("Image unavailable");
      } catch {
        throw new Error(
          "A CV image could not be loaded. Check the image URL and try again.",
        );
      }
    }),
  );
}

function createPdfFilename(title: string): string {
  let name = title
    .normalize("NFC")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "");
  name = Array.from(name).slice(0, 100).join("");
  if (!name) name = "resume";
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) {
    name = `resume-${name}`;
  }
  return `${name}.pdf`;
}

function getResumeTitle(title: string): string {
  // The CV API permits 150 characters; the resume upload API permits 100.
  return title
    .trim()
    .slice(0, 100)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trim();
}

function downloadPdf(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

async function generatePdf(
  element: HTMLElement,
  filename: string,
): Promise<Blob> {
  await waitForAssets(element);

  // Work from an isolated, full-width snapshot rather than a scaled modal or viewport.
  const stage = document.createElement("div");
  stage.setAttribute("aria-hidden", "true");
  stage.style.cssText =
    "position:fixed;left:-10000px;top:0;pointer-events:none;background:#fff;width:794px;";
  const snapshot = element.cloneNode(true) as HTMLElement;
  snapshot.removeAttribute("id");
  snapshot.style.width = `${A4_WIDTH_PX}px`;
  snapshot.style.minWidth = `${A4_WIDTH_PX}px`;
  snapshot.style.minHeight = `${A4_HEIGHT_PX}px`;
  snapshot.style.margin = "0";
  stage.appendChild(snapshot);
  document.body.appendChild(stage);

  try {
    await waitForAssets(snapshot);
    const { default: html2pdf } = await import("html2pdf.js");
    const options = {
      margin: 0, // CVPreview already defines its own page padding.
      filename,
      image: { type: "jpeg", quality: 0.96 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: A4_WIDTH_PX,
        onclone: (clonedDocument: Document, clonedRoot?: HTMLElement) => {
          sanitizeExportColors(clonedDocument, clonedRoot);
        },
      },
      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: "portrait",
        compress: true,
      },
      pagebreak: { mode: ["css", "legacy"] },
    };

    const result: unknown = await html2pdf()
      .set(options)
      .from(snapshot)
      .outputPdf("blob");
    if (!(result instanceof Blob) || result.size === 0) {
      throw new Error("The generated PDF is empty.");
    }
    return result;
  } finally {
    stage.remove();
  }
}

export default function CVDownloadButton({
  cvId,
  title,
  previewId = "cv-preview",
  disabled = false,
  beforeExport,
  onExportingChange,
}: CVDownloadButtonProps) {
  const [exporting, setExporting] = useState(false);
  const exportLock = useRef(false);

  async function handleExport() {
    if (exportLock.current || disabled) return;
    if (!cvId || title.trim().length < 2 || title.trim().length > 150) {
      toast.error("A valid CV title and ID are required.");
      return;
    }

    exportLock.current = true;
    setExporting(true);
    const toastId = toast.loading("Preparing your CV…");
    try {
      onExportingChange?.(true);
      if (beforeExport && !(await beforeExport())) {
        toast.dismiss(toastId);
        return;
      }

      const preview = document.getElementById(previewId);
      if (!(preview instanceof HTMLElement)) {
        throw new Error(
          "CV preview not found. Open the CV editor and try again.",
        );
      }

      toast.loading("Generating your A4 PDF…", { id: toastId });
      const filename = createPdfFilename(title);
      const pdf = await generatePdf(preview, filename);

      downloadPdf(pdf, filename);

      if (pdf.size > MAX_RESUME_BYTES) {
        toast.warning(
          "PDF downloaded, but it exceeds the 5 MB upload limit. Reduce image or content size before saving to My Resumes.",
          { id: toastId },
        );
        return;
      }

      toast.loading("Saving PDF to My Resumes…", { id: toastId });
      try {
        await resumeApi.uploadResume({
          title: getResumeTitle(title),
          file: new File([pdf], filename, { type: "application/pdf" }),
          cvId,
        });
        toast.success("PDF downloaded and saved to My Resumes.", {
          id: toastId,
        });
      } catch (error) {
        toast.warning(
          `PDF downloaded, but saving to My Resumes failed. ${getErrorMessage(error)}`,
          { id: toastId },
        );
      }
    } catch (error) {
      toast.error(getErrorMessage(error), { id: toastId });
    } finally {
      exportLock.current = false;
      setExporting(false);
      onExportingChange?.(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleExport()}
      disabled={disabled || exporting}
      aria-busy={exporting}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {exporting ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Download size={17} aria-hidden="true" />
      )}
      {exporting ? "Exporting PDF…" : "Export PDF & Save"}
    </button>
  );
}
