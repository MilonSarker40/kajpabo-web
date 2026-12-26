"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { AlertCircle, CalendarDays, Loader2, Send, Wallet } from "lucide-react";

import { useHireRequestStore } from "@/modules/hire-requests/hire-request.store";

import { HIRE_REQUEST_LIMITS } from "@/modules/hire-requests/hire-request.constants";

import type {
  CreateHireRequestPayload,
  HireRequestFormData,
} from "@/modules/hire-requests/hire-request.types";

// ==========================================
// TYPES
// ==========================================

interface Props {
  skillServiceId: string;
  serviceTitle: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

// ==========================================
// SHARED INPUT STYLES
// ==========================================

const controlClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:opacity-70";

const labelClass = "mb-2 block text-sm font-semibold text-slate-800";

// ==========================================
// DEADLINE HELPERS
// ==========================================

// Use the calendar date in Bangladesh rather than the browser's
// UTC day or the user's system timezone.
function getDhakaDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function toDeadlineIso(value: string): string | undefined {
  if (!value) return undefined;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Enter a valid project deadline.");
  }

  // KajPabo uses Bangladesh standard time (UTC+06:00).
  // A date-only deadline is valid through the selected local day.
  const deadline = new Date(`${value}T23:59:59.999+06:00`);

  if (
    !Number.isFinite(deadline.getTime()) ||
    getDhakaDate(deadline) !== value
  ) {
    throw new Error("Enter a valid project deadline.");
  }

  if (deadline.getTime() <= Date.now()) {
    throw new Error("Deadline must be in the future.");
  }

  return deadline.toISOString();
}

// ==========================================
// FORM VALIDATION
// ==========================================

function buildPayload(
  skillServiceId: string,
  form: HireRequestFormData,
): CreateHireRequestPayload {
  const title = form.title.trim();
  const description = form.description.trim();
  const budgetText = form.budget.trim();
  const limits = HIRE_REQUEST_LIMITS;

  if (!skillServiceId.trim()) {
    throw new Error("Invalid skill service.");
  }

  if (title.length < limits.titleMin || title.length > limits.titleMax) {
    throw new Error(
      `Project title must be between ${limits.titleMin} and ${limits.titleMax} characters.`,
    );
  }

  if (
    description.length < limits.descriptionMin ||
    description.length > limits.descriptionMax
  ) {
    throw new Error(
      `Project description must be between ${limits.descriptionMin} and ${limits.descriptionMax} characters.`,
    );
  }

  let budget: number | undefined;

  if (budgetText) {
    const amount = Number(budgetText);

    if (
      !/^\d+(?:\.\d{1,2})?$/.test(budgetText) ||
      !Number.isFinite(amount) ||
      amount < limits.budgetMin ||
      amount > limits.budgetMax ||
      Math.round(amount * 100) / 100 !== amount
    ) {
      throw new Error(
        "Enter a positive budget up to BDT 1,000,000,000 with no more than two decimal places.",
      );
    }

    budget = amount;
  }

  const deadline = toDeadlineIso(form.deadline);

  return {
    skillServiceId,
    title,
    description,
    ...(budget !== undefined ? { budget } : {}),
    ...(deadline !== undefined ? { deadline } : {}),
  };
}

// ==========================================
// FORM COMPONENT
// ==========================================

