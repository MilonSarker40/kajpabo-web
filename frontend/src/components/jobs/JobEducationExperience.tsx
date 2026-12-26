"use client";

import { useId } from "react";
import {
  BriefcaseBusiness,
  GraduationCap,
  Plus,
  Trash2,
  Info,
  type LucideIcon,
} from "lucide-react";

import {
  JOB_QUALIFICATION_LIMITS,
  cleanJobRequirements,
} from "@/modules/jobs/job-qualifications";
import type {
  JobFormData,
  JobPostingStep2Payload,
} from "@/modules/jobs/job.types";

export type JobEducationExperienceErrors = Record<string, string>;

interface Props {
  value: JobFormData;
  onChange: (value: JobFormData) => void;
  errors?: JobEducationExperienceErrors;
  disabled?: boolean;
}

type QualificationKey = "education" | "experience";

export function validateJobEducationExperience(
  value: JobFormData,
): JobEducationExperienceErrors {
  const errors: JobEducationExperienceErrors = {};

  for (const field of ["education", "experience"] as const) {
    const items = cleanJobRequirements(value[field]);
    if (items.length > JOB_QUALIFICATION_LIMITS.maxEntries) {
      errors[field] =
        `Maximum ${JOB_QUALIFICATION_LIMITS.maxEntries} requirements allowed.`;
    }

    value[field].forEach((item, index) => {
      if (item.trim().length > JOB_QUALIFICATION_LIMITS.maxLength) {
        errors[`${field}.${index}`] =
          `Must not exceed ${JOB_QUALIFICATION_LIMITS.maxLength} characters.`;
      }
    });
  }
  return errors;
}

// Keep the inferred string-array types in the wizard; the API also accepts
// nullable legacy arrays, but this form always produces plain string arrays.
export function buildJobStep2Payload(value: JobFormData) {
  return {
    education: cleanJobRequirements(value.education),
    experience: cleanJobRequirements(value.experience),
  } satisfies JobPostingStep2Payload;
}

interface RequirementSectionProps {
  field: QualificationKey;
  icon: LucideIcon;
  title: string;
  label: string;
  placeholder: string;
  addLabel: string;
  items: string[];
  onChange: (items: string[]) => void;
  errors: JobEducationExperienceErrors;
  disabled: boolean;
}

function RequirementSection({
  field,
  icon: Icon,
  title,
  label,
  placeholder,
  addLabel,
  items,
  onChange,
  errors,
  disabled,
}: RequirementSectionProps) {
  const id = useId();
  // Keep one input visible, even if the saved list is empty.
  const rows = items.length ? items : [""];
  const count = cleanJobRequirements(items).length;

  function update(index: number, text: string) {
    onChange(rows.map((item, i) => (i === index ? text : item)));
  }

  function remove(index: number) {
    onChange(rows.filter((_, i) => i !== index));
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Icon size={21} aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Optional · {count} added
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={
            disabled || rows.length >= JOB_QUALIFICATION_LIMITS.maxEntries
          }
          onClick={() => onChange([...rows, ""])}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={16} aria-hidden="true" /> {addLabel}
        </button>
      </header>
      <div className="space-y-4 p-5 sm:p-6">
        {rows.map((item, index) => {
          const inputId = `${id}-${index}`;
          const error = errors[`${field}.${index}`];
          return (
            <div key={index} className="space-y-1.5">
              <label
                htmlFor={inputId}
                className="block text-sm font-medium text-slate-700"
              >
                {label}
                {rows.length > 1 ? ` ${index + 1}` : ""}
              </label>
              <div className="flex items-start gap-2">
                <textarea
                  id={inputId}
                  rows={2}
                  value={item}
                  onChange={(event) => update(index, event.target.value)}
                  maxLength={JOB_QUALIFICATION_LIMITS.maxLength}
                  disabled={disabled}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${inputId}-error` : undefined}
                  placeholder={placeholder}
                  className={`min-h-20 min-w-0 flex-1 resize-y rounded-xl border bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:bg-slate-50 ${error ? "border-red-400 focus:ring-red-100" : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"}`}
                />
                <button
                  type="button"
                  disabled={disabled || (rows.length === 1 && !item)}
                  onClick={() => remove(index)}
                  aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
              {error && (
                <p
                  id={`${inputId}-error`}
                  role="alert"
                  className="text-xs text-red-600"
                >
                  {error}
                </p>
              )}
            </div>
          );
        })}
        {errors[field] && (
          <p role="alert" className="text-sm text-red-600">
            {errors[field]}
          </p>
        )}
        <p className="text-xs text-slate-500">
          Up to {JOB_QUALIFICATION_LIMITS.maxEntries} requirements. Empty fields
          are not saved.
        </p>
      </div>
    </section>
  );
}

export default function JobEducationExperience({
  value,
  onChange,
  errors = {},
  disabled = false,
}: Props) {
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-indigo-900">
        <Info
          size={19}
          className="mt-0.5 shrink-0 text-indigo-600"
          aria-hidden="true"
        />
        <p>
          Describe the qualifications candidates should have. Both sections are
          optional; leave them empty if you have no specific requirements.
        </p>
      </div>
      <RequirementSection
        field="education"
        icon={GraduationCap}
        title="Educational Qualifications"
        label="Education requirement"
        placeholder="e.g. Bachelor's degree in Computer Science or a related field."
        addLabel="Add Education"
        items={value.education}
        onChange={(education) => onChange({ ...value, education })}
        errors={errors}
        disabled={disabled}
      />
      <RequirementSection
        field="experience"
        icon={BriefcaseBusiness}
        title="Work Experience"
        label="Experience requirement"
        placeholder="e.g. 1–3 years of experience with React and Next.js."
        addLabel="Add Experience"
        items={value.experience}
        onChange={(experience) => onChange({ ...value, experience })}
        errors={errors}
        disabled={disabled}
      />
    </div>
  );
}
