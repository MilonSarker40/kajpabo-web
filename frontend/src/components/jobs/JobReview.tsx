"use client";

import type { ReactNode } from "react";

import {
  BriefcaseBusiness,
  Building2,
  Layers3,
  MapPin,
  Users,
  GraduationCap,
  Wallet,
  CalendarDays,
  Code2,
  ListChecks,
  Gift,
  Pencil,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Send,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import {
  formatEmploymentType,
  formatJobEmploymentTypes,
  formatJobWorkMode,
  normalizeJobEmploymentTypes,
  formatJobVacancies,
  formatJobStatus,
  JOB_STATUS_STYLES,
  getJobPostingProgress,
  isJobPostingComplete,
  REQUIRED_JOB_POSTING_STEPS,
} from "@/modules/jobs/job.constants";

import type {
  JobFormData,
  JobPostingDataStep,
  JobStatus,
} from "@/modules/jobs/job.types";

import { cleanJobRequirements } from "@/modules/jobs/job-qualifications";

import {
  getJobDeadlineInputValue,
  validateJobSalaryDeadline,
} from "./JobSalaryDeadline";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface JobReviewProps {
  value: JobFormData;

  companyName?: string | null;

  categoryName?: string | null;

  completedSteps: number;

  jobStatus?: JobStatus;

  editingExistingJob?: boolean;

  hasUnsavedChanges?: boolean;

  savedDeadline?: string | null;

  salaryCurrency?: string;

  onEditStep: (step: JobPostingDataStep) => void;

  onSubmit?: () => void;

  submitting?: boolean;

  disabled?: boolean;
}

// ==========================================
// REVIEW SECTION PROPS
// ==========================================

interface ReviewSectionProps {
  title: string;

  description?: string;

  icon: LucideIcon;

  iconStyle?: string;

  onEdit?: () => void;

  disabled?: boolean;

  children: ReactNode;
}

// ==========================================
// REUSABLE REVIEW SECTION
// ==========================================

function ReviewSection({
  title,
  description,
  icon: Icon,
  iconStyle = "bg-blue-50 text-blue-600",
  onEdit,
  disabled = false,
  children,
}: ReviewSectionProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* SECTION HEADER */}

      <header className="flex items-start justify-between gap-3 border-b border-slate-100 p-4 sm:items-center sm:p-6">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
          >
            <Icon size={22} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 sm:text-base">
              {title}
            </h3>

            {description && (
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* EDIT BUTTON */}

        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            disabled={disabled}
            aria-label={`Edit ${title}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-blue-600 transition hover:border-blue-200 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Pencil size={14} />
            Edit
          </button>
        )}
      </header>

      {/* SECTION BODY */}

      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

// ==========================================
// REVIEW INFORMATION FIELD
// ==========================================

function ReviewField({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value?: string | null;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
      {Icon && (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-100 bg-white text-slate-500">
          <Icon size={17} aria-hidden="true" />
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500">{label}</p>

        <p className="mt-1.5 break-words text-sm font-semibold leading-6 text-slate-900">
          {value?.trim() || "Not specified"}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// EMPTY INFORMATION
// ==========================================

function EmptyInformation({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
      <p className="text-sm leading-6 text-slate-500">{message}</p>
    </div>
  );
}

// ==========================================
// BANGLADESH DATE FORMATTER
// ==========================================

function formatReviewDate(value?: string | null, includeTime = false): string {
  if (!value) {
    return "Not specified";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  const options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  };

  if (includeTime) {
    options.hour = "2-digit";
    options.minute = "2-digit";
    options.hour12 = true;
  }

  return new Intl.DateTimeFormat("en-BD", options).format(date);
}

// ==========================================
// FORMAT SALARY FOR REVIEW
// ==========================================

function formatReviewSalary(
  minimum: string,
  maximum: string,
  currency: string,
): string {
  const min = minimum.trim() ? Number(minimum) : null;

  const max = maximum.trim() ? Number(maximum) : null;

  if (
    (min !== null && (!Number.isFinite(min) || min < 0)) ||
    (max !== null && (!Number.isFinite(max) || max < 0))
  ) {
    return "Invalid salary range";
  }

  const symbol = currency === "BDT" ? "৳" : `${currency} `;

  const format = (amount: number) =>
    `${symbol}${new Intl.NumberFormat("en-BD", {
      maximumFractionDigits: 2,
    }).format(amount)}`;

  // Salary is optional.

  if (min === null && max === null) {
    return "Negotiable";
  }

  if (min !== null && max !== null) {
    if (min > max) {
      return "Invalid salary range";
    }

    if (min === max) {
      return format(min);
    }

    return `${format(min)} - ${format(max)}`;
  }

  if (min !== null) {
    return `From ${format(min)}`;
  }

  if (max !== null) {
    return `Up to ${format(max)}`;
  }

  return "Negotiable";
}

// ==========================================
// RESOLVE APPLICATION DEADLINE
// ==========================================

function resolveReviewDeadline(
  inputValue: string,
  savedDeadline?: string | null,
): string | null {
  const selectedDate = inputValue.trim();

  if (!selectedDate) {
    return null;
  }

  // Preserve the existing exact deadline when
  // its date has not been modified.

  if (
    savedDeadline &&
    selectedDate === getJobDeadlineInputValue(savedDeadline)
  ) {
    return savedDeadline;
  }

  // Newly selected dates expire at the end of
  // the selected day in Bangladesh.

  if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
    return null;
  }

  const deadline = new Date(`${selectedDate}T23:59:59.999+06:00`);

  if (Number.isNaN(deadline.getTime())) {
    return null;
  }

  const deadlineISO = deadline.toISOString();

  // Reject normalized invalid dates.

  if (getJobDeadlineInputValue(deadlineISO) !== selectedDate) {
    return null;
  }

  return deadlineISO;
}

// ==========================================
// REVIEW ITEM LIST
// ==========================================

function ReviewItemList({
  items,
  emptyMessage,
  iconStyle = "text-emerald-600",
}: {
  items: string[];

  emptyMessage: string;

  iconStyle?: string;
}) {
  if (items.length === 0) {
    return <EmptyInformation message={emptyMessage} />;
  }

  return (
    <ul className="space-y-2.5">
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3"
        >
          <CheckCircle2
            size={17}
            aria-hidden="true"
            className={`mt-1 shrink-0 ${iconStyle}`}
          />

          <span className="min-w-0 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
            {item.trim() || "Empty item"}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ==========================================
// MAIN JOB REVIEW COMPONENT
// ==========================================

export default function JobReview({
  value,

  companyName,

  categoryName,

  completedSteps,

  jobStatus = "DRAFT",

  editingExistingJob = false,

  hasUnsavedChanges = false,

  savedDeadline,

  salaryCurrency = "BDT",

  onEditStep,

  onSubmit,

  submitting = false,

  disabled = false,
}: JobReviewProps) {
  // ========================================
  // PROGRESS INFORMATION
  // ========================================

  const safeCompletedSteps = Number.isFinite(completedSteps)
    ? Math.min(
        REQUIRED_JOB_POSTING_STEPS,
        Math.max(0, Math.floor(completedSteps)),
      )
    : 0;

  const progress = getJobPostingProgress(safeCompletedSteps);

  const isComplete = isJobPostingComplete(completedSteps);

  const isDisabled = disabled || submitting;

  const isSaved = isComplete && !hasUnsavedChanges;
  const employmentTypes = normalizeJobEmploymentTypes(value.employmentTypes);

  // ========================================
  // SALARY VALIDATION
  // ========================================

  const salaryErrors = validateJobSalaryDeadline(value, savedDeadline);

  const hasSalaryError = Boolean(
    salaryErrors.salaryMin || salaryErrors.salaryMax,
  );

  const currency = salaryCurrency.trim().toUpperCase() || "BDT";

  const salary = hasSalaryError
    ? "Invalid salary range"
    : formatReviewSalary(value.salaryMin, value.salaryMax, currency);

  // ========================================
  // DEADLINE INFORMATION
  // ========================================

  const deadline = resolveReviewDeadline(
    value.applicationDeadline,
    savedDeadline,
  );

  const deadlineTime = deadline ? new Date(deadline).getTime() : null;

  const isDeadlinePassed =
    deadlineTime !== null &&
    Number.isFinite(deadlineTime) &&
    deadlineTime <= Date.now();

  const hasDeadlineError = Boolean(salaryErrors.applicationDeadline);

  const deadlineLabel = value.applicationDeadline.trim()
    ? deadline
      ? formatReviewDate(deadline)
      : "Invalid deadline"
    : "No specific deadline";

  // ========================================
  // SUBMISSION AVAILABILITY
  // ========================================

  const canSubmit =
    !isDisabled &&
    !hasSalaryError &&
    !hasDeadlineError &&
    (editingExistingJob || isSaved);

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="space-y-6">
      {/* ======================================
          DRAFT PROGRESS
      ====================================== */}

      {!editingExistingJob && (
        <section
          className={`rounded-2xl border p-5 sm:p-6 ${
            isSaved
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-amber-200 bg-amber-50/70"
          }`}
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <div
              className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
                isSaved
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-amber-100 text-amber-600"
              }`}
            >
              {isSaved ? <CheckCircle2 size={26} /> : <AlertCircle size={26} />}
            </div>

            <div className="min-w-0 flex-1">
              <h2
                className={`text-base font-bold sm:text-lg ${
                  isSaved ? "text-emerald-900" : "text-amber-900"
                }`}
              >
                {hasUnsavedChanges
                  ? "Unsaved Job Information"
                  : isComplete
                    ? "All Job Information Saved"
                    : "Job Information Incomplete"}
              </h2>

              <p
                className={`mt-1 text-sm leading-6 ${
                  isSaved ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {hasUnsavedChanges
                  ? "Save your changes before submitting the job."
                  : isComplete
                    ? "Review your information before submitting for admin approval."
                    : "Complete and save the required steps before submitting."}
              </p>
            </div>

            <span
              className={`shrink-0 text-xl font-bold tabular-nums ${
                isSaved ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {progress}%
            </span>
          </div>

          {/* PROGRESS BAR */}

          <div
            role="progressbar"
            aria-label="Saved job information"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mt-5 h-2 overflow-hidden rounded-full bg-white"
          >
            <div
              style={{
                width: `${progress}%`,
              }}
              className={`h-full rounded-full transition-all duration-300 ${
                isSaved ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
          </div>

          <p className="mt-3 text-xs font-medium text-slate-600">
            {safeCompletedSteps} of {REQUIRED_JOB_POSTING_STEPS} data steps
            saved
          </p>
        </section>
      )}

      {/* ======================================
          EXISTING JOB REVIEW
      ====================================== */}

      {editingExistingJob && (
        <section
          className={`flex items-start gap-4 rounded-2xl border p-5 sm:p-6 ${
            hasUnsavedChanges
              ? "border-amber-200 bg-amber-50"
              : "border-blue-200 bg-blue-50"
          }`}
        >
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
              hasUnsavedChanges
                ? "bg-amber-100 text-amber-600"
                : "bg-blue-100 text-blue-600"
            }`}
          >
            <ClipboardCheck size={25} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-bold text-slate-900">Review Job Changes</h2>

            <p className="mt-1 text-sm leading-6 text-slate-600">
              {hasUnsavedChanges
                ? "Your edited information has not been saved yet. Review all changes before continuing."
                : "Review the current job information before saving or submitting."}
            </p>
          </div>
        </section>
      )}

      {/* ======================================
          BASIC INFORMATION
      ====================================== */}

      <ReviewSection
        title="Basic Information"
        description="Job and company details"
        icon={BriefcaseBusiness}
        onEdit={() => onEditStep(1)}
        disabled={isDisabled}
      >
        <div className="mb-6 flex items-start gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <BriefcaseBusiness size={27} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="break-words text-xl font-bold text-slate-900 sm:text-2xl">
              {value.title.trim() || "Untitled Job"}
            </h2>

            <p className="mt-1 break-words text-sm text-slate-500">
              {companyName?.trim() || "Company not specified"}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {employmentTypes.map((type) => (
                <span
                  key={type}
                  className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                >
                  {formatEmploymentType(type)}
                </span>
              ))}
              {value.workMode && (
                <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                  {formatJobWorkMode(value.workMode)}
                </span>
              )}

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  JOB_STATUS_STYLES[jobStatus] || "bg-slate-100 text-slate-600"
                }`}
              >
                {formatJobStatus(jobStatus)}
              </span>

              {editingExistingJob && hasUnsavedChanges && (
                <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700">
                  Unsaved Changes
                </span>
              )}
            </div>
          </div>
        </div>

        {/* BASIC DETAILS */}

        <div className="grid gap-3 sm:grid-cols-2">
          <ReviewField label="Company" value={companyName} icon={Building2} />

          <ReviewField
            label="Job Category"
            value={categoryName}
            icon={Layers3}
          />

          <ReviewField
            label="Employment Types"
            value={formatJobEmploymentTypes(employmentTypes)}
            icon={BriefcaseBusiness}
          />

          <ReviewField
            label="Work Mode"
            value={formatJobWorkMode(value.workMode)}
            icon={MapPin}
          />

          <ReviewField
            label="Number of Vacancies"
            value={formatJobVacancies(value.vacancies)}
            icon={Users}
          />

          <ReviewField
            label="District / Location"
            value={value.district}
            icon={MapPin}
          />
        </div>

        {/* JOB DESCRIPTION */}

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h4 className="font-semibold text-slate-900">Job Description</h4>

          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
            {value.description.trim() || "No description provided."}
          </p>
        </div>
      </ReviewSection>

      {/* ======================================
          EDUCATION & EXPERIENCE
      ====================================== */}

      <ReviewSection
        title="Education & Experience"
        description="Candidate qualifications"
        icon={GraduationCap}
        iconStyle="bg-indigo-50 text-indigo-600"
        onEdit={() => onEditStep(2)}
        disabled={isDisabled}
      >
        <div className="space-y-6">
          <div>
            <h4 className="mb-3 text-sm font-semibold text-slate-900 sm:text-base">
              Educational Qualifications
            </h4>
            <ReviewItemList
              items={cleanJobRequirements(value.education)}
              emptyMessage="No specific education requirements."
              iconStyle="text-indigo-600"
            />
          </div>
          <div className="border-t border-slate-100 pt-6">
            <h4 className="mb-3 text-sm font-semibold text-slate-900 sm:text-base">
              Work Experience
            </h4>
            <ReviewItemList
              items={cleanJobRequirements(value.experience)}
              emptyMessage="No specific work experience requirements."
              iconStyle="text-indigo-600"
            />
          </div>
        </div>
      </ReviewSection>

      {/* ======================================
          SALARY & DEADLINE
      ====================================== */}

      <ReviewSection
        title="Salary & Deadline"
        description="Compensation and application period"
        icon={Wallet}
        iconStyle="bg-emerald-50 text-emerald-600"
        onEdit={() => onEditStep(3)}
        disabled={isDisabled}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {/* SALARY */}

          <div
            className={`rounded-xl border p-5 ${
              hasSalaryError
                ? "border-red-100 bg-red-50"
                : "border-emerald-100 bg-emerald-50/70"
            }`}
          >
            <div
              className={`flex items-center gap-2 ${
                hasSalaryError ? "text-red-600" : "text-emerald-700"
              }`}
            >
              <Wallet size={19} />

              <span className="text-sm font-medium">Salary Range</span>
            </div>

            <p
              className={`mt-3 break-words text-xl font-bold sm:text-2xl ${
                hasSalaryError ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {salary}
            </p>

            <p className="mt-1 text-xs text-slate-500">Currency: {currency}</p>
          </div>

          {/* APPLICATION DEADLINE */}

          <div
            className={`rounded-xl border p-5 ${
              hasDeadlineError
                ? "border-red-100 bg-red-50"
                : "border-blue-100 bg-blue-50/70"
            }`}
          >
            <div
              className={`flex items-center gap-2 ${
                hasDeadlineError ? "text-red-600" : "text-blue-700"
              }`}
            >
              <CalendarDays size={19} />

              <span className="text-sm font-medium">Application Deadline</span>
            </div>

            <p
              className={`mt-3 text-xl font-bold ${
                hasDeadlineError ? "text-red-700" : "text-blue-700"
              }`}
            >
              {deadlineLabel}
            </p>

            {deadline && (
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {formatReviewDate(deadline, true)}

                {" (Bangladesh time)"}
              </p>
            )}

            {isDeadlinePassed && (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                <AlertCircle size={13} />
                Deadline passed
              </span>
            )}
          </div>
        </div>

        {/* VALIDATION INFORMATION */}

        {(hasSalaryError || hasDeadlineError) && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-red-800">
                Please review your salary and application deadline.
              </p>

              <ul className="mt-2 space-y-1 text-xs leading-5 text-red-700">
                {Object.entries(salaryErrors).map(([field, message]) => (
                  <li key={field}>{message}</li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => onEditStep(3)}
                disabled={isDisabled}
                className="mt-3 text-xs font-semibold text-red-700 underline disabled:opacity-50"
              >
                Edit salary and deadline
              </button>
            </div>
          </div>
        )}
      </ReviewSection>

      {/* ======================================
          SKILLS, REQUIREMENTS & BENEFITS
      ====================================== */}

      <ReviewSection
        title="Skills, Requirements & Benefits"
        description="Job expectations and employee benefits"
        icon={ListChecks}
        onEdit={() => onEditStep(4)}
        disabled={isDisabled}
      >
        <div className="space-y-6">
          {/* ==================================
              REQUIRED SKILLS
          ================================== */}

          <div>
            <div className="mb-3 flex items-center gap-2">
              <Code2 size={19} className="text-blue-600" />

              <h4 className="font-semibold text-slate-900">Required Skills</h4>
            </div>

            {value.skills.length === 0 ? (
              <EmptyInformation message="No specific skills required." />
            ) : (
              <ul className="flex flex-wrap gap-2">
                {value.skills.map((skill, index) => (
                  <li
                    key={`${skill}-${index}`}
                    className="max-w-full break-words rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* ==================================
              REQUIREMENTS & RESPONSIBILITIES
          ================================== */}

          <div className="border-t border-slate-100 pt-5">
            <div className="mb-3 flex items-center gap-2">
              <ListChecks size={19} className="shrink-0 text-indigo-600" />

              <h4 className="font-semibold text-slate-900">
                Requirements & Responsibilities
              </h4>
            </div>

            <ReviewItemList
              items={value.requirements}
              emptyMessage="No additional requirements specified."
              iconStyle="text-indigo-600"
            />
          </div>

          {/* ==================================
              BENEFITS & PERKS
          ================================== */}

          <div className="border-t border-slate-100 pt-5">
            <div className="mb-3 flex items-center gap-2">
              <Gift size={19} className="text-emerald-600" />

              <h4 className="font-semibold text-slate-900">Benefits & Perks</h4>
            </div>

            <ReviewItemList
              items={value.benefits}
              emptyMessage="No additional benefits specified."
            />
          </div>
        </div>
      </ReviewSection>

      {/* ======================================
          ADMIN APPROVAL INFORMATION
      ====================================== */}

      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <ShieldCheck size={23} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-amber-900">
            {editingExistingJob
              ? "Job Update & Approval"
              : "Admin Review Required"}
          </h3>

          <p className="mt-1 text-sm leading-6 text-amber-800">
            {editingExistingJob
              ? "Depending on the changes and current job status, your updated job may require admin approval again."
              : "After submission, your job will be reviewed by our administration team. It will become publicly available after approval."}
          </p>
        </div>
      </div>

      {/* ======================================
          OPTIONAL SUBMIT ACTION
      ====================================== */}

      {/* The parent JobForm normally provides
          its own submission buttons. */}

      {onSubmit && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ClipboardCheck size={23} />
              </div>

              <div>
                <h3 className="font-bold text-slate-900">Ready to Submit?</h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Check that all job information is correct before submitting.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}

              {submitting ? "Submitting Job..." : "Submit for Admin Review"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
