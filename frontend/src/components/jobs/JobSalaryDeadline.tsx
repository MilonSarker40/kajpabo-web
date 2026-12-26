"use client";

import { useId } from "react";

import {
  Wallet,
  CalendarDays,
  AlertCircle,
  Info,
  CheckCircle2,
  Clock3,
  X,
} from "lucide-react";

import type {
  JobFormData,
  JobPostingStep3Payload,
} from "@/modules/jobs/job.types";

// ==========================================
// VALIDATION ERROR TYPES
// ==========================================

export interface JobSalaryDeadlineErrors {
  salaryMin?: string;

  salaryMax?: string;

  applicationDeadline?: string;
}

// ==========================================
// COMPONENT PROPS
// ==========================================

interface JobSalaryDeadlineProps {
  value: JobFormData;

  onChange: (value: JobFormData) => void;

  errors?: JobSalaryDeadlineErrors;

  disabled?: boolean;

  savedDeadline?: string | null;
}

// ==========================================
// TYPES
// ==========================================

type SalaryField = "salaryMin" | "salaryMax";

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_SALARY = 1_000_000_000;

const JOB_TIMEZONE = "Asia/Dhaka";

const salaryFormatter = new Intl.NumberFormat("en-BD", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

// ==========================================
// VALID DATE HELPER
// ==========================================

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  if (Number(value.slice(0, 4)) < 1) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return date.toISOString().slice(0, 10) === value;
}

// ==========================================
// FORMAT BANGLADESH DATE
// ==========================================

function formatBangladeshDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JOB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;

  const month = parts.find((part) => part.type === "month")?.value;

  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

// ==========================================
// GET TODAY IN BANGLADESH
// ==========================================

function getTodayDate(): string {
  return formatBangladeshDate(new Date());
}

// ==========================================
// NORMALIZE SAVED DEADLINE
// ==========================================

// Used when restoring existing jobs
// and saved job posting drafts.

export function getJobDeadlineInputValue(value?: string | null): string {
  if (!value?.trim()) {
    return "";
  }

  const text = value.trim();

  // Date-only value.

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return isValidDate(text) ? text : "";
  }

  // Validate the calendar date before
  // parsing a full ISO timestamp.

  if (/^\d{4}-\d{2}-\d{2}T/.test(text) && !isValidDate(text.slice(0, 10))) {
    return "";
  }

  const date = new Date(text);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return formatBangladeshDate(date);
}

// ==========================================
// BUILD DEADLINE ISO VALUE
// ==========================================

// New dates expire at 23:59:59.999
// Bangladesh time.
//
// Existing exact timestamps are retained
// if the selected calendar date is unchanged.

function buildDeadlineISO(
  value: string,
  savedDeadline?: string | null,
): string | null {
  const selectedDate = value.trim();

  if (!selectedDate) {
    return null;
  }

  if (!isValidDate(selectedDate)) {
    throw new Error("Please select a valid application deadline.");
  }

  // Preserve the previous exact timestamp.

  if (
    savedDeadline &&
    selectedDate === getJobDeadlineInputValue(savedDeadline)
  ) {
    const originalDate = new Date(savedDeadline);

    if (Number.isFinite(originalDate.getTime())) {
      return originalDate.toISOString();
    }
  }

  // Convert Bangladesh end-of-day
  // to a UTC ISO timestamp.

  const deadline = new Date(`${selectedDate}T23:59:59.999+06:00`);

  if (Number.isNaN(deadline.getTime())) {
    throw new Error("Invalid application deadline.");
  }

  return deadline.toISOString();
}

// ==========================================
// PARSE SALARY
// ==========================================

function parseSalary(value: string): number | null {
  const trimmed = value.trim();

  // Empty salary is optional.

  if (!trimmed) {
    return null;
  }

  // Supports:
  // 30000
  // 30000.5
  // 30000.50
  //
  // Rejects:
  // -100
  // 30e3
  // 30,000
  // 100.123

  const validFormat = /^\d+(\.\d{1,2})?$/.test(trimmed);

  if (!validFormat) {
    throw new Error("Enter a valid salary with up to two decimal places.");
  }

  const salary = Number(trimmed);

  if (!Number.isFinite(salary) || salary < 0) {
    throw new Error("Salary must be a valid non-negative number.");
  }

  if (salary > MAX_SALARY) {
    throw new Error(
      `Salary cannot exceed ${salaryFormatter.format(MAX_SALARY)} BDT.`,
    );
  }

  return salary;
}

// ==========================================
// FORMAT CURRENCY
// ==========================================

function formatCurrency(amount: number): string {
  return `৳${salaryFormatter.format(amount)}`;
}

