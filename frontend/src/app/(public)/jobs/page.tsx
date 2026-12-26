"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  BriefcaseBusiness,
  Loader2,
  AlertCircle,
  RefreshCw,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { useJobStore } from "@/modules/jobs/job.store";

import type { JobSearchParams, EmploymentType } from "@/modules/jobs/job.types";

import {
  JOB_PAGE_SIZE,
  EMPLOYMENT_TYPES,
  formatEmploymentType,
} from "@/modules/jobs/job.constants";

import JobCard from "@/components/jobs/JobCard";
import JobSearch from "@/components/jobs/JobSearch";
import JobFilters from "@/components/jobs/JobFilters";
import JobPagination from "@/components/jobs/JobPagination";

// ==========================================
// CONSTANTS
// ==========================================

const DEFAULT_FILTERS: JobSearchParams = {
  page: 1,
  limit: JOB_PAGE_SIZE,
};

const VALID_EMPLOYMENT_TYPES = new Set<string>(
  EMPLOYMENT_TYPES.map((item) => item.value),
);

// ==========================================
// PARSE PAGE NUMBER
// ==========================================

function parsePage(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) {
    return 1;
  }

  const page = Number(value);

  if (!Number.isSafeInteger(page) || page < 1) {
    return 1;
  }

  return Math.min(page, 10000);
}

// ==========================================
// PARSE OPTIONAL STRING
// ==========================================

function parseString(value: string | null): string | undefined {
  const normalized = value?.trim();

  return normalized || undefined;
}

// ==========================================
// PARSE EMPLOYMENT TYPE
// ==========================================

function parseEmploymentType(value: string | null): EmploymentType | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toUpperCase();

  if (!VALID_EMPLOYMENT_TYPES.has(normalized)) {
    return undefined;
  }

  return normalized as EmploymentType;
}

// ==========================================
// GET FILTERS FROM URL
// ==========================================

function getFiltersFromUrl(queryString: string): JobSearchParams {
  const params = new URLSearchParams(queryString);

  return {
    q: parseString(params.get("q")),

    category: parseString(params.get("category")),

    district: parseString(params.get("district")),

    // Supports both type and employmentType
    employmentType:
      parseEmploymentType(params.get("type")) ??
      parseEmploymentType(params.get("employmentType")),

    page: parsePage(params.get("page")),

    limit: JOB_PAGE_SIZE,
  };
}

// ==========================================
// BUILD QUERY STRING
// ==========================================

function buildQueryString(filters: JobSearchParams): string {
  const params = new URLSearchParams();

  if (filters.q?.trim()) {
    params.set("q", filters.q.trim());
  }

  if (filters.category) {
    params.set("category", filters.category);
  }

  if (filters.district) {
    params.set("district", filters.district);
  }

  if (filters.employmentType) {
    params.set("type", filters.employmentType);
  }

  if (filters.page && filters.page > 1) {
    params.set("page", String(filters.page));
  }

  return params.toString();
}

// ==========================================
// PAGE LOADING FALLBACK
// ==========================================

function JobsPageFallback() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center bg-slate-50 px-4">
      <Loader2 size={36} className="animate-spin text-blue-600" />

      <h2 className="mt-4 font-semibold text-slate-900">Loading Jobs</h2>

      <p className="mt-2 text-sm text-slate-500">
        Please wait while we prepare available jobs.
      </p>
    </div>
  );
}

// ==========================================
// JOBS PAGE
// ==========================================

export default function JobsPage() {
  return (
    <Suspense fallback={<JobsPageFallback />}>
      <JobsPageContent />
    </Suspense>
  );
}

// ==========================================
// JOBS PAGE CONTENT
// ==========================================

