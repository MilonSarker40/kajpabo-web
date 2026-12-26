"use client";

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { AlertCircle, CloudUpload, FileText, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  formatResumeSize,
  getResumeTitle,
  MAX_RESUME_TITLE,
  RESUME_ACCEPT,
  validateResumeFile,
} from "@/modules/resume/resume.constants";

interface Props {
  onUpload: (title: string, file: File) => Promise<boolean>;
  uploading: boolean;
  disabled?: boolean;
}

export default function ResumeUpload({
  onUpload,
  uploading,
  disabled = false,
}: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const busy = uploading || disabled;

  function choose(selected: File) {
    if (busy || lock.current) return;
    const validation = validateResumeFile(selected);
    if (validation) {
      setError(validation);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (!title.trim() || (file && title === getResumeTitle(file.name))) {
      setTitle(getResumeTitle(selected.name));
    }
    setFile(selected);
    setError("");
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (selected) choose(selected);
  }

  function onDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragging(false);
    if (busy || lock.current) return;
    if (event.dataTransfer.files.length !== 1) {
      setError("Please select one resume at a time.");
      return;
    }
    const selected = event.dataTransfer.files[0];
    if (selected) {
      if (inputRef.current) inputRef.current.value = "";
      choose(selected);
    }
  }

  function remove() {
    if (busy || lock.current) return;
    setFile(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || lock.current) return;
    const name = title.trim();
    if (name.length < 2 || name.length > MAX_RESUME_TITLE) {
      setError(`Enter a title containing 2–${MAX_RESUME_TITLE} characters.`);
      return;
    }
    if (!file) {
      setError("Select a resume file.");
      return;
    }
    const validation = validateResumeFile(file);
    if (validation) {
      setError(validation);
      return;
    }
    lock.current = true;
    setError("");
    try {
      if (await onUpload(name, file)) {
        setTitle("");
        setFile(null);
        if (inputRef.current) inputRef.current.value = "";
      }
    } catch {
      toast.error("Unable to upload resume. Please try again.");
    } finally {
      lock.current = false;
    }
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5 flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
          <CloudUpload size={22} aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Upload resume
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-500">
            Add a document for your job applications.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <div className="mb-2 flex justify-between gap-2">
            <label
              htmlFor={`${id}-title`}
              className="text-sm font-semibold text-slate-700"
            >
              Resume title
            </label>
            <span className="text-xs tabular-nums text-slate-500">
              {title.length}/{MAX_RESUME_TITLE}
            </span>
          </div>
          <input
            id={`${id}-title`}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setError("");
            }}
            placeholder="e.g. Frontend Developer CV"
            minLength={2}
            maxLength={MAX_RESUME_TITLE}
            required
            disabled={busy}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor={`${id}-file`}
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            Resume document
          </label>
          <input
            ref={inputRef}
            id={`${id}-file`}
            type="file"
            accept={RESUME_ACCEPT}
            onChange={onChange}
            disabled={busy}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-4 py-7 text-center outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 ${dragging ? "border-indigo-500 bg-indigo-100" : "border-slate-200 bg-slate-50/80 hover:border-indigo-400 hover:bg-indigo-50"}`}
          >
            <span className="grid size-12 place-items-center rounded-xl border border-indigo-100 bg-white text-indigo-600 shadow-sm">
              <CloudUpload size={23} aria-hidden="true" />
            </span>
            <span className="mt-3 text-sm font-semibold text-indigo-700">
              {file
                ? "Choose another file"
                : "Click to browse or drag and drop"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              PDF, DOC, DOCX · Up to 5 MB
            </span>
          </button>
          {file && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
              <FileText
                className="size-6 shrink-0 text-indigo-600"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-semibold text-slate-800"
                  title={file.name}
                >
                  {file.name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatResumeSize(file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={remove}
                disabled={busy}
                aria-label="Remove selected file"
                className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-white hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-700"
          >
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !file || title.trim().length < 2}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <CloudUpload size={17} aria-hidden="true" />
          )}
          {uploading ? "Uploading…" : "Upload resume"}
        </button>
      </div>
    </form>
  );
}