// ==========================================
// FORMAT SALARY PREVIEW
// ==========================================

function formatSalaryPreview(minValue: string, maxValue: string): string {
  try {
    const minimum = parseSalary(minValue);

    const maximum = parseSalary(maxValue);

    // Negotiable salary.

    if (minimum === null && maximum === null) {
      return "Negotiable";
    }

    // Salary range.

    if (minimum !== null && maximum !== null) {
      if (minimum > maximum) {
        return "Invalid salary range";
      }

      // Fixed salary.

      if (minimum === maximum) {
        return formatCurrency(minimum);
      }

      return `${formatCurrency(minimum)} – ` + formatCurrency(maximum);
    }

    // Minimum salary only.

    if (minimum !== null) {
      return `From ${formatCurrency(minimum)}`;
    }

    // Maximum salary only.

    if (maximum !== null) {
      return `Up to ${formatCurrency(maximum)}`;
    }

    return "Negotiable";
  } catch {
    return "Invalid salary range";
  }
}

// ==========================================
// VALIDATE SALARY & DEADLINE
// ==========================================

export function validateJobSalaryDeadline(
  value: JobFormData,
  savedDeadline?: string | null,
): JobSalaryDeadlineErrors {
  const errors: JobSalaryDeadlineErrors = {};

  let minimum: number | null = null;

  let maximum: number | null = null;

  // ========================================
  // VALIDATE MINIMUM SALARY
  // ========================================

  try {
    minimum = parseSalary(value.salaryMin);
  } catch (error) {
    errors.salaryMin =
      error instanceof Error ? error.message : "Invalid minimum salary.";
  }

  // ========================================
  // VALIDATE MAXIMUM SALARY
  // ========================================

  try {
    maximum = parseSalary(value.salaryMax);
  } catch (error) {
    errors.salaryMax =
      error instanceof Error ? error.message : "Invalid maximum salary.";
  }

  // ========================================
  // VALIDATE SALARY RANGE
  // ========================================

  if (
    !errors.salaryMin &&
    !errors.salaryMax &&
    minimum !== null &&
    maximum !== null &&
    minimum > maximum
  ) {
    errors.salaryMax = "Maximum salary cannot be less than minimum salary.";
  }

  // ========================================
  // VALIDATE APPLICATION DEADLINE
  // ========================================

  if (value.applicationDeadline.trim()) {
    try {
      const deadlineISO = buildDeadlineISO(
        value.applicationDeadline,
        savedDeadline,
      );

      if (!deadlineISO) {
        errors.applicationDeadline = "Invalid application deadline.";
      } else {
        const timestamp = new Date(deadlineISO).getTime();

        if (!Number.isFinite(timestamp)) {
          errors.applicationDeadline = "Please select a valid deadline.";
        } else if (timestamp <= Date.now()) {
          errors.applicationDeadline =
            "Application deadline has passed. Select a new deadline or clear it.";
        }
      }
    } catch {
      errors.applicationDeadline =
        "Please select a valid application deadline.";
    }
  }

  return errors;
}

// ==========================================
// BUILD STEP 3 API PAYLOAD
// ==========================================

export function buildJobStep3Payload(
  value: JobFormData,
  savedDeadline?: string | null,
): JobPostingStep3Payload {
  return {
    salaryMin: parseSalary(value.salaryMin),

    salaryMax: parseSalary(value.salaryMax),

    applicationDeadline: buildDeadlineISO(
      value.applicationDeadline,
      savedDeadline,
    ),
  };
}

// ==========================================
// FORMAT DEADLINE PREVIEW
// ==========================================

function getDeadlinePreview(
  value: string,
  savedDeadline?: string | null,
): string | null {
  try {
    const deadline = buildDeadlineISO(value, savedDeadline);

    if (!deadline) {
      return null;
    }

    return new Intl.DateTimeFormat("en-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: JOB_TIMEZONE,
    }).format(new Date(deadline));
  } catch {
    return null;
  }
}

// ==========================================
// INPUT STYLE HELPER
// ==========================================

