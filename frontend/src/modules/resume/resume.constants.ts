export const MAX_RESUMES = 10;
export const MAX_RESUME_TITLE = 100;
export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024;

const MIME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export const RESUME_ACCEPT = Object.keys(MIME_TYPES)
  .map((extension) => `.${extension}`)
  .join(",");

export function getResumeExtension(value: string): string {
  const path = value.split(/[?#]/, 1)[0] ?? "";
  const filename = path.split(/[\\/]/).pop() ?? "";
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? filename.slice(dot + 1).toLowerCase() : "";
}

export function getResumeTitle(filename: string): string {
  const index = filename.lastIndexOf(".");
  const base = index > 0 ? filename.slice(0, index) : filename;
  return base
    .trim()
    .slice(0, MAX_RESUME_TITLE)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trim();
}

export function validateResumeFile(
  file: Pick<File, "name" | "size" | "type">,
): string | null {
  const extension = getResumeExtension(file.name);
  if (!Object.prototype.hasOwnProperty.call(MIME_TYPES, extension))
    return "Choose a PDF, DOC or DOCX file.";
  const expected = MIME_TYPES[extension];
  if (!expected) return "Choose a PDF, DOC or DOCX file.";
  if (file.size <= 0) return "The selected file is empty.";
  if (file.size > MAX_RESUME_FILE_BYTES)
    return "The file exceeds the 5 MB size limit.";
  // Some browsers do not report a MIME type; server-side content validation is still required.
  if (
    file.type &&
    file.type !== expected &&
    file.type !== "application/octet-stream"
  ) {
    return "The file type does not match its extension.";
  }
  return null;
}

export function formatResumeSize(size: number): string {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(2)} MB`
    : `${Math.max(1, Math.ceil(size / 1024))} KB`;
}