export default function HireRequestForm({
  skillServiceId,
  serviceTitle,
  onSuccess,
  onCancel,
}: Props) {
  const id = useId();

  const createRequest = useHireRequestStore((state) => state.createRequest);
  const submitting = useHireRequestStore((state) => state.submitting);
  const clearMessages = useHireRequestStore((state) => state.clearMessages);

  const [form, setForm] = useState<HireRequestFormData>(() => ({
    title: (serviceTitle.trim()
      ? `Hiring for ${serviceTitle.trim()}`
      : "New project hire request"
    ).slice(0, HIRE_REQUEST_LIMITS.titleMax),
    description: "",
    budget: "",
    deadline: "",
  }));

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  const disabled = busy || submitting;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function updateField<K extends keyof HireRequestFormData>(
    key: K,
    value: HireRequestFormData[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
    setError(null);
  }

  // ========================================
  // SUBMIT REQUEST
  // ========================================

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (disabled || busyRef.current) return;

    let payload: CreateHireRequestPayload;

    try {
      payload = buildPayload(skillServiceId, form);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Please check your project information.",
      );
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError(null);
    clearMessages();

    try {
      await createRequest(payload);
    } catch (failure) {
      if (mountedRef.current) {
        const storeError = useHireRequestStore.getState().error;

        setError(
          storeError ||
            (failure instanceof Error
              ? failure.message
              : "Unable to send your hire request. Please try again."),
        );
      }

      return;
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }

    // The containing modal owns the success view.
    if (mountedRef.current) onSuccess?.();
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <fieldset disabled={disabled} className="min-w-0 space-y-5">
        {/* PROJECT TITLE */}
        <div>
          <label htmlFor={`${id}-title`} className={labelClass}>
            Project Title <span className="text-red-500">*</span>
          </label>

          <input
            id={`${id}-title`}
            type="text"
            value={form.title}
            onChange={(event) => updateField("title", event.target.value)}
            maxLength={HIRE_REQUEST_LIMITS.titleMax}
            minLength={HIRE_REQUEST_LIMITS.titleMin}
            required
            placeholder="Give your project a clear title"
            className={controlClass}
          />
          <p className="mt-1.5 text-right text-xs text-slate-500">
            {form.title.length}/{HIRE_REQUEST_LIMITS.titleMax}
          </p>
        </div>

        {/* PROJECT DESCRIPTION */}
        <div>
          <label htmlFor={`${id}-description`} className={labelClass}>
            Project Description <span className="text-red-500">*</span>
          </label>

          <textarea
            id={`${id}-description`}
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            rows={6}
            maxLength={HIRE_REQUEST_LIMITS.descriptionMax}
            minLength={HIRE_REQUEST_LIMITS.descriptionMin}
            required
            placeholder="Describe what you need, the scope of work, expected deliverables and requirements..."
            className={`${controlClass} min-h-32 resize-y leading-6`}
          />

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              At least {HIRE_REQUEST_LIMITS.descriptionMin} characters.
            </span>
            <span>
              {form.description.length}/{HIRE_REQUEST_LIMITS.descriptionMax}
            </span>
          </div>
        </div>

        {/* OPTIONAL BUDGET AND DEADLINE */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-budget`} className={labelClass}>
              <span className="inline-flex items-center gap-1.5">
                <Wallet
                  size={15}
                  className="text-indigo-500"
                  aria-hidden="true"
                />
                Project Budget (BDT)
              </span>
            </label>

            <input
              id={`${id}-budget`}
              type="text"
              inputMode="decimal"
              value={form.budget}
              onChange={(event) => updateField("budget", event.target.value)}
              placeholder="e.g. 15000"
              className={controlClass}
            />

            <p className="mt-1.5 text-xs text-slate-500">
              Optional — discuss pricing later if needed.
            </p>
          </div>

          <div>
            <label htmlFor={`${id}-deadline`} className={labelClass}>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays
                  size={15}
                  className="text-indigo-500"
                  aria-hidden="true"
                />
                Project Deadline
              </span>
            </label>

            <input
              id={`${id}-deadline`}
              type="date"
              value={form.deadline}
              min={getDhakaDate()}
              onChange={(event) => updateField("deadline", event.target.value)}
              className={controlClass}
            />

            <p className="mt-1.5 text-xs text-slate-500">
              Optional — Bangladesh time.
            </p>
          </div>
        </div>
      </fieldset>

      {/* VALIDATION / API ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700"
        >
          <AlertCircle size={17} className="mt-1 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}

      {/* FORM ACTIONS */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={disabled}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={disabled}
          aria-busy={busy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? (
            <>
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              Sending...
            </>
          ) : (
            <>
              <Send size={17} aria-hidden="true" />
              Send Hire Request
            </>
          )}
        </button>
      </div>
    </form>
  );
}
