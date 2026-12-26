"use client";

import { useId, type ReactNode } from "react";
import { AlertCircle, Plus, Trash2 } from "lucide-react";

export const MAX_CV_ENTRIES = 20;

export const CV_INPUT_CLASS =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

const focusClass =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

function dateParts(value?: string | null) {
  const input = value?.trim() ?? "";
  if (!input) return null;

  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2})(?:T.+)?)?)?$/.exec(input);
  if (!match) return null;

  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : undefined;
  const day = match[3] ? Number(match[3]) : undefined;

  if (year < 1000 || (month !== undefined && (month < 1 || month > 12))) {
    return null;
  }

  if (day !== undefined) {
    if (
      !month ||
      day < 1 ||
      day > new Date(Date.UTC(year, month, 0)).getUTCDate()
    ) {
      return null;
    }
  }

  if (input.includes("T") && Number.isNaN(Date.parse(input))) return null;

  const firstMonth = month ?? 1;
  const lastMonth = month ?? 12;
  const lastDay = new Date(Date.UTC(year, lastMonth, 0)).getUTCDate();

  return {
    min: year * 10000 + firstMonth * 100 + (day ?? 1),
    max: year * 10000 + lastMonth * 100 + (day ?? lastDay),
  };
}

export function getCVDateError(value?: string | null): string {
  if (!value?.trim()) return "";
  return dateParts(value)
    ? ""
    : "Enter a valid year or date, e.g. 2024 or 2024-08.";
}

export function getCVDateRangeError(
  start?: string | null,
  end?: string | null,
): string {
  const from = dateParts(start);
  const to = dateParts(end);

  if (from && to && from.min > to.max) {
    return "End date cannot be earlier than the start date.";
  }

  return "";
}

export function CVEntryError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="status"
      className="flex items-start gap-1.5 text-xs leading-5 text-red-600"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

export function CVTextField({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  required = false,
}: {
  label: string;
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength: number;
  required?: boolean;
}) {
  const id = useId();
  const error =
    required && value?.trim() && value.trim().length < 2
      ? "Enter at least 2 characters."
      : "";

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <input
        id={id}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        minLength={required ? 2 : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={CV_INPUT_CLASS}
      />
      {error && (
        <div id={`${id}-error`} className="mt-1.5">
          <CVEntryError>{error}</CVEntryError>
        </div>
      )}
    </div>
  );
}

export function CVDateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string | null;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const error = getCVDateError(value);

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder="YYYY or YYYY-MM"
        maxLength={30}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-hint`}
        className={CV_INPUT_CLASS}
      />
      <div id={`${id}-hint`} className="mt-1.5">
        {error ? (
          <CVEntryError>{error}</CVEntryError>
        ) : (
          <p className="text-xs leading-5 text-slate-500">
            Year only is also accepted.
          </p>
        )}
      </div>
    </div>
  );
}

export function CVDescriptionField({
  label = "Description",
  value,
  onChange,
  maxLength,
  placeholder,
  rows = 4,
}: {
  label?: string;
  value?: string | null;
  onChange: (value: string) => void;
  maxLength: number;
  placeholder?: string;
  rows?: number;
}) {
  const id = useId();
  const count = (value ?? "").length;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
        <span
          className={`text-xs tabular-nums ${count > maxLength ? "text-red-600" : "text-slate-500"}`}
        >
          {count}/{maxLength}
        </span>
      </div>
      <textarea
        id={id}
        rows={rows}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        className={`${CV_INPUT_CLASS} resize-y leading-6`}
      />
    </div>
  );
}

export function CVEntryHeader({
  title,
  description,
  icon,
  count,
  addLabel,
  onAdd,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  count: number;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
            {icon}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            {title}
          </h2>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        <p
          className="mt-1.5 text-xs tabular-nums text-slate-500"
          aria-live="polite"
        >
          {count} / {MAX_CV_ENTRIES} entries
        </p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        disabled={count >= MAX_CV_ENTRIES}
        className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 ${focusClass}`}
      >
        <Plus size={17} aria-hidden="true" /> {addLabel}
      </button>
    </header>
  );
}

export function CVEntryCard({
  title,
  subtitle,
  icon,
  removeLabel,
  onRemove,
  children,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  removeLabel: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex min-w-0 items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-indigo-100 bg-white text-indigo-600">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-900" title={title}>
              {title}
            </h3>
            <p
              className="mt-0.5 truncate text-xs text-slate-500"
              title={subtitle}
            >
              {subtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          title={removeLabel}
          className={`grid size-9 shrink-0 place-items-center rounded-lg border border-red-100 bg-white text-red-500 transition hover:bg-red-50 hover:text-red-700 ${focusClass}`}
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </header>
      <div className="space-y-5 p-4 sm:p-5">{children}</div>
    </article>
  );
}

export function CVEntryEmpty({
  icon,
  title,
  description,
  addLabel,
  onAdd,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <div className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-5 py-9 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-white text-indigo-600 shadow-sm">
        {icon}
      </div>
      <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">
        {description}
      </p>
      <button
        type="button"
        onClick={onAdd}
        className={`mt-5 inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 ${focusClass}`}
      >
        <Plus size={16} aria-hidden="true" /> {addLabel}
      </button>
    </div>
  );
}
