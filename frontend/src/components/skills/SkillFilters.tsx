"use client";

import { useEffect, useId } from "react";

import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { useJobCategoryStore } from "@/modules/job-categories/job-category.store";

import {
  SKILL_LIMITS,
  SKILL_PRICING_TYPES,
  SKILL_WORK_MODES,
} from "@/modules/skills/skill.constants";

import type {
  ServicePricingType,
  ServiceWorkMode,
} from "@/modules/skills/skill.types";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface Props {
  search: string;
  category: string;

  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;

  district?: string;
  workMode?: ServiceWorkMode | "";
  pricingType?: ServicePricingType | "";

  onDistrictChange?: (value: string) => void;

  onWorkModeChange?: (value: ServiceWorkMode | "") => void;

  onPricingTypeChange?: (value: ServicePricingType | "") => void;

  onReset?: () => void;
}

// ==========================================
// SHARED STYLES
// ==========================================

const controlClass =
  "h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-70";

const labelClass = "mb-2 block text-xs font-semibold text-slate-600";

// ==========================================
// SKILL FILTERS
// ==========================================

export default function SkillFilters({
  search,
  category,
  district = "",
  workMode = "",
  pricingType = "",
  onSearchChange,
  onCategoryChange,
  onDistrictChange,
  onWorkModeChange,
  onPricingTypeChange,
  onReset,
}: Props) {
  const id = useId();

  // ========================================
  // CATEGORY STORE
  // ========================================

  const activeCategories = useJobCategoryStore(
    (state) => state.activeCategories,
  );

  const activeLoading = useJobCategoryStore((state) => state.activeLoading);

  const activeLoaded = useJobCategoryStore((state) => state.activeLoaded);

  const activeError = useJobCategoryStore((state) => state.activeError);

  const fetchActiveCategories = useJobCategoryStore(
    (state) => state.fetchActiveCategories,
  );

  // ========================================
  // FETCH ACTIVE CATEGORIES
  // ========================================

  useEffect(() => {
    void fetchActiveCategories().catch(() => undefined);
  }, [fetchActiveCategories]);

  // ========================================
  // DERIVED VALUES
  // ========================================

  const categories = activeCategories.filter((item) => item.isActive);

  const categoriesLoading = activeLoading || (!activeLoaded && !activeError);

  const hasSelectedCategory = categories.some((item) => item.name === category);

  const hasFilters = Boolean(
    search.trim() ||
    category.trim() ||
    district.trim() ||
    workMode ||
    pricingType,
  );

  // ========================================
  // REFRESH CATEGORIES
  // ========================================

  const handleRefreshCategories = () => {
    void fetchActiveCategories().catch(() => undefined);
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <section
      aria-label="Service search and filters"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* ==================================
          FILTER HEADER
      ================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <SlidersHorizontal size={19} strokeWidth={2} aria-hidden="true" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Filter services
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              Find the right service for your needs.
            </p>
          </div>
        </div>

        {onReset && hasFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset filters
          </button>
        )}
      </div>

      <div className="space-y-5 p-4 sm:p-5">
        {/* ==================================
            SEARCH SERVICES
        ================================== */}

        <div>
          <label htmlFor={`${id}-search`} className={labelClass}>
            Search services
          </label>

          <div className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 transition focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-50">
            <Search
              size={19}
              aria-hidden="true"
              className="shrink-0 text-slate-400"
            />

            <input
              id={`${id}-search`}
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              maxLength={SKILL_LIMITS.searchMax}
              placeholder="Search services, skills or providers..."
              className="h-full w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* ==================================
            FILTER GRID
        ================================== */}

        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* ================================
              DYNAMIC CATEGORY
          ================================ */}

          <div className="min-w-0">
            <label htmlFor={`${id}-category`} className={labelClass}>
              Category
            </label>

            <select
              id={`${id}-category`}
              value={category}
              onChange={(event) => onCategoryChange(event.target.value)}
              className={controlClass}
              aria-describedby={`${id}-category-status`}
              aria-busy={categoriesLoading}
              disabled={categoriesLoading && !category}
            >
              <option value="">
                {categoriesLoading ? "Loading categories..." : "All categories"}
              </option>

              {/* Preserve previously selected category */}

              {category && !hasSelectedCategory && (
                <option value={category} disabled>
                  {category}
                  {activeLoaded && !activeError && !activeLoading
                    ? " (Unavailable)"
                    : ""}
                </option>
              )}

              {/* Admin-created active categories */}

              {categories.map((item) => (
                <option key={item.id} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>

            {/* CATEGORY LOADING */}

            <div id={`${id}-category-status`}>
              {categoriesLoading && (
                <div
                  role="status"
                  className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"
                >
                  <Loader2
                    size={13}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  Loading categories...
                </div>
              )}

              {/* CATEGORY ERROR */}

              {activeError && (
                <div role="alert" className="mt-2 space-y-1">
                  <p className="text-xs text-red-600">
                    Unable to load categories.
                  </p>

                  <button
                    type="button"
                    onClick={handleRefreshCategories}
                    disabled={activeLoading}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition hover:text-indigo-700 disabled:opacity-50"
                  >
                    <RefreshCw size={12} aria-hidden="true" />
                    Try again
                  </button>
                </div>
              )}

              {/* EMPTY CATEGORY LIST */}

              {activeLoaded &&
                !categoriesLoading &&
                !activeError &&
                categories.length === 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    No active categories available.
                  </p>
                )}
            </div>
          </div>

          {/* ================================
              WORK MODE
          ================================ */}

          {onWorkModeChange && (
            <div className="min-w-0">
              <label htmlFor={`${id}-work-mode`} className={labelClass}>
                Work mode
              </label>

              <select
                id={`${id}-work-mode`}
                value={workMode}
                onChange={(event) =>
                  onWorkModeChange(event.target.value as ServiceWorkMode | "")
                }
                className={controlClass}
              >
                <option value="">All work modes</option>

                {SKILL_WORK_MODES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* ================================
              PRICING TYPE
          ================================ */}

          {onPricingTypeChange && (
            <div className="min-w-0">
              <label htmlFor={`${id}-pricing-type`} className={labelClass}>
                Pricing type
              </label>

              <select
                id={`${id}-pricing-type`}
                value={pricingType}
                onChange={(event) =>
                  onPricingTypeChange(
                    event.target.value as ServicePricingType | "",
                  )
                }
                className={controlClass}
              >
                <option value="">All pricing types</option>

                {SKILL_PRICING_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* ================================
              DISTRICT
          ================================ */}

          {onDistrictChange && (
            <div className="min-w-0">
              <label htmlFor={`${id}-district`} className={labelClass}>
                District
              </label>

              <input
                id={`${id}-district`}
                value={district}
                onChange={(event) => onDistrictChange(event.target.value)}
                maxLength={SKILL_LIMITS.districtMax}
                placeholder="All districts"
                className={controlClass}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