function JobsPageContent() {
  // ========================================
  // NEXT.JS ROUTER
  // ========================================

  const router = useRouter();

  const pathname = usePathname();

  const searchParams = useSearchParams();

  const queryString = searchParams.toString();

  // ========================================
  // JOB STORE
  // ========================================

  const jobs = useJobStore((state) => state.jobs);

  const pagination = useJobStore((state) => state.pagination);

  const loading = useJobStore((state) => state.loading);

  const error = useJobStore((state) => state.error);

  const fetchJobs = useJobStore((state) => state.fetchJobs);

  // ========================================
  // URL-BASED FILTERS
  // ========================================

  const filters = useMemo(() => getFiltersFromUrl(queryString), [queryString]);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [search, setSearch] = useState(filters.q ?? "");

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [refreshVersion, setRefreshVersion] = useState(0);

  const [loadedRequest, setLoadedRequest] = useState<string | null>(null);

  // ========================================
  // REQUEST CONTROL
  // ========================================

  const requestSequence = useRef(0);

  const requestQueue = useRef<Promise<void>>(Promise.resolve());

  const requestKey = `${queryString}:${refreshVersion}`;

  // ========================================
  // SYNC SEARCH INPUT WITH URL
  // ========================================

  useEffect(() => {
    setSearch(filters.q ?? "");
  }, [filters.q]);

  // ========================================
  // FETCH JOBS
  // ========================================

  useEffect(() => {
    const requestId = ++requestSequence.current;

    let cancelled = false;

    async function loadJobs() {
      // Ignore requests that are no longer needed.

      if (cancelled || requestId !== requestSequence.current) {
        return;
      }

      try {
        await fetchJobs(filters);
      } catch {
        // API errors are handled by the Job Store.
      } finally {
        if (!cancelled && requestId === requestSequence.current) {
          setLoadedRequest(requestKey);
        }
      }
    }

    // Serialize this page's requests to avoid older
    // responses overwriting newer search results.

    requestQueue.current = requestQueue.current
      .catch(() => undefined)
      .then(loadJobs);

    return () => {
      cancelled = true;
    };
  }, [fetchJobs, filters, requestKey]);

  // ========================================
  // LOADING STATE
  // ========================================

  const isLoading = loading || loadedRequest !== requestKey;

  // ========================================
  // UPDATE URL FILTERS
  // ========================================

  const updateFilters = useCallback(
    (nextFilters: JobSearchParams, replace = false) => {
      const nextQuery = buildQueryString(nextFilters);

      const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;

      const currentUrl = queryString ? `${pathname}?${queryString}` : pathname;

      if (nextUrl === currentUrl) {
        return;
      }

      if (replace) {
        router.replace(nextUrl, {
          scroll: false,
        });
      } else {
        router.push(nextUrl, {
          scroll: false,
        });
      }
    },
    [pathname, queryString, router],
  );

  // ========================================
  // REFRESH JOBS
  // ========================================

  function refreshJobs() {
    if (isLoading) return;

    setRefreshVersion((previous) => previous + 1);
  }

  // ========================================
  // SEARCH JOBS
  // ========================================

  function handleSearch() {
    updateFilters({
      ...filters,

      q: search.trim() || undefined,

      page: 1,

      limit: JOB_PAGE_SIZE,
    });
  }

  // ========================================
  // CHANGE FILTERS
  // ========================================

  function handleFilterChange(nextFilters: JobSearchParams) {
    updateFilters({
      ...filters,
      ...nextFilters,

      q: filters.q,

      page: 1,

      limit: JOB_PAGE_SIZE,
    });
  }

  // ========================================
  // CLEAR SEARCH
  // ========================================

  function handleClearSearch() {
    setSearch("");

    updateFilters({
      ...filters,

      q: undefined,

      page: 1,
    });
  }

  // ========================================
  // RESET ALL FILTERS
  // ========================================

  function handleReset() {
    setSearch("");

    updateFilters({
      ...DEFAULT_FILTERS,
    });
  }

  // ========================================
  // SCROLL TO JOB RESULTS
  // ========================================

  function scrollToResults() {
    document.getElementById("available-jobs")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  // ========================================
  // PAGE CHANGE
  // ========================================

  function handlePageChange(page: number) {
    if (
      isLoading ||
      !pagination ||
      !Number.isInteger(page) ||
      page < 1 ||
      page > pagination.totalPages ||
      page === pagination.page
    ) {
      return;
    }

    updateFilters({
      ...filters,

      page,
    });

    scrollToResults();
  }

  // ========================================
  // GO TO FIRST PAGE
  // ========================================

  function handleFirstPage() {
    updateFilters(
      {
        ...filters,

        page: 1,
      },
      true,
    );

    scrollToResults();
  }

  // ========================================
  // REMOVE INDIVIDUAL FILTER
  // ========================================

  function removeFilter(key: "category" | "district" | "employmentType") {
    updateFilters({
      ...filters,

      [key]: undefined,

      page: 1,
    });
  }

  // ========================================
  // FILTER INFORMATION
  // ========================================

  const activeFilterCount = [
    filters.category,
    filters.district,
    filters.employmentType,
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(filters.q) || activeFilterCount > 0;

  // ========================================
  // PAGINATION INFORMATION
  // ========================================

  const totalJobs = pagination?.total ?? 0;

  const currentPage = pagination?.page ?? filters.page ?? 1;

  const pageSize = pagination?.limit ?? JOB_PAGE_SIZE;

  const startResult = jobs.length > 0 ? (currentPage - 1) * pageSize + 1 : 0;

  const endResult = Math.min(
    startResult + Math.max(0, jobs.length - 1),
    totalJobs,
  );

  const isPageOutOfRange =
    Boolean(pagination) &&
    totalJobs > 0 &&
    (filters.page ?? 1) > (pagination?.totalPages ?? 0);

  // ========================================
  // PAGE TITLE
  // ========================================

  const heroTitle = filters.employmentType
    ? `Find ${formatEmploymentType(filters.employmentType)} Jobs`
    : "Find Your Next Job";

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ======================================
          HERO SECTION
      ====================================== */}

      <section className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-800 to-indigo-700 px-4 py-16 text-white sm:py-20">
        {/* BACKGROUND DECORATION */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-white/10 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 left-0 size-96 rounded-full bg-indigo-400/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-[1280px]">
          {/* HERO BADGE */}

          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium">
            <BriefcaseBusiness size={18} />
            KajPabo AI Careers
          </div>

          {/* HERO TITLE */}

          <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {heroTitle}
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-lg">
            Explore job opportunities, connect with employers, and take the next
            step in your professional career.
          </p>

          {/* JOB SEARCH */}

          <div className="mt-8 max-w-3xl">
            <JobSearch
              value={search}
              onChange={setSearch}
              onSearch={handleSearch}
            />
          </div>

          {/* AVAILABLE JOB COUNT */}

          {!isLoading && !error && (
            <div className="mt-5 flex items-center gap-2 text-sm text-blue-100">
              <span className="size-2 rounded-full bg-emerald-400" />
              {totalJobs.toLocaleString("en-BD")}{" "}
              {hasActiveFilters
                ? "matching job opportunities"
                : "job opportunities available"}
            </div>
          )}
        </div>
      </section>

      {/* ======================================
          MAIN CONTENT
      ====================================== */}

      <section className="mx-auto grid max-w-[1280px] items-start gap-6 px-4 py-8 sm:py-10 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* ====================================
            MOBILE FILTER BUTTON
        ==================================== */}

        <div className="lg:hidden">
          <button
            type="button"
            aria-expanded={showMobileFilters}
            aria-controls="job-filter-panel"
            onClick={() => setShowMobileFilters((previous) => !previous)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal size={18} />

              {showMobileFilters ? "Hide Filters" : "Filter Jobs"}
            </span>

            {activeFilterCount > 0 && (
              <span className="rounded-full bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* ====================================
            JOB FILTER SIDEBAR
        ==================================== */}

        <aside
          id="job-filter-panel"
          className={`${
            showMobileFilters ? "block" : "hidden"
          } min-w-0 lg:sticky lg:top-24 lg:block`}
        >
          <JobFilters
            filters={filters}
            onChange={handleFilterChange}
            onReset={handleReset}
          />
        </aside>

        {/* ====================================
            JOB LIST
        ==================================== */}

        <div
          id="available-jobs"
          aria-busy={isLoading}
          className="min-w-0 scroll-mt-24 space-y-5"
        >
          {/* ==================================
              RESULTS HEADER
          ================================== */}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Available Jobs
              </h2>

              <p aria-live="polite" className="mt-1 text-sm text-slate-500">
                {isLoading
                  ? "Searching for jobs..."
                  : error
                    ? "Unable to load jobs"
                    : `${totalJobs.toLocaleString("en-BD")} jobs found`}
              </p>
            </div>

            {/* HEADER ACTIONS */}

            <div className="flex flex-wrap items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}

              <button
                type="button"
                onClick={refreshJobs}
                disabled={isLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={isLoading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* ==================================
              ACTIVE SEARCH AND FILTERS
          ================================== */}

          {hasActiveFilters && (
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-blue-800">
                  Active filters
                </span>

                {/* SEARCH FILTER */}

                {filters.q && (
                  <FilterChip
                    label={`Search: ${filters.q}`}
                    onRemove={handleClearSearch}
                  />
                )}

                {/* CATEGORY FILTER */}

                {filters.category && (
                  <FilterChip
                    label={`Category: ${filters.category}`}
                    onRemove={() => removeFilter("category")}
                  />
                )}

                {/* DISTRICT FILTER */}

                {filters.district && (
                  <FilterChip
                    label={filters.district}
                    onRemove={() => removeFilter("district")}
                  />
                )}

                {/* EMPLOYMENT TYPE FILTER */}

                {filters.employmentType && (
                  <FilterChip
                    label={formatEmploymentType(filters.employmentType)}
                    onRemove={() => removeFilter("employmentType")}
                  />
                )}
              </div>
            </div>
          )}

          {/* ==================================
              LOADING STATE
          ================================== */}

          {isLoading ? (
            <div
              role="status"
              className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10"
            >
              <Loader2 size={36} className="animate-spin text-blue-600" />

              <h3 className="mt-4 font-semibold text-slate-900">
                Finding Jobs
              </h3>

              <p className="mt-2 text-center text-sm text-slate-500">
                Please wait while we load available jobs.
              </p>
            </div>
          ) : error ? (
            /* ==================================
                ERROR STATE
            ================================== */

            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-white p-10 text-center"
            >
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                <AlertCircle size={30} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">
                Unable to Load Jobs
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {error}
              </p>

              <button
                type="button"
                onClick={refreshJobs}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : isPageOutOfRange ? (
            /* ==================================
                INVALID PAGINATION STATE
            ================================== */

            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
              <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
                <AlertCircle size={30} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">
                Page Not Available
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                This page is no longer available. Return to the first page to
                continue browsing jobs.
              </p>

              <button
                type="button"
                onClick={handleFirstPage}
                className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Go to First Page
              </button>
            </div>
          ) : jobs.length === 0 ? (
            /* ==================================
                EMPTY STATE
            ================================== */

            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
              <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <SearchX size={36} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">
                No Jobs Found
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                {hasActiveFilters
                  ? "No jobs match your current search or filters. Try changing your preferences."
                  : "There are no job opportunities available at the moment. Please check back later."}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Reset All Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={refreshJobs}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <RefreshCw size={16} />
                  Refresh Jobs
                </button>
              )}
            </div>
          ) : (
            /* ==================================
                JOB CARDS
            ================================== */

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}

          {/* ==================================
              PAGINATION
          ================================== */}

          {!isLoading &&
            !error &&
            !isPageOutOfRange &&
            pagination &&
            jobs.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                  {/* RESULTS INFORMATION */}

                  <p className="text-sm text-slate-500">
                    Showing{" "}
                    <span className="font-semibold text-slate-800">
                      {startResult}
                    </span>{" "}
                    to{" "}
                    <span className="font-semibold text-slate-800">
                      {endResult}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-slate-800">
                      {totalJobs.toLocaleString("en-BD")}
                    </span>{" "}
                    jobs
                  </p>

                  {/* PAGINATION COMPONENT */}

                  {pagination.totalPages > 1 && (
                    <JobPagination
                      page={pagination.page}
                      totalPages={pagination.totalPages}
                      onPageChange={handlePageChange}
                    />
                  )}
                </div>
              </div>
            )}
        </div>
      </section>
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
    <span className="inline-flex max-w-full items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700">
      <span className="break-all">{label}</span>

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label}`}
        className="shrink-0 rounded p-0.5 text-blue-500 transition hover:bg-blue-100 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <X size={13} />
      </button>
    </span>
  );
}
