"use client";

import { useEffect, useId, useState } from "react";

import {
  SlidersHorizontal,
  LayoutGrid,
  MapPin,
  BriefcaseBusiness,
  RotateCcw,
  ChevronDown,
  Loader2,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";

import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import {
  BANGLADESH_DISTRICTS,
  JOB_EMPLOYMENT_TYPES,
  JOB_WORK_MODES,
  normalizeJobEmploymentTypes,
  parseJobEmploymentType,
  parseJobWorkMode,
  formatJobWorkMode,
  formatEmploymentType,
} from "@/modules/jobs/job.constants";

import type {
  JobSearchParams,
  JobEmploymentType,
  JobWorkMode,
} from "@/modules/jobs/job.types";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface Props {
  filters: JobSearchParams;

  onChange: (filters: JobSearchParams) => void;

  onReset: () => void;
}

// ==========================================
// JOB CATEGORY TYPE
// ==========================================

interface JobCategory {
  id: string;
  name: string;
  slug: string;

  _count?: {
    jobs?: number;
  };
}

// ==========================================
// JOB CATEGORY API RESPONSE
// ==========================================

interface CategoryResponse {
  success: boolean;
  message?: string;
  data: JobCategory[];
}

// ==========================================
// FILTER FIELDS
// ==========================================

type FilterFields = Pick<
  JobSearchParams,
  "category" | "district" | "employmentType" | "employmentTypes" | "workMode"
>;

// Older links used employmentType=REMOTE or a single contract type.
// New filters always use the array and separate mode.
export function getEmploymentFilterSelection(filters: JobSearchParams): {
  types: JobEmploymentType[];
  mode: JobWorkMode | undefined;
} {
  const types = normalizeJobEmploymentTypes(filters.employmentTypes);
  const legacyType = parseJobEmploymentType(filters.employmentType);
  return {
    types: types.length ? types : legacyType ? [legacyType] : [],
    mode:
      parseJobWorkMode(filters.workMode) ??
      (filters.employmentType === "REMOTE" ? "REMOTE" : undefined),
  };
}

export function countActiveJobFilters(filters: JobSearchParams): number {
  const { types, mode } = getEmploymentFilterSelection(filters);
  return (
    Number(Boolean(filters.category)) +
    Number(Boolean(filters.district)) +
    types.length +
    Number(Boolean(mode))
  );
}

// ==========================================
// CATEGORY FILTER VALUE
// ==========================================

function getCategoryValue(category: JobCategory): string {
  return category.slug;
}

// ==========================================
// JOB FILTERS COMPONENT
// ==========================================

export default function JobFilters({ filters, onChange, onReset }: Props) {
  // ========================================
  // ACCESSIBLE FORM IDS
  // ========================================

  const formId = useId();
  const { types: selectedTypes, mode: selectedMode } =
    getEmploymentFilterSelection(filters);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [categories, setCategories] = useState<JobCategory[]>([]);

  const [loadingCategories, setLoadingCategories] = useState(true);

  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [retryVersion, setRetryVersion] = useState(0);

  // ========================================
  // FETCH ACTIVE JOB CATEGORIES
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCategories() {
      try {
        const response = await apiClient.get<CategoryResponse>(
          API_ENDPOINTS.JOB_CATEGORIES.ACTIVE,
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) {
          return;
        }

        const items = response.data?.data;

        if (!Array.isArray(items)) {
          throw new Error("Invalid job category response");
        }

        const validCategories = items
          .filter(
            (item) =>
              item &&
              typeof item.id === "string" &&
              typeof item.name === "string" &&
              typeof item.slug === "string" &&
              item.slug.trim().length > 0,
          )
          .sort((a, b) => a.name.localeCompare(b.name));

        setCategories(validCategories);

        setCategoryError(null);
      } catch {
        if (controller.signal.aborted) {
          return;
        }

        setCategoryError("Unable to load job categories.");
      } finally {
        if (!controller.signal.aborted) {
          setLoadingCategories(false);
        }
      }
    }

    void fetchCategories();

    return () => {
      controller.abort();
    };
  }, [retryVersion]);

  // ========================================
  // RETRY CATEGORY API
  // ========================================

  function retryCategories() {
    if (loadingCategories) return;

    setLoadingCategories(true);

    setCategoryError(null);

    setRetryVersion((previous) => previous + 1);
  }

  // ========================================
  // UPDATE FILTER
  // ========================================

  function updateFilter(values: Partial<FilterFields>) {
    onChange({
      ...filters,
      ...values,

      // Reset pagination whenever filters change.
      page: 1,
    });
  }

  // ========================================
  // CHANGE CATEGORY
  // ========================================

  function handleCategoryChange(value: string) {
    updateFilter({
      category: value || undefined,
    });
  }

  // ========================================
  // CHANGE DISTRICT
  // ========================================

  function handleDistrictChange(value: string) {
    updateFilter({
      district: value || undefined,
    });
  }

  // ========================================
  // CHANGE EMPLOYMENT TYPE
  // ========================================

  function updateEmploymentFilters(
    types: JobEmploymentType[],
    mode?: JobWorkMode,
  ) {
    updateFilter({
      employmentType: undefined,
      employmentTypes: types.length ? types : undefined,
      workMode: mode,
    });
  }

  function toggleEmploymentType(type: JobEmploymentType, checked: boolean) {
    const next = checked
      ? [...new Set([...selectedTypes, type])]
      : selectedTypes.filter((item) => item !== type);
    updateEmploymentFilters(next, selectedMode);
  }

  const activeFilterCount = countActiveJobFilters(filters);

  const hasActiveFilters = activeFilterCount > 0 || Boolean(filters.q);

  // ========================================
  // RESOLVE SELECTED CATEGORY
  // ========================================

  const selectedCategory = categories.find(
    (category) => getCategoryValue(category) === filters.category,
  );

  // Preserve existing URL values even if a
  // category is not available in the API list.

  const hasUnknownCategory = Boolean(filters.category) && !selectedCategory;

  // ========================================
  // RESOLVE SELECTED DISTRICT
  // ========================================

  const hasUnknownDistrict =
    Boolean(filters.district) &&
    !BANGLADESH_DISTRICTS.some((district) => district === filters.district);

  // ========================================
  // COMMON INPUT STYLE
  // ========================================

  const selectClassName =
    "h-12 w-full appearance-none rounded-xl " +
    "border border-slate-200 bg-white px-3 pr-10 " +
    "text-sm text-slate-700 outline-none transition " +
    "focus:border-blue-500 focus:ring-4 " +
    "focus:ring-blue-500/10 " +
    "disabled:cursor-not-allowed disabled:bg-slate-50 " +
    "disabled:text-slate-400";

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* =====================================
          FILTER HEADER
      ===================================== */}

      <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <SlidersHorizontal size={20} />
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">Filter Jobs</h3>

            <p className="mt-1 text-xs text-slate-500">
              {activeFilterCount > 0
                ? `${activeFilterCount} active ${
                    activeFilterCount === 1 ? "filter" : "filters"
                  }`
                : "Refine your search"}
            </p>
          </div>
        </div>

        {/* RESET BUTTON */}

        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilters}
          className="shrink-0 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset
        </button>
      </div>

      {/* =====================================
          FILTER CONTENT
      ===================================== */}

      <div className="space-y-6 p-5">
        {/* ===================================
            JOB CATEGORY
        =================================== */}

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <label
              htmlFor={`${formId}-category`}
              className="flex items-center gap-2 text-sm font-semibold text-slate-800"
            >
              <LayoutGrid size={17} className="text-slate-500" />
              Job Category
            </label>

            {filters.category && (
              <button
                type="button"
                onClick={() => handleCategoryChange("")}
                title="Clear category"
                aria-label="Clear category filter"
                className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* CATEGORY SELECT */}

          <div className="relative">
            <select
              id={`${formId}-category`}
              value={filters.category ?? ""}
              onChange={(event) => handleCategoryChange(event.target.value)}
              disabled={loadingCategories}
              className={selectClassName}
            >
              <option value="">
                {loadingCategories ? "Loading categories..." : "All Categories"}
              </option>

              {/* EXISTING URL CATEGORY */}

              {hasUnknownCategory && (
                <option value={filters.category}>{filters.category}</option>
              )}

              {/* DATABASE CATEGORIES */}

              {categories.map((category) => (
                <option key={category.id} value={getCategoryValue(category)}>
                  {category.name}
                </option>
              ))}
            </select>

            {loadingCategories ? (
              <Loader2
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-blue-600"
              />
            ) : (
              <ChevronDown
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            )}
          </div>

          {/* CATEGORY API ERROR */}

          {categoryError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-100 bg-red-50 p-3"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0 text-red-500"
                />

                <p className="text-xs leading-5 text-red-700">
                  {categoryError}
                </p>
              </div>

              <button
                type="button"
                onClick={retryCategories}
                disabled={loadingCategories}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline disabled:opacity-50"
              >
                <RefreshCw size={13} />
                Try Again
              </button>
            </div>
          )}

          {/* EMPTY CATEGORIES */}

          {!loadingCategories && !categoryError && categories.length === 0 && (
            <p className="mt-2 text-xs text-slate-400">
              No active categories available.
            </p>
          )}

          {/* SELECTED CATEGORY */}

          {filters.category && (
            <div className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
              Selected: {selectedCategory?.name || filters.category}
            </div>
          )}
        </section>

        {/* DIVIDER */}

        <div className="border-t border-slate-100" />

        {/* ===================================
            JOB LOCATION
        =================================== */}

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <label
              htmlFor={`${formId}-district`}
              className="flex items-center gap-2 text-sm font-semibold text-slate-800"
            >
              <MapPin size={17} className="text-slate-500" />
              Job Location
            </label>

            {filters.district && (
              <button
                type="button"
                onClick={() => handleDistrictChange("")}
                title="Clear location"
                aria-label="Clear district filter"
                className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* DISTRICT SELECT */}

          <div className="relative">
            <select
              id={`${formId}-district`}
              value={filters.district ?? ""}
              onChange={(event) => handleDistrictChange(event.target.value)}
              className={selectClassName}
            >
              <option value="">All Districts</option>

              {/* PRESERVE EXISTING LOCATION */}

              {hasUnknownDistrict && (
                <option value={filters.district}>{filters.district}</option>
              )}

              {BANGLADESH_DISTRICTS.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>

            <ChevronDown
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          {filters.district && (
            <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
              <MapPin size={13} />
              {filters.district}, Bangladesh
            </div>
          )}
        </section>

        {/* DIVIDER */}

        <div className="border-t border-slate-100" />

        {/* ===================================
            EMPLOYMENT TYPE
        =================================== */}

        <fieldset aria-describedby={`${formId}-type-hint`}>
          <legend className="mb-2 w-full">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <BriefcaseBusiness
                size={17}
                className="text-slate-500"
                aria-hidden="true"
              />
              Employment Type
            </span>
          </legend>
          <p
            id={`${formId}-type-hint`}
            className="mb-3 text-xs leading-5 text-slate-500"
          >
            Select any types to match.
          </p>
          <div className="space-y-2">
            <button
              type="button"
              aria-pressed={selectedTypes.length === 0}
              onClick={() => updateEmploymentFilters([], selectedMode)}
              className={`w-full rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition focus-visible:ring-2 focus-visible:ring-blue-500 ${selectedTypes.length === 0 ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
            >
              All Employment Types
            </button>
            {JOB_EMPLOYMENT_TYPES.map((item) => {
              const selected = selectedTypes.includes(item.value);
              return (
                <label
                  key={item.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition focus-within:ring-2 focus-within:ring-blue-400 ${selected ? "border-blue-200 bg-blue-50/70 font-semibold text-blue-700" : "border-slate-200 text-slate-600 hover:border-blue-200"}`}
                >
                  <input
                    type="checkbox"
                    name={`${formId}-employment-types`}
                    value={item.value}
                    checked={selected}
                    onChange={(event) =>
                      toggleEmploymentType(item.value, event.target.checked)
                    }
                    className="size-4 shrink-0 accent-blue-600"
                  />
                  {item.label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="border-t border-slate-100" />

        <fieldset>
          <legend className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
            <MapPin size={17} className="text-slate-500" aria-hidden="true" />
            Work Mode
          </legend>
          <div className="space-y-2">
            {[{ value: "", label: "All Work Modes" }, ...JOB_WORK_MODES].map(
              (item) => {
                const mode = parseJobWorkMode(item.value);
                const selected = selectedMode === mode;
                return (
                  <label
                    key={item.value}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition focus-within:ring-2 focus-within:ring-blue-400 ${selected ? "border-blue-200 bg-blue-50/70 font-semibold text-blue-700" : "border-slate-200 text-slate-600 hover:border-blue-200"}`}
                  >
                    <input
                      type="radio"
                      name={`${formId}-work-mode`}
                      value={item.value}
                      checked={selected}
                      onChange={() =>
                        updateEmploymentFilters(selectedTypes, mode)
                      }
                      className="size-4 shrink-0 accent-blue-600"
                    />
                    {item.label}
                  </label>
                );
              },
            )}
          </div>
        </fieldset>

        {/* ===================================
            ACTIVE FILTER SUMMARY
        =================================== */}

        {activeFilterCount > 0 && (
          <>
            <div className="border-t border-slate-100" />

            <section>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Selected Filters
              </h4>

              <div className="flex flex-wrap gap-2">
                {/* CATEGORY CHIP */}

                {filters.category && (
                  <FilterChip
                    label={selectedCategory?.name || filters.category}
                    onRemove={() => handleCategoryChange("")}
                  />
                )}

                {/* DISTRICT CHIP */}

                {filters.district && (
                  <FilterChip
                    label={filters.district}
                    onRemove={() => handleDistrictChange("")}
                  />
                )}

                {/* EMPLOYMENT TYPE CHIP */}

                {selectedTypes.map((type) => (
                  <FilterChip
                    key={type}
                    label={formatEmploymentType(type)}
                    onRemove={() => toggleEmploymentType(type, false)}
                  />
                ))}
                {selectedMode && (
                  <FilterChip
                    label={formatJobWorkMode(selectedMode)}
                    onRemove={() =>
                      updateEmploymentFilters(selectedTypes, undefined)
                    }
                  />
                )}
              </div>
            </section>
          </>
        )}

        {/* ===================================
            CLEAR ALL FILTERS
        =================================== */}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            <RotateCcw size={16} />
            Clear All Filters
          </button>
        )}
      </div>
    </div>
  );
}

// ==========================================
// FILTER CHIP PROPS
// ==========================================

interface FilterChipProps {
  label: string;
  onRemove: () => void;
}

// ==========================================
// FILTER CHIP COMPONENT
// ==========================================

function FilterChip({ label, onRemove }: FilterChipProps) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700">
      <span className="break-all">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="shrink-0 rounded p-0.5 text-blue-500 transition hover:bg-blue-100 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <X size={13} />
      </button>
    </span>
  );
}
