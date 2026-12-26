"use client";

import { useId, useRef, useState } from "react";

import {
  Code2,
  ListChecks,
  Gift,
  Plus,
  X,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { JOB_VALIDATION_LIMITS } from "@/modules/jobs/job.constants";

import type {
  JobFormData,
  JobPostingStep4Payload,
} from "@/modules/jobs/job.types";

// ==========================================
// FIELD TYPES
// ==========================================

export type JobRequirementField = "skills" | "requirements" | "benefits";

// ==========================================
// VALIDATION ERRORS
// ==========================================

export type JobRequirementsErrors = Partial<
  Record<JobRequirementField, string>
>;

// ==========================================
// PENDING INPUTS
// ==========================================

export interface JobRequirementsPendingInputs {
  skills: string;
  requirements: string;
  benefits: string;
}

// ==========================================
// DEFAULT PENDING INPUTS
// ==========================================

export const DEFAULT_REQUIREMENTS_INPUTS: JobRequirementsPendingInputs = {
  skills: "",
  requirements: "",
  benefits: "",
};

// ==========================================
// COMPONENT PROPS
// ==========================================

interface JobRequirementsProps {
  value: JobFormData;

  onChange: (value: JobFormData) => void;

  pendingInputs: JobRequirementsPendingInputs;

  onPendingInputsChange: (value: JobRequirementsPendingInputs) => void;

  errors?: JobRequirementsErrors;

  disabled?: boolean;
}

// ==========================================
// SECTION CONFIGURATION
// ==========================================

interface RequirementConfig {
  field: JobRequirementField;

  title: string;

  description: string;

  itemLabel: string;

  placeholder: string;

  emptyMessage: string;

  maxItems: number;

  maxLength: number;

  icon: LucideIcon;

  iconStyle: string;

  itemStyle: string;

  layout: "tags" | "list";

  allowMultiple: boolean;
}

// ==========================================
// REQUIREMENT SECTIONS
// ==========================================

const REQUIREMENT_SECTIONS: RequirementConfig[] = [
  {
    field: "skills",

    title: "Required Skills",

    description:
      "Add the technical and professional skills needed for this job.",

    itemLabel: "skill",

    placeholder: "e.g. React, Next.js, TypeScript",

    emptyMessage: "No skills added yet.",

    maxItems: JOB_VALIDATION_LIMITS.MAX_SKILLS,

    maxLength: JOB_VALIDATION_LIMITS.MAX_SKILL_LENGTH,

    icon: Code2,

    iconStyle: "bg-blue-50 text-blue-600",

    itemStyle: "border-blue-100 bg-blue-50 text-blue-700",

    layout: "tags",

    allowMultiple: true,
  },

  {
    field: "requirements",

    title: "Requirements & Responsibilities",

    description:
      "Describe candidate qualifications and key job responsibilities.",

    itemLabel: "requirement",

    placeholder: "e.g. Minimum 2 years of experience",

    emptyMessage: "No requirements or responsibilities added yet.",

    maxItems: JOB_VALIDATION_LIMITS.MAX_REQUIREMENTS,

    maxLength: JOB_VALIDATION_LIMITS.MAX_REQUIREMENT_LENGTH,

    icon: ListChecks,

    iconStyle: "bg-indigo-50 text-indigo-600",

    itemStyle: "border-indigo-100 bg-indigo-50/40 text-indigo-700",

    layout: "list",

    allowMultiple: false,
  },

  {
    field: "benefits",

    title: "Benefits & Perks",

    description:
      "Highlight the benefits and facilities offered by your company.",

    itemLabel: "benefit",

    placeholder: "e.g. Two festival bonuses per year",

    emptyMessage: "No benefits or perks added yet.",

    maxItems: JOB_VALIDATION_LIMITS.MAX_BENEFITS,

    maxLength: JOB_VALIDATION_LIMITS.MAX_BENEFIT_LENGTH,

    icon: Gift,

    iconStyle: "bg-emerald-50 text-emerald-600",

    itemStyle: "border-emerald-100 bg-emerald-50/40 text-emerald-700",

    layout: "list",

    allowMultiple: false,
  },
];

// ==========================================
// NORMALIZE ITEM
// ==========================================

function normalizeItem(value: string): string {
  return value.trim().toLowerCase();
}

// ==========================================
// PARSE INPUT ITEMS
// ==========================================

// Skills support comma-separated values.
// Requirements and benefits preserve commas
// because they may contain complete sentences.

function parseInputItems(input: string, config: RequirementConfig): string[] {
  const entries = config.allowMultiple ? input.split(",") : [input];

  return entries.map((item) => item.trim()).filter(Boolean);
}

// ==========================================
// VALIDATE COMPLETE ITEM LIST
// ==========================================

function validateItemList(
  items: string[],
  config: RequirementConfig,
): string | null {
  if (items.length > config.maxItems) {
    return `Maximum ${config.maxItems} items are allowed.`;
  }

  const seenItems = new Set<string>();

  for (const item of items) {
    const trimmed = item.trim();

    // Empty item validation

    if (!trimmed) {
      return `Empty ${config.itemLabel} entries are not allowed.`;
    }

    // Character limit validation

    if (trimmed.length > config.maxLength) {
      return (
        `Each ${config.itemLabel} must contain no more than ` +
        `${config.maxLength} characters.`
      );
    }

    // Case-insensitive duplicate validation

    const normalized = normalizeItem(trimmed);

    if (seenItems.has(normalized)) {
      return `Duplicate ${config.itemLabel}: "${trimmed}".`;
    }

    seenItems.add(normalized);
  }

  return null;
}

// ==========================================
// VALIDATE NEW ITEMS
// ==========================================

function validateNewItems(
  newItems: string[],
  existingItems: string[],
  config: RequirementConfig,
): string | null {
  if (newItems.length === 0) {
    return `Please enter a ${config.itemLabel}.`;
  }

  // Validate the entire resulting list.
  // Includes duplicates within a pasted batch.

  return validateItemList([...existingItems, ...newItems], config);
}

// ==========================================
// VALIDATE STEP 4
// ==========================================

export function validateJobRequirements(
  value: JobFormData,

  pendingInputs: JobRequirementsPendingInputs = DEFAULT_REQUIREMENTS_INPUTS,
): JobRequirementsErrors {
  const errors: JobRequirementsErrors = {};

  for (const config of REQUIREMENT_SECTIONS) {
    const field = config.field;

    const items = value[field];

    // ======================================
    // VALIDATE SAVED ITEMS
    // ======================================

    const listError = validateItemList(items, config);

    if (listError) {
      errors[field] = listError;

      continue;
    }

    // ======================================
    // VALIDATE PENDING INPUT
    // ======================================

    const pendingValue = pendingInputs[field].trim();

    if (!pendingValue) {
      continue;
    }

    const pendingItems = parseInputItems(pendingValue, config);

    const pendingError = validateNewItems(pendingItems, items, config);

    if (pendingError) {
      errors[field] = pendingError;

      continue;
    }

    // Prevent unsaved input from being lost.

    errors[field] =
      "Click Add to include the entered information, " +
      "or clear the input before continuing.";
  }

  return errors;
}

// ==========================================
// BUILD STEP 4 API PAYLOAD
// ==========================================

export function buildJobStep4Payload(
  value: JobFormData,
): JobPostingStep4Payload {
  return {
    skills: value.skills.map((item) => item.trim()),

    requirements: value.requirements.map((item) => item.trim()),

    benefits: value.benefits.map((item) => item.trim()),
  };
}

// ==========================================
// ITEM EDITOR PROPS
// ==========================================

interface RequirementEditorProps {
  config: RequirementConfig;

  items: string[];

  inputValue: string;

  onInputChange: (value: string) => void;

  onChange: (items: string[]) => void;

  error?: string;

  disabled?: boolean;
}

// ==========================================
// REUSABLE REQUIREMENT EDITOR
// ==========================================

function RequirementEditor({
  config,
  items,
  inputValue,
  onInputChange,
  onChange,
  error,
  disabled = false,
}: RequirementEditorProps) {
  const Icon = config.icon;

  const inputId = useId();

  const inputRef = useRef<HTMLInputElement>(null);

  const [localError, setLocalError] = useState("");

  // ========================================
  // DERIVED VALUES
  // ========================================

  const remainingItems = Math.max(0, config.maxItems - items.length);

  const limitReached = remainingItems === 0;

  const pendingItems = parseInputItems(inputValue, config);

  const displayError = localError || error;

  const isAddDisabled = disabled || limitReached || pendingItems.length === 0;

  // ========================================
  // ADD ITEM / MULTIPLE ITEMS
  // ========================================

  function handleAdd() {
    if (disabled) {
      return;
    }

    const newItems = parseInputItems(inputValue, config);

    const validationError = validateNewItems(newItems, items, config);

    if (validationError) {
      setLocalError(validationError);

      inputRef.current?.focus();

      return;
    }

    onChange([...items, ...newItems]);

    onInputChange("");

    setLocalError("");

    inputRef.current?.focus();
  }

  // ========================================
  // REMOVE ITEM
  // ========================================

  function handleRemove(index: number) {
    if (disabled) {
      return;
    }

    onChange(items.filter((_, itemIndex) => itemIndex !== index));

    setLocalError("");
  }

  // ========================================
  // CLEAR INPUT
  // ========================================

  function handleClearInput() {
    if (disabled) {
      return;
    }

    onInputChange("");

    setLocalError("");

    inputRef.current?.focus();
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section
      aria-labelledby={`${inputId}-title`}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* ======================================
          SECTION HEADER
      ====================================== */}

      <header className="border-b border-slate-100 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12 ${config.iconStyle}`}
            >
              <Icon size={23} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2
                id={`${inputId}-title`}
                className="text-base font-bold text-slate-900 sm:text-lg"
              >
                {config.title}
              </h2>

              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm sm:leading-6">
                {config.description}
              </p>
            </div>
          </div>

          {/* ITEM COUNT */}

          <span
            aria-label={`${items.length} of ${config.maxItems} items added`}
            className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums ${
              limitReached
                ? "bg-amber-100 text-amber-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {items.length}/{config.maxItems}
          </span>
        </div>
      </header>

      {/* ======================================
          EDITOR BODY
      ====================================== */}

      <div className="space-y-5 p-4 sm:p-6">
        {/* ====================================
            INPUT LABEL
        ==================================== */}

        <div>
          <label
            htmlFor={inputId}
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            {config.allowMultiple ? "Add skills" : `Add ${config.itemLabel}`}

            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          {/* ==================================
              INPUT & ADD BUTTON
          ================================== */}

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                autoComplete="off"
                value={inputValue}
                onChange={(event) => {
                  onInputChange(event.target.value);

                  setLocalError("");
                }}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) {
                    return;
                  }

                  if (event.key === "Enter") {
                    event.preventDefault();

                    if (!disabled && pendingItems.length > 0) {
                      handleAdd();
                    }
                  }
                }}
                placeholder={config.placeholder}
                disabled={disabled}
                aria-invalid={Boolean(displayError)}
                aria-describedby={
                  displayError
                    ? `${inputId}-hint ${inputId}-error`
                    : `${inputId}-hint`
                }
                className={`h-12 w-full rounded-xl border bg-white px-4 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 ${
                  displayError
                    ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-50"
                    : "border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                }`}
              />

              {/* CLEAR INPUT BUTTON */}

              {inputValue.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearInput}
                  disabled={disabled}
                  title="Clear input"
                  aria-label={`Clear ${config.itemLabel} input`}
                  className="absolute right-3 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* ADD BUTTON */}

            <button
              type="button"
              onClick={handleAdd}
              disabled={isAddDisabled}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={18} />

              {config.allowMultiple && pendingItems.length > 1
                ? `Add ${pendingItems.length} Skills`
                : "Add"}
            </button>
          </div>

          {/* ==================================
              INPUT INFORMATION
          ================================== */}

          <div
            id={`${inputId}-hint`}
            className="mt-2 flex flex-wrap items-start justify-between gap-2"
          >
            <p className="text-xs leading-5 text-slate-500">
              {config.allowMultiple
                ? "Separate skills with commas, then press Enter or click Add."
                : "Press Enter or click Add to include an item."}
            </p>

            {!config.allowMultiple && (
              <span
                className={`shrink-0 text-xs tabular-nums ${
                  inputValue.trim().length > config.maxLength
                    ? "font-semibold text-red-600"
                    : "text-slate-400"
                }`}
              >
                {inputValue.trim().length}/{config.maxLength} characters
              </span>
            )}
          </div>

          {/* SKILL CHARACTER LIMIT */}

          {config.allowMultiple && (
            <p className="mt-1 text-xs text-slate-400">
              Maximum {config.maxLength} characters per skill.
            </p>
          )}

          {/* ==================================
              VALIDATION ERROR
          ================================== */}

          {displayError && (
            <div
              id={`${inputId}-error`}
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-500" />

              <p className="break-words text-xs leading-5 text-red-600">
                {displayError}
              </p>
            </div>
          )}

          {/* ==================================
              ITEM LIMIT INFORMATION
          ================================== */}

          {limitReached ? (
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-amber-700">
              <Info size={15} className="mt-0.5 shrink-0" />

              <p className="text-xs leading-5">
                Maximum {config.maxItems} items added. Remove an existing item
                to add more.
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              {remainingItems} more {remainingItems === 1 ? "item" : "items"}{" "}
              can be added.
            </p>
          )}
        </div>

        {/* ====================================
            EMPTY STATE
        ==================================== */}

        {items.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
            <div
              className={`mx-auto flex size-12 items-center justify-center rounded-xl ${config.iconStyle}`}
            >
              <Icon size={24} aria-hidden="true" />
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-600">
              {config.emptyMessage}
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-400">
              Use the input above to add information.
            </p>
          </div>
        )}

        {/* ====================================
            SKILLS TAGS
        ==================================== */}

        {items.length > 0 && config.layout === "tags" && (
          <ul
            aria-label={config.title}
            className="flex min-h-20 flex-wrap content-start gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4"
          >
            {items.map((item, index) => (
              <li
                key={`${item}-${index}`}
                className={`inline-flex max-w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${config.itemStyle}`}
              >
                <span className="min-w-0 whitespace-pre-wrap break-all">
                  {item || "Empty item"}
                </span>

                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  disabled={disabled}
                  aria-label={`Remove ${item || "empty skill"}`}
                  title={`Remove ${item}`}
                  className="flex size-6 shrink-0 items-center justify-center rounded-md transition hover:bg-white hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* ====================================
            REQUIREMENTS & BENEFITS LIST
        ==================================== */}

        {items.length > 0 && config.layout === "list" && (
          <ul aria-label={config.title} className="space-y-2.5">
            {items.map((item, index) => (
              <li
                key={`${item}-${index}`}
                className={`flex items-start justify-between gap-3 rounded-xl border px-3 py-3 sm:px-4 ${config.itemStyle}`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <CheckCircle2
                    size={18}
                    className="mt-1 shrink-0"
                    aria-hidden="true"
                  />

                  <p className="min-w-0 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                    {item || "Empty item"}
                  </p>
                </div>

                {/* REMOVE ITEM */}

                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  disabled={disabled}
                  title="Remove item"
                  aria-label={`Remove ${item || "empty item"}`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

// ==========================================
// MAIN JOB REQUIREMENTS COMPONENT
// ==========================================

export default function JobRequirements({
  value,
  onChange,
  pendingInputs,
  onPendingInputsChange,
  errors = {},
  disabled = false,
}: JobRequirementsProps) {
  // ========================================
  // UPDATE ITEM LIST
  // ========================================

  function updateItems(field: JobRequirementField, items: string[]) {
    if (disabled) {
      return;
    }

    onChange({
      ...value,
      [field]: items,
    });
  }

  // ========================================
  // UPDATE PENDING INPUT
  // ========================================

  function updatePendingInput(field: JobRequirementField, inputValue: string) {
    if (disabled) {
      return;
    }

    onPendingInputsChange({
      ...pendingInputs,
      [field]: inputValue,
    });
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="space-y-6">
      {REQUIREMENT_SECTIONS.map((config) => (
        <RequirementEditor
          key={config.field}
          config={config}
          items={value[config.field]}
          inputValue={pendingInputs[config.field]}
          onInputChange={(inputValue) =>
            updatePendingInput(config.field, inputValue)
          }
          onChange={(items) => updateItems(config.field, items)}
          error={errors[config.field]}
          disabled={disabled}
        />
      ))}

      {/* ======================================
          OPTIONAL INFORMATION
      ====================================== */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
        <Info size={19} className="mt-0.5 shrink-0 text-blue-600" />

        <div>
          <p className="text-sm font-semibold text-blue-900">
            Help candidates understand the role
          </p>

          <p className="mt-1 text-xs leading-6 text-blue-700 sm:text-sm">
            Skills, requirements, responsibilities, and benefits are optional.
            Adding relevant information helps candidates understand the job
            before submitting an application.
          </p>
        </div>
      </div>
    </div>
  );
}
