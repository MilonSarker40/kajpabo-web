"use client";

import { useId } from "react";

import Link from "next/link";

import {
  BriefcaseBusiness,
  Building2,
  Layers3,
  MapPin,
  Users,
  FileText,
  AlertCircle,
  Loader2,
  RefreshCw,
  Plus,
  ExternalLink,
  Laptop,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import {
  JOB_EMPLOYMENT_TYPES,
  JOB_WORK_MODES,
  isValidJobEmploymentType,
  isValidJobWorkMode,
  normalizeJobEmploymentTypes,
  JOB_VALIDATION_LIMITS,
  BANGLADESH_DISTRICTS,
} from "@/modules/jobs/job.constants";

import type {
  JobFormData,
  JobCompany,
  JobCategory,
  JobEmploymentType,
  JobWorkMode,
  JobPostingStep1Payload,
} from "@/modules/jobs/job.types";

// ==========================================
// BASIC INFORMATION FIELD TYPES
// ==========================================

export type JobBasicInformationField =
  | "title"
  | "description"
  | "companyId"
  | "category"
  | "employmentType"
  | "employmentTypes"
  | "workMode"
  | "vacancies"
  | "district";

// ==========================================
// VALIDATION ERRORS
// ==========================================

export type JobBasicInformationErrors = Partial<
  Record<JobBasicInformationField, string>
>;

// ==========================================
// OPTION TYPES
// ==========================================

type CompanyOption = Pick<JobCompany, "id" | "name">;

type CategoryOption = Pick<JobCategory, "id" | "name" | "slug">;

// ==========================================
// COMPONENT PROPS
// ==========================================

interface JobBasicInformationProps {
  value: JobFormData;

  onChange: (value: JobFormData) => void;

  companies: CompanyOption[];

  categories: CategoryOption[];

  companiesLoading?: boolean;

  categoriesLoading?: boolean;

  companiesError?: string | null;

  categoriesError?: string | null;

  errors?: JobBasicInformationErrors;

  disabled?: boolean;

  onReloadOptions?: () => void;
}

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_DISTRICT_LENGTH = 100;

const COMPANY_PROFILE_URL = "/dashboard/client/company-profile";

// ==========================================
// VALIDATE BASIC INFORMATION
// ==========================================

export function validateJobBasicInformation(
  value: JobFormData,
): JobBasicInformationErrors {
  const errors: JobBasicInformationErrors = {};

  const title = value.title.trim();

  const description = value.description.trim();

  const district = value.district.trim();

  // ========================================
  // JOB TITLE
  // ========================================

  if (!title) {
    errors.title = "Job title is required.";
  } else if (title.length < JOB_VALIDATION_LIMITS.MIN_TITLE_LENGTH) {
    errors.title = `Job title must contain at least ${JOB_VALIDATION_LIMITS.MIN_TITLE_LENGTH} characters.`;
  } else if (title.length > JOB_VALIDATION_LIMITS.MAX_TITLE_LENGTH) {
    errors.title = `Job title cannot exceed ${JOB_VALIDATION_LIMITS.MAX_TITLE_LENGTH} characters.`;
  }

  // ========================================
  // COMPANY
  // ========================================

  if (!value.companyId.trim()) {
    errors.companyId = "Please select a company.";
  }

  // ========================================
  // CATEGORY
  // ========================================

  if (!value.category.trim()) {
    errors.category = "Please select a job category.";
  }

  // ========================================
  // EMPLOYMENT TYPE
  // ========================================

  const employmentTypes = value.employmentTypes ?? [];

  if (employmentTypes.length === 0) {
    errors.employmentTypes = "Select at least one employment type.";
  } else if (
    employmentTypes.length > JOB_EMPLOYMENT_TYPES.length ||
    employmentTypes.some((type) => !isValidJobEmploymentType(type)) ||
    new Set(employmentTypes).size !== employmentTypes.length
  ) {
    errors.employmentTypes = "Please select valid, unique employment types.";
  }

  if (!isValidJobWorkMode(value.workMode)) {
    errors.workMode = "Please select a work mode.";
  }

  // ========================================
  // VACANCIES
  // ========================================

  if (!Number.isFinite(value.vacancies)) {
    errors.vacancies = "Please enter a valid number of vacancies.";
  } else if (!Number.isInteger(value.vacancies)) {
    errors.vacancies = "Vacancies must be a whole number.";
  } else if (value.vacancies < JOB_VALIDATION_LIMITS.MIN_VACANCIES) {
    errors.vacancies = `At least ${JOB_VALIDATION_LIMITS.MIN_VACANCIES} vacancy is required.`;
  } else if (value.vacancies > JOB_VALIDATION_LIMITS.MAX_VACANCIES) {
    errors.vacancies = `Maximum ${JOB_VALIDATION_LIMITS.MAX_VACANCIES} vacancies allowed.`;
  }

  // ========================================
  // DISTRICT
  // ========================================

  if (district.length > MAX_DISTRICT_LENGTH) {
    errors.district = `District cannot exceed ${MAX_DISTRICT_LENGTH} characters.`;
  }

  // ========================================
  // DESCRIPTION
  // ========================================

  if (!description) {
    errors.description = "Job description is required.";
  } else if (
    description.length < JOB_VALIDATION_LIMITS.MIN_DESCRIPTION_LENGTH
  ) {
    errors.description = `Job description must contain at least ${JOB_VALIDATION_LIMITS.MIN_DESCRIPTION_LENGTH} characters.`;
  } else if (
    description.length > JOB_VALIDATION_LIMITS.MAX_DESCRIPTION_LENGTH
  ) {
    errors.description = `Job description cannot exceed ${JOB_VALIDATION_LIMITS.MAX_DESCRIPTION_LENGTH} characters.`;
  }

  return errors;
}

// ==========================================
// BUILD STEP 1 API PAYLOAD
// ==========================================

export function buildJobStep1Payload(
  value: JobFormData,
): JobPostingStep1Payload {
  const district = value.district.trim();
  const types = value.employmentTypes ?? [];
  const workMode = value.workMode;

  if (
    !types.length ||
    types.some((type) => !isValidJobEmploymentType(type)) ||
    new Set(types).size !== types.length ||
    types.length > JOB_EMPLOYMENT_TYPES.length ||
    !isValidJobWorkMode(workMode)
  ) {
    throw new Error("Please select valid employment types and a work mode.");
  }

  return {
    title: value.title.trim(),

    description: value.description.trim(),

    category: value.category.trim(),

    companyId: value.companyId.trim(),

    employmentTypes: [...types],

    workMode,

    vacancies: value.vacancies,

    district,
  };
}

// ==========================================
// INPUT CLASS HELPER
// ==========================================

function getInputClassName(error?: string): string {
  return `
    min-w-0 w-full rounded-xl border bg-white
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

export default function JobBasicInformation({
  value,
  onChange,
  companies,
  categories,
  companiesLoading = false,
  categoriesLoading = false,
  companiesError = null,
  categoriesError = null,
  errors = {},
  disabled = false,
  onReloadOptions,
}: JobBasicInformationProps) {
  // ========================================
  // ACCESSIBLE FIELD IDS
  // ========================================

  const formId = useId();

  const ids = {
    title: `${formId}-title`,
    company: `${formId}-company`,
    category: `${formId}-category`,
    employment: `${formId}-employment`,
    workMode: `${formId}-work-mode`,
    vacancies: `${formId}-vacancies`,
    district: `${formId}-district`,
    districts: `${formId}-district-options`,
    description: `${formId}-description`,
  };

  // ========================================
  // UPDATE FIELD
  // ========================================

  function updateField<K extends JobBasicInformationField>(
    field: K,
    fieldValue: JobFormData[K],
  ): void {
    if (disabled) {
      return;
    }

    onChange({
      ...value,
      [field]: fieldValue,
    });
  }

  const selectedEmploymentTypes = normalizeJobEmploymentTypes(
    value.employmentTypes,
  );

  function toggleEmploymentType(type: JobEmploymentType, checked: boolean) {
    if (disabled) return;
    const next = checked
      ? [...selectedEmploymentTypes.filter((item) => item !== type), type]
      : selectedEmploymentTypes.filter((item) => item !== type);

    // Retain the legacy scalar for existing form consumers only.
    // The API payload uses the new array, never this projection.
    const primary = next[0];
    onChange({
      ...value,
      employmentTypes: next,
      employmentType:
        primary === "TEMPORARY"
          ? "CONTRACT"
          : (primary ?? value.employmentType),
    });
  }

  const modeIcons: Record<JobWorkMode, LucideIcon> = {
    ONSITE: Building2,
    REMOTE: Laptop,
    HYBRID: Layers3,
  };

  const modeDescriptions: Record<JobWorkMode, string> = {
    ONSITE: "Work from the company office",
    REMOTE: "Work from anywhere",
    HYBRID: "Office and remote work",
  };

  // ========================================
  // SELECTED COMPANY & CATEGORY
  // ========================================

  const selectedCompanyExists = companies.some(
    (company) => company.id === value.companyId,
  );

  const selectedCategoryExists = categories.some(
    (category) => category.slug === value.category,
  );

  // ========================================
  // OPTION STATUS
  // ========================================

  const companyUnavailable =
    !companiesLoading &&
    !companiesError &&
    Boolean(value.companyId) &&
    !selectedCompanyExists;

  const categoryUnavailable =
    !categoriesLoading &&
    !categoriesError &&
    Boolean(value.category) &&
    !selectedCategoryExists;

  const companyError =
    errors.companyId ||
    (companyUnavailable
      ? "The previously selected company is unavailable. Please select another company."
      : undefined);

  const categoryError =
    errors.category ||
    (categoryUnavailable
      ? "The previously selected category is no longer available. Please select an active category."
      : undefined);

  const optionsLoading = companiesLoading || categoriesLoading;

  // ========================================
  // CHARACTER COUNTS
  // ========================================

  const titleLength = value.title.length;

  const descriptionLength = value.description.length;

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* ======================================
          SECTION HEADER
      ====================================== */}

      <header className="border-b border-slate-100 px-5 py-5 sm:px-7">
        <div className="flex items-start justify-between gap-4 sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BriefcaseBusiness size={24} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Basic Information
              </h2>

              <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                Provide the essential details about your job opportunity.
              </p>
            </div>
          </div>

          {/* RELOAD OPTIONS */}

          {onReloadOptions && (
            <button
              type="button"
              onClick={onReloadOptions}
              disabled={disabled || optionsLoading}
              title="Reload companies and categories"
              aria-label="Reload company and category options"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={optionsLoading ? "animate-spin" : ""}
              />
            </button>
          )}
        </div>
      </header>

      {/* ======================================
          FORM CONTENT
      ====================================== */}

      <div className="space-y-6 p-5 sm:p-7">
        {/* ====================================
            JOB TITLE
        ==================================== */}

        <div>
          <FieldLabel htmlFor={ids.title} icon={BriefcaseBusiness} required>
            Job Title
          </FieldLabel>

          <input
            id={ids.title}
            name="title"
            type="text"
            value={value.title}
            onChange={(event) => updateField("title", event.target.value)}
            placeholder="e.g. Frontend Developer"
            minLength={JOB_VALIDATION_LIMITS.MIN_TITLE_LENGTH}
            maxLength={JOB_VALIDATION_LIMITS.MAX_TITLE_LENGTH}
            required
            disabled={disabled}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={
              errors.title
                ? `${ids.title}-hint ${ids.title}-error`
                : `${ids.title}-hint`
            }
            className={getInputClassName(errors.title)}
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p
              id={`${ids.title}-hint`}
              className="text-xs leading-5 text-slate-500"
            >
              Use a clear and recognizable job title.
            </p>

            <CharacterCounter
              length={titleLength}
              maxLength={JOB_VALIDATION_LIMITS.MAX_TITLE_LENGTH}
            />
          </div>

          <FieldError id={`${ids.title}-error`} message={errors.title} />
        </div>

        {/* ====================================
            COMPANY & CATEGORY
        ==================================== */}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* ==================================
              COMPANY SELECTION
          ================================== */}

          <div className="min-w-0">
            <FieldLabel htmlFor={ids.company} icon={Building2} required>
              Company
            </FieldLabel>

            <select
              id={ids.company}
              name="companyId"
              value={value.companyId}
              onChange={(event) => updateField("companyId", event.target.value)}
              required
              disabled={
                disabled ||
                companiesLoading ||
                Boolean(companiesError) ||
                companies.length === 0
              }
              aria-invalid={Boolean(companyError)}
              aria-describedby={
                companyError ? `${ids.company}-error` : undefined
              }
              className={getInputClassName(companyError)}
            >
              <option value="">
                {companiesLoading ? "Loading companies..." : "Select a company"}
              </option>

              {/* Preserve existing selection
                  until the client chooses again. */}

              {value.companyId && !selectedCompanyExists && (
                <option value={value.companyId} disabled>
                  Previously selected company
                </option>
              )}

              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>

            {/* COMPANY LOADING */}

            {companiesLoading && (
              <LoadingMessage message="Loading your companies..." />
            )}

            {/* COMPANY API ERROR */}

            {!companiesLoading && companiesError && (
              <OptionsError
                message={companiesError}
                onRetry={onReloadOptions}
                disabled={disabled}
              />
            )}

            {/* NO COMPANY AVAILABLE */}

            {!companiesLoading && !companiesError && companies.length === 0 && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">
                  Company Profile Required
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-800">
                  Create a company profile before posting a job.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {!disabled && (
                    <Link
                      href={COMPANY_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Plus size={14} />
                      Create Company
                      <ExternalLink size={12} />
                    </Link>
                  )}

                  {onReloadOptions && (
                    <button
                      type="button"
                      onClick={onReloadOptions}
                      disabled={disabled || optionsLoading}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline disabled:opacity-50"
                    >
                      <RefreshCw size={13} />
                      Reload Options
                    </button>
                  )}
                </div>

                <p className="mt-3 text-xs leading-5 text-amber-700">
                  After creating a company in the new tab, return and reload the
                  options.
                </p>
              </div>
            )}

            <FieldError id={`${ids.company}-error`} message={companyError} />
          </div>

          {/* ==================================
              JOB CATEGORY
          ================================== */}

          <div className="min-w-0">
            <FieldLabel htmlFor={ids.category} icon={Layers3} required>
              Job Category
            </FieldLabel>

            <select
              id={ids.category}
              name="category"
              value={value.category}
              onChange={(event) => updateField("category", event.target.value)}
              required
              disabled={
                disabled ||
                categoriesLoading ||
                Boolean(categoriesError) ||
                categories.length === 0
              }
              aria-invalid={Boolean(categoryError)}
              aria-describedby={
                categoryError ? `${ids.category}-error` : undefined
              }
              className={getInputClassName(categoryError)}
            >
              <option value="">
                {categoriesLoading
                  ? "Loading categories..."
                  : "Select job category"}
              </option>

              {/* PREVIOUS CATEGORY */}

              {value.category && !selectedCategoryExists && (
                <option value={value.category} disabled>
                  Previously selected category
                </option>
              )}

              {/* ACTIVE CATEGORIES */}

              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>

            {/* CATEGORY LOADING */}

            {categoriesLoading && (
              <LoadingMessage message="Loading active categories..." />
            )}

            {/* CATEGORY API ERROR */}

            {!categoriesLoading && categoriesError && (
              <OptionsError
                message={categoriesError}
                onRetry={onReloadOptions}
                disabled={disabled || optionsLoading}
              />
            )}

            {/* NO ACTIVE CATEGORY */}

            {!categoriesLoading &&
              !categoriesError &&
              categories.length === 0 && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs leading-5 text-amber-800">
                    No active job categories are currently available.
                  </p>

                  {onReloadOptions && (
                    <button
                      type="button"
                      onClick={onReloadOptions}
                      disabled={disabled || optionsLoading}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline disabled:opacity-50"
                    >
                      <RefreshCw size={13} />
                      Reload Categories
                    </button>
                  )}
                </div>
              )}

            <FieldError id={`${ids.category}-error`} message={categoryError} />
          </div>
        </div>

        {/* Employment arrangement */}
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <fieldset
            disabled={disabled}
            aria-describedby={`${ids.employment}-hint${errors.employmentTypes ? ` ${ids.employment}-error` : ""}`}
            className="min-w-0"
          >
            <legend className="w-full">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BriefcaseBusiness
                    size={17}
                    className="text-indigo-600"
                    aria-hidden="true"
                  />
                  Employment Type{" "}
                  <span className="text-red-500" aria-hidden="true">
                    *
                  </span>
                </span>
                <span
                  className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700"
                  aria-live="polite"
                >
                  {selectedEmploymentTypes.length} selected
                </span>
              </span>
            </legend>
            <p
              id={`${ids.employment}-hint`}
              className="mb-3 mt-2 text-xs leading-5 text-slate-500"
            >
              Select one or more employment types.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {JOB_EMPLOYMENT_TYPES.map((option) => {
                const checked = selectedEmploymentTypes.includes(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex min-h-14 min-w-0 items-center gap-3 rounded-xl border px-3 py-3 text-sm font-medium transition focus-within:ring-2 focus-within:ring-indigo-300 ${checked ? "border-indigo-500 bg-indigo-50 text-indigo-900" : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"} ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                  >
                    <input
                      type="checkbox"
                      name="employmentTypes"
                      value={option.value}
                      checked={checked}
                      onChange={(event) =>
                        toggleEmploymentType(option.value, event.target.checked)
                      }
                      aria-invalid={Boolean(errors.employmentTypes)}
                      className="size-4 shrink-0 accent-indigo-600"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
            <FieldError
              id={`${ids.employment}-error`}
              message={errors.employmentTypes}
            />
          </fieldset>

          <fieldset
            disabled={disabled}
            aria-describedby={`${ids.workMode}-hint${errors.workMode ? ` ${ids.workMode}-error` : ""}`}
            className="min-w-0 border-t border-slate-200 pt-4"
          >
            <legend className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MapPin
                size={17}
                className="text-indigo-600"
                aria-hidden="true"
              />
              Work Mode{" "}
              <span className="text-red-500" aria-hidden="true">
                *
              </span>
            </legend>
            <p
              id={`${ids.workMode}-hint`}
              className="mb-3 text-xs leading-5 text-slate-500"
            >
              Choose how employees will work.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {JOB_WORK_MODES.map((option) => {
                const Icon = modeIcons[option.value];
                const checked = value.workMode === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex min-w-0 items-start gap-2 rounded-xl border p-3 transition focus-within:ring-2 focus-within:ring-indigo-300 ${checked ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white hover:border-indigo-300"} ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                  >
                    <input
                      type="radio"
                      name={ids.workMode}
                      value={option.value}
                      checked={checked}
                      onChange={() => updateField("workMode", option.value)}
                      aria-invalid={Boolean(errors.workMode)}
                      className="mt-1 size-4 shrink-0 accent-indigo-600"
                    />
                    <span className="min-w-0">
                      <Icon
                        size={20}
                        className={
                          checked
                            ? "mb-2 text-indigo-600"
                            : "mb-2 text-slate-500"
                        }
                        aria-hidden="true"
                      />
                      <span
                        className={`block text-sm font-semibold ${checked ? "text-indigo-900" : "text-slate-800"}`}
                      >
                        {option.label}
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-slate-500">
                        {modeDescriptions[option.value]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            <FieldError
              id={`${ids.workMode}-error`}
              message={errors.workMode}
            />
          </fieldset>
        </section>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* ==================================
              NUMBER OF VACANCIES
          ================================== */}

          <div className="min-w-0">
            <FieldLabel htmlFor={ids.vacancies} icon={Users} required>
              Number of Vacancies
            </FieldLabel>

            <input
              id={ids.vacancies}
              name="vacancies"
              type="number"
              inputMode="numeric"
              min={JOB_VALIDATION_LIMITS.MIN_VACANCIES}
              max={JOB_VALIDATION_LIMITS.MAX_VACANCIES}
              step={1}
              value={
                Number.isFinite(value.vacancies) && value.vacancies !== 0
                  ? value.vacancies
                  : ""
              }
              onChange={(event) => {
                const inputValue = event.target.value;

                updateField(
                  "vacancies",
                  inputValue === "" ? 0 : Number(inputValue),
                );
              }}
              placeholder="e.g. 5"
              required
              disabled={disabled}
              aria-invalid={Boolean(errors.vacancies)}
              aria-describedby={
                errors.vacancies
                  ? `${ids.vacancies}-hint ${ids.vacancies}-error`
                  : `${ids.vacancies}-hint`
              }
              className={getInputClassName(errors.vacancies)}
            />

            <p
              id={`${ids.vacancies}-hint`}
              className="mt-2 text-xs leading-5 text-slate-500"
            >
              Number of employees you want to hire.
            </p>

            <FieldError
              id={`${ids.vacancies}-error`}
              message={errors.vacancies}
            />
          </div>

          {/* District / Location */}
          <div className="min-w-0">
            <FieldLabel htmlFor={ids.district} icon={MapPin}>
              District / Location
            </FieldLabel>

            <input
              id={ids.district}
              name="district"
              type="text"
              list={ids.districts}
              value={value.district}
              onChange={(event) => updateField("district", event.target.value)}
              placeholder="Select or enter a district"
              maxLength={MAX_DISTRICT_LENGTH}
              disabled={disabled}
              aria-invalid={Boolean(errors.district)}
              aria-describedby={
                errors.district
                  ? `${ids.district}-hint ${ids.district}-error`
                  : `${ids.district}-hint`
              }
              className={getInputClassName(errors.district)}
            />

            {/* BANGLADESH DISTRICT SUGGESTIONS */}

            <datalist id={ids.districts}>
              {BANGLADESH_DISTRICTS.map((district) => (
                <option key={district} value={district} />
              ))}
            </datalist>

            <p
              id={`${ids.district}-hint`}
              className="mt-2 text-xs leading-5 text-slate-500"
            >
              {value.workMode === "REMOTE"
                ? "Optional for remote jobs."
                : "Select a district or enter the job location."}
            </p>

            <FieldError
              id={`${ids.district}-error`}
              message={errors.district}
            />
          </div>
        </div>

        {/* ====================================
            JOB DESCRIPTION
        ==================================== */}

        <div>
          <FieldLabel htmlFor={ids.description} icon={FileText} required>
            Job Description
          </FieldLabel>

          <textarea
            id={ids.description}
            name="description"
            rows={10}
            value={value.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Describe the job role, key responsibilities, daily tasks and expectations from candidates..."
            minLength={JOB_VALIDATION_LIMITS.MIN_DESCRIPTION_LENGTH}
            maxLength={JOB_VALIDATION_LIMITS.MAX_DESCRIPTION_LENGTH}
            required
            disabled={disabled}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description
                ? `${ids.description}-hint ${ids.description}-error`
                : `${ids.description}-hint`
            }
            className={`${getInputClassName(
              errors.description,
            )} min-h-44 resize-y leading-7`}
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p
              id={`${ids.description}-hint`}
              className="text-xs leading-5 text-slate-500"
            >
              Minimum {JOB_VALIDATION_LIMITS.MIN_DESCRIPTION_LENGTH} characters
              required.
            </p>

            <CharacterCounter
              length={descriptionLength}
              maxLength={JOB_VALIDATION_LIMITS.MAX_DESCRIPTION_LENGTH}
            />
          </div>

          <FieldError
            id={`${ids.description}-error`}
            message={errors.description}
          />
        </div>

        {/* REQUIRED FIELD NOTICE */}

        <p className="border-t border-slate-100 pt-4 text-xs text-slate-500">
          Fields marked with{" "}
          <span className="font-semibold text-red-500">*</span> are required.
        </p>
      </div>
    </section>
  );
}

// ==========================================
// FIELD LABEL COMPONENT
// ==========================================

function FieldLabel({
  htmlFor,
  icon: Icon,
  required = false,
  children,
}: {
  htmlFor: string;
  icon: LucideIcon;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700"
    >
      <Icon size={16} aria-hidden="true" className="shrink-0 text-slate-400" />

      {children}

      {required ? (
        <span aria-hidden="true" className="text-red-500">
          *
        </span>
      ) : (
        <span className="text-xs font-normal text-slate-400">(Optional)</span>
      )}
    </label>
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

// ==========================================
// CHARACTER COUNTER
// ==========================================

function CharacterCounter({
  length,
  maxLength,
}: {
  length: number;
  maxLength: number;
}) {
  const nearLimit = length >= maxLength * 0.9;

  const reachedLimit = length >= maxLength;

  return (
    <span
      className={`shrink-0 text-xs font-medium tabular-nums ${
        reachedLimit
          ? "text-red-600"
          : nearLimit
            ? "text-amber-600"
            : "text-slate-400"
      }`}
    >
      {length}/{maxLength}
    </span>
  );
}

// ==========================================
// LOADING MESSAGE
// ==========================================

function LoadingMessage({ message }: { message: string }) {
  return (
    <p
      role="status"
      className="mt-2 flex items-center gap-2 text-xs font-medium text-indigo-600"
    >
      <Loader2 size={14} className="animate-spin" />

      {message}
    </p>
  );
}

// ==========================================
// OPTIONS ERROR COMPONENT
// ==========================================

function OptionsError({
  message,
  onRetry,
  disabled = false,
}: {
  message: string;
  onRetry?: () => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="alert"
      className="mt-3 rounded-xl border border-red-100 bg-red-50 p-3"
    >
      <div className="flex items-start gap-2">
        <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-500" />
        <p className="min-w-0 break-words text-xs leading-5 text-red-700">
          {message}
        </p>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={disabled}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
        >
          <RefreshCw size={13} />
          Try Again
        </button>
      )}
    </div>
  );
}