function getInputClassName(error?: string): string {
  return `
    w-full min-w-0 rounded-xl border bg-white
    px-4 py-3 text-sm text-slate-900
    outline-none transition
    placeholder:text-slate-400
    disabled:cursor-not-allowed
    disabled:bg-slate-100
    disabled:text-slate-500
    ${
      error
        ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-50"
        : "border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
    }
  `;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function JobSalaryDeadline({
  value,
  onChange,
  errors = {},
  disabled = false,
  savedDeadline = null,
}: JobSalaryDeadlineProps) {
  const formId = useId();

  // ========================================
  // FIELD IDS
  // ========================================

  const ids = {
    salaryMin: `${formId}-salary-min`,

    salaryMax: `${formId}-salary-max`,

    deadline: `${formId}-deadline`,
  };

  // ========================================
  // DERIVED INFORMATION
  // ========================================

  const isNegotiable = !value.salaryMin.trim() && !value.salaryMax.trim();

  const salaryPreview = formatSalaryPreview(value.salaryMin, value.salaryMax);

  const hasInvalidSalary = salaryPreview === "Invalid salary range";

  const today = getTodayDate();

  const deadlinePreview = getDeadlinePreview(
    value.applicationDeadline,
    savedDeadline,
  );

  const preservesSavedDeadline = Boolean(
    savedDeadline &&
    value.applicationDeadline &&
    value.applicationDeadline === getJobDeadlineInputValue(savedDeadline),
  );

  // ========================================
  // UPDATE SALARY
  // ========================================

  function updateSalary(field: SalaryField, fieldValue: string): void {
    if (disabled) {
      return;
    }

    onChange({
      ...value,

      [field]: fieldValue,
    });
  }

  // ========================================
  // SET NEGOTIABLE SALARY
  // ========================================

  function handleNegotiableSalary(): void {
    if (disabled || isNegotiable) {
      return;
    }

    onChange({
      ...value,

      salaryMin: "",

      salaryMax: "",
    });
  }

  // ========================================
  // UPDATE DEADLINE
  // ========================================

  function updateDeadline(deadline: string): void {
    if (disabled) {
      return;
    }

    onChange({
      ...value,

      applicationDeadline: deadline,
    });
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-w-0 space-y-6">
      {/* ======================================
          SALARY INFORMATION
      ====================================== */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* SALARY HEADER */}

        <header className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Wallet size={24} />
              </div>

              <div className="min-w-0">
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Salary Information
                </h2>

                <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                  Define the salary range for this job.
                </p>
              </div>
            </div>

            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
              BDT (৳)
            </span>
          </div>
        </header>

        {/* ====================================
            SALARY BODY
        ==================================== */}

        <div className="space-y-6 p-5 sm:p-6">
          {/* ==================================
              SALARY INPUTS
          ================================== */}

          <div className="grid gap-5 sm:grid-cols-2">
            {/* MINIMUM SALARY */}

            <SalaryInput
              id={ids.salaryMin}
              label="Minimum Salary"
              value={value.salaryMin}
              placeholder="30000"
              error={errors.salaryMin}
              disabled={disabled}
              onChange={(salary) => updateSalary("salaryMin", salary)}
            />

            {/* MAXIMUM SALARY */}

            <SalaryInput
              id={ids.salaryMax}
              label="Maximum Salary"
              value={value.salaryMax}
              placeholder="50000"
              error={errors.salaryMax}
              disabled={disabled}
              onChange={(salary) => updateSalary("salaryMax", salary)}
            />
          </div>

          {/* SALARY INPUT GUIDE */}

          <div className="flex items-start gap-2 text-xs leading-5 text-slate-500">
            <Info size={15} className="mt-0.5 shrink-0 text-slate-400" />

            <p>
              Enter a salary range, a single salary amount, or leave both fields
              empty to make the salary negotiable.
            </p>
          </div>

          {/* ==================================
              NEGOTIABLE SALARY
          ================================== */}

          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 transition ${
              isNegotiable
                ? "border-indigo-200 bg-indigo-50"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  isNegotiable
                    ? "bg-indigo-100 text-indigo-600"
                    : "bg-white text-slate-500"
                }`}
              >
                <Wallet size={20} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900">
                  Negotiable Salary
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Salary can be discussed during the hiring process.
                </p>
              </div>
            </div>

            {isNegotiable ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-100 px-3 py-2 text-xs font-semibold text-indigo-700">
                <CheckCircle2 size={16} />
                Selected
              </span>
            ) : (
              <button
                type="button"
                onClick={handleNegotiableSalary}
                disabled={disabled}
                className="rounded-lg border border-indigo-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Set Negotiable
              </button>
            )}
          </div>

          {/* ==================================
              SALARY PREVIEW
          ================================== */}

          <div
            aria-live="polite"
            className={`rounded-2xl border p-5 ${
              hasInvalidSalary
                ? "border-red-200 bg-red-50"
                : "border-emerald-100 bg-emerald-50/70"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
                  hasInvalidSalary
                    ? "bg-red-100 text-red-600"
                    : "bg-emerald-100 text-emerald-600"
                }`}
              >
                {hasInvalidSalary ? (
                  <AlertCircle size={23} />
                ) : (
                  <Wallet size={23} />
                )}
              </div>

              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold ${
                    hasInvalidSalary ? "text-red-600" : "text-emerald-700"
                  }`}
                >
                  Salary Preview
                </p>

                <h3
                  className={`mt-2 break-words text-xl font-extrabold tracking-tight sm:text-2xl ${
                    hasInvalidSalary ? "text-red-700" : "text-emerald-700"
                  }`}
                >
                  {salaryPreview}
                </h3>

                <p className="mt-1.5 text-xs leading-5 text-slate-500">
                  {hasInvalidSalary
                    ? "Please provide a valid salary range."
                    : "Salary information available to applicants."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================
          APPLICATION DEADLINE
      ====================================== */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* DEADLINE HEADER */}

        <header className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarDays size={24} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Application Deadline
              </h2>

              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Choose the last date to accept applications.
              </p>
            </div>
          </div>
        </header>

        {/* ====================================
            DEADLINE BODY
        ==================================== */}

        <div className="space-y-5 p-5 sm:p-6">
          {/* ==================================
              DEADLINE INPUT
          ================================== */}

          <div>
            <label
              htmlFor={ids.deadline}
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Deadline Date
              <span className="ml-1 text-xs font-normal text-slate-400">
                (Optional)
              </span>
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id={ids.deadline}
                name="applicationDeadline"
                type="date"
                min={today}
                value={value.applicationDeadline}
                onChange={(event) => updateDeadline(event.target.value)}
                disabled={disabled}
                aria-invalid={Boolean(errors.applicationDeadline)}
                aria-describedby={
                  errors.applicationDeadline
                    ? `${ids.deadline}-hint ${ids.deadline}-error`
                    : `${ids.deadline}-hint`
                }
                className={getInputClassName(errors.applicationDeadline)}
              />

              {/* CLEAR DEADLINE */}

              {value.applicationDeadline && (
                <button
                  type="button"
                  onClick={() => updateDeadline("")}
                  disabled={disabled}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={17} />
                  Clear Deadline
                </button>
              )}
            </div>

            <FieldError
              id={`${ids.deadline}-error`}
              message={errors.applicationDeadline}
            />

            <p
              id={`${ids.deadline}-hint`}
              className="mt-2 text-xs leading-5 text-slate-500"
            >
              {preservesSavedDeadline
                ? "Your previously saved deadline time will be preserved."
                : "New deadlines expire at the end of the selected day in Bangladesh time."}
            </p>
          </div>

          {/* ==================================
              SELECTED DEADLINE PREVIEW
          ================================== */}

          {deadlinePreview ? (
            <div
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                errors.applicationDeadline
                  ? "border-red-200 bg-red-50"
                  : "border-indigo-100 bg-indigo-50/70"
              }`}
            >
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                  errors.applicationDeadline
                    ? "bg-red-100 text-red-600"
                    : "bg-indigo-100 text-indigo-600"
                }`}
              >
                <Clock3 size={20} />
              </div>

              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold ${
                    errors.applicationDeadline
                      ? "text-red-700"
                      : "text-indigo-700"
                  }`}
                >
                  Applications Close On
                </p>

                <p className="mt-1.5 break-words text-base font-bold text-slate-900">
                  {deadlinePreview}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Bangladesh Time (UTC+06:00)
                </p>
              </div>
            </div>
          ) : !value.applicationDeadline ? (
            <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
              <Info size={19} className="mt-0.5 shrink-0 text-blue-600" />

              <div>
                <p className="text-sm font-bold text-blue-900">
                  No Application Deadline
                </p>

                <p className="mt-1 text-xs leading-6 text-blue-700">
                  Applications will remain available while the job is published
                  and accepting applications.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* ======================================
          OPTIONAL INFORMATION NOTICE
      ====================================== */}

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <Info size={18} className="mt-0.5 shrink-0 text-slate-500" />

        <div>
          <p className="text-sm font-semibold text-slate-700">
            Salary and deadline are optional
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            You can continue without entering a salary or application deadline.
          </p>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// REUSABLE SALARY INPUT
// ==========================================

function SalaryInput({
  id,
  label,
  value,
  placeholder,
  disabled,
  error,
  onChange,
}: {
  id: string;

  label: string;

  value: string;

  placeholder?: string;

  disabled?: boolean;

  error?: string;

  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}

        <span className="ml-1 text-xs font-normal text-slate-400">
          (Optional)
        </span>
      </label>

      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-slate-500"
        >
          ৳
        </span>

        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${getInputClassName(error)} pl-9`}
        />
      </div>

      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

// ==========================================
// FIELD ERROR COMPONENT
// ==========================================

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      role="alert"
      className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-red-600"
    >
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      <span className="min-w-0 break-words">{message}</span>
    </p>
  );
}
