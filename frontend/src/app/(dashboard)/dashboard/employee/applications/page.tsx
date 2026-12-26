"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";

import {
  ArrowRight,
  AlertCircle,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  FileText,
  Filter,
  RefreshCw,
  Search,
  Star,
  Undo2,
  X,
  XCircle,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";

import { useApplicationStore } from "@/modules/applications/application.store";

import type { ApplicationStatus } from "@/modules/applications/application.types";

import {
  APPLICATION_STATUS_FILTERS,
  DEFAULT_APPLICATION_PAGE,
  DEFAULT_APPLICATION_PAGE_SIZE,
  APPLICATION_PAGE_SIZE_OPTIONS,
} from "@/modules/applications/application.constants";

import ApplicationCard from "@/components/applications/ApplicationCard";

// ==========================================
// TYPES
// ==========================================

type StatusFilter = "ALL" | ApplicationStatus;

type SortOption = "LATEST" | "OLDEST" | "UPDATED";

interface StatCardConfig {
  status: StatusFilter;

  title: string;

  icon: LucideIcon;

  iconStyle: string;
}

// ==========================================
// STAT CARD CONFIGURATION
// ==========================================

const STAT_CARDS: StatCardConfig[] = [
  {
    status: "ALL",

    title: "Total Applications",

    icon: FileText,

    iconStyle: "bg-blue-50 text-blue-600",
  },

  {
    status: "PENDING",

    title: "Pending",

    icon: Clock3,

    iconStyle: "bg-amber-50 text-amber-600",
  },

  {
    status: "REVIEWING",

    title: "Under Review",

    icon: Eye,

    iconStyle: "bg-blue-50 text-blue-600",
  },

  {
    status: "SHORTLISTED",

    title: "Shortlisted",

    icon: Star,

    iconStyle: "bg-violet-50 text-violet-600",
  },

  {
    status: "INTERVIEW",

    title: "Interview",

    icon: CalendarDays,

    iconStyle: "bg-indigo-50 text-indigo-600",
  },

  {
    status: "ACCEPTED",

    title: "Accepted",

    icon: CheckCircle2,

    iconStyle: "bg-emerald-50 text-emerald-600",
  },

  {
    status: "REJECTED",

    title: "Rejected",

    icon: XCircle,

    iconStyle: "bg-red-50 text-red-600",
  },

  {
    status: "WITHDRAWN",

    title: "Withdrawn",

    icon: Undo2,

    iconStyle: "bg-slate-100 text-slate-600",
  },
];

// ==========================================
// SORT OPTIONS
// ==========================================

const SORT_OPTIONS: {
  value: SortOption;
  label: string;
}[] = [
  {
    value: "LATEST",
    label: "Latest Applied",
  },

  {
    value: "OLDEST",
    label: "Oldest Applied",
  },

  {
    value: "UPDATED",
    label: "Recently Updated",
  },
];

// ==========================================
// DATE SORTING HELPER
// ==========================================

function getDateTimestamp(value: string) {
  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
}

// ==========================================
// STATISTICS CARD
// ==========================================

interface StatisticsCardProps {
  title: string;

  value: number;

  icon: LucideIcon;

  iconStyle: string;

  selected: boolean;

  onClick: () => void;
}

function StatisticsCard({
  title,

  value,

  icon: Icon,

  iconStyle,

  selected,

  onClick,
}: StatisticsCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={[
        "group w-full rounded-2xl border p-4",
        "bg-white text-left shadow-sm",
        "transition-all duration-200",
        "hover:border-blue-300 hover:shadow-md",
        "focus-visible:outline-none",
        "focus-visible:ring-2",
        "focus-visible:ring-blue-500",
        selected ? "border-blue-500 ring-2 ring-blue-50" : "border-slate-200",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        {/* STAT ICON */}

        <div
          className={[
            "flex size-10 shrink-0",
            "items-center justify-center",
            "rounded-xl",
            iconStyle,
          ].join(" ")}
        >
          <Icon size={19} />
        </div>

        {selected && (
          <span
            aria-hidden="true"
            className="mt-1 size-2 rounded-full bg-blue-500"
          />
        )}
      </div>

      {/* STAT VALUE */}

      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        {value.toLocaleString("en-BD")}
      </p>

      {/* STAT LABEL */}

      <p className="mt-1.5 text-xs font-medium leading-5 text-slate-500 sm:text-sm">
        {title}
      </p>
    </button>
  );
}

// ==========================================
// STATISTICS SKELETON
// ==========================================

function StatisticsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="size-10 rounded-xl bg-slate-100" />

          <div className="mt-4 h-8 w-12 rounded-md bg-slate-100" />

          <div className="mt-3 h-4 w-24 max-w-full rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

// ==========================================
// APPLICATION CARD SKELETON
// ==========================================

function ApplicationCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="size-14 shrink-0 rounded-xl bg-slate-100" />

          <div className="space-y-3">
            <div className="h-5 w-32 rounded bg-slate-100 sm:w-48" />

            <div className="h-3 w-24 rounded bg-slate-100" />
          </div>
        </div>

        <div className="h-7 w-20 rounded-full bg-slate-100" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-16 rounded-xl bg-slate-50" />
        ))}
      </div>

      <div className="mt-5 h-12 rounded-xl bg-slate-50" />

      <div className="mt-5 flex justify-between border-t border-slate-100 pt-4">
        <div className="h-9 w-28 rounded-lg bg-slate-100" />

        <div className="h-9 w-32 rounded-lg bg-slate-100" />
      </div>
    </div>
  );
}

// ==========================================
// MY APPLICATIONS PAGE
// ==========================================

export default function MyApplicationsPage() {
  // ========================================
  // AUTH STATE
  // ========================================

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  const employeeId =
    isInitialized && isAuthenticated && user?.role === "EMPLOYEE"
      ? user.id
      : null;

  // ========================================
  // APPLICATION STORE
  // ========================================

  const applications = useApplicationStore((state) => state.applications);

  const loading = useApplicationStore((state) => state.loading);

  const error = useApplicationStore((state) => state.error);

  const fetchMyApplications = useApplicationStore(
    (state) => state.fetchMyApplications,
  );

  const clearError = useApplicationStore((state) => state.clearError);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [sortBy, setSortBy] = useState<SortOption>("LATEST");

  const [page, setPage] = useState(DEFAULT_APPLICATION_PAGE);

  const [pageSize, setPageSize] = useState(DEFAULT_APPLICATION_PAGE_SIZE);

  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);

  // ========================================
  // FETCH EMPLOYEE APPLICATIONS
  // ========================================

  useEffect(() => {
    if (!employeeId) return;

    let active = true;

    void fetchMyApplications()
      .catch(() => {
        // Error is available in the store.
      })
      .finally(() => {
        if (active) {
          setLoadedUserId(employeeId);
        }
      });

    return () => {
      active = false;
    };
  }, [employeeId, fetchMyApplications]);

  // ========================================
  // EMPLOYEE OWN APPLICATIONS
  // ========================================

  const myApplications = useMemo(() => {
    if (!employeeId) {
      return [];
    }

    return applications.filter(
      (application) => application.employeeId === employeeId,
    );
  }, [applications, employeeId]);

  // ========================================
  // APPLICATION STATISTICS
  // ========================================

  const statistics = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: myApplications.length,

      PENDING: 0,

      REVIEWING: 0,

      SHORTLISTED: 0,

      INTERVIEW: 0,

      ACCEPTED: 0,

      REJECTED: 0,

      WITHDRAWN: 0,
    };

    for (const application of myApplications) {
      counts[application.status] += 1;
    }

    return counts;
  }, [myApplications]);

  // ========================================
  // SEARCH, FILTER AND SORT
  // ========================================

  const filteredApplications = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    const result = myApplications.filter((application) => {
      const matchesStatus =
        statusFilter === "ALL" || application.status === statusFilter;

      if (!matchesStatus) {
        return false;
      }

      if (!searchTerm) {
        return true;
      }

      const searchableText = [
        application.job?.title,

        application.job?.client?.name,

        application.job?.district,

        application.job?.employmentType?.replace(/_/g, " "),
      ]
        .filter((value): value is string => typeof value === "string")
        .join(" ")
        .toLowerCase();

      return searchableText.includes(searchTerm);
    });

    return result.sort((a, b) => {
      if (sortBy === "OLDEST") {
        return getDateTimestamp(a.appliedAt) - getDateTimestamp(b.appliedAt);
      }

      if (sortBy === "UPDATED") {
        return getDateTimestamp(b.updatedAt) - getDateTimestamp(a.updatedAt);
      }

      return getDateTimestamp(b.appliedAt) - getDateTimestamp(a.appliedAt);
    });
  }, [myApplications, search, statusFilter, sortBy]);

  // ========================================
  // PAGINATION
  // ========================================

  const totalResults = filteredApplications.length;

  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));

  const currentPage = Math.min(Math.max(page, 1), totalPages);

  const startIndex = (currentPage - 1) * pageSize;

  const endIndex = Math.min(startIndex + pageSize, totalResults);

  const visibleApplications = filteredApplications.slice(startIndex, endIndex);

  // ========================================
  // PAGINATION BUTTONS
  // ========================================

  const pageNumbers = useMemo(() => {
    const visiblePageCount = 5;

    const firstPage = Math.max(
      1,

      Math.min(currentPage - 2, totalPages - visiblePageCount + 1),
    );

    const lastPage = Math.min(totalPages, firstPage + visiblePageCount - 1);

    return Array.from(
      {
        length: lastPage - firstPage + 1,
      },
      (_, index) => firstPage + index,
    );
  }, [currentPage, totalPages]);

  // ========================================
  // LOADING INFORMATION
  // ========================================

  const isInitialLoading = Boolean(employeeId) && loadedUserId !== employeeId;

  const hasFilters =
    search.trim().length > 0 || statusFilter !== "ALL" || sortBy !== "LATEST";

  // ========================================
  // SEARCH HANDLER
  // ========================================

  function handleSearch(value: string) {
    setSearch(value);

    setPage(DEFAULT_APPLICATION_PAGE);
  }

  // ========================================
  // STATUS FILTER HANDLER
  // ========================================

  function handleStatusChange(status: StatusFilter) {
    setStatusFilter(status);

    setPage(DEFAULT_APPLICATION_PAGE);
  }

  // ========================================
  // SORT HANDLER
  // ========================================

  function handleSortChange(value: string) {
    const option = SORT_OPTIONS.find((item) => item.value === value);

    if (!option) return;

    setSortBy(option.value);

    setPage(DEFAULT_APPLICATION_PAGE);
  }

  // ========================================
  // PAGE SIZE HANDLER
  // ========================================

  function handlePageSizeChange(value: string) {
    const size = Number(value);

    if (!APPLICATION_PAGE_SIZE_OPTIONS.includes(size)) {
      return;
    }

    setPageSize(size);

    setPage(DEFAULT_APPLICATION_PAGE);
  }

  // ========================================
  // RESET FILTERS
  // ========================================

  function resetFilters() {
    setSearch("");

    setStatusFilter("ALL");

    setSortBy("LATEST");

    setPage(DEFAULT_APPLICATION_PAGE);
  }

  // ========================================
  // REFRESH APPLICATIONS
  // ========================================

  async function handleRefresh() {
    if (loading || !employeeId) {
      return;
    }

    try {
      await fetchMyApplications();
    } catch {
      // Store handles the error.
    }
  }

  // ========================================
  // AUTH LOADING
  // ========================================

  if (!isInitialized) {
    return (
      <section className="mx-auto w-full max-w-7xl space-y-6">
        <StatisticsSkeleton />

        <ApplicationCardSkeleton />

        <ApplicationCardSkeleton />
      </section>
    );
  }

  // ========================================
  // ROLE PROTECTION
  // ========================================

  if (!employeeId) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-500">
          <AlertCircle size={27} />
        </div>

        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Access Restricted
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Only employee accounts can access job applications.
        </p>

        <Link
          href={isAuthenticated ? "/dashboard" : "/login"}
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          {isAuthenticated ? "Back to Dashboard" : "Sign In"}
        </Link>
      </section>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 pb-10">
      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        {/* HEADER INFORMATION */}

        <div className="flex items-start gap-4">
          <div className="hidden size-14 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 sm:flex">
            <FileText size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Applications
            </h1>

            <p className="mt-1.5 text-sm leading-6 text-slate-500">
              Track and manage your submitted job applications.
            </p>
          </div>
        </div>

        {/* HEADER ACTIONS */}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void handleRefresh();
            }}
            disabled={loading || isInitialLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <Link
            href="/jobs"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <BriefcaseBusiness size={17} />
            Browse Jobs
          </Link>
        </div>
      </header>

      {/* ======================================
          ERROR MESSAGE
      ====================================== */}

      {error && !isInitialLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />

            <div>
              <p className="text-sm font-semibold text-red-800">
                Something went wrong
              </p>

              <p className="mt-1 text-xs leading-5 text-red-700">{error}</p>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  void handleRefresh();
                }}
                className="mt-2 text-xs font-semibold text-red-700 underline underline-offset-2 disabled:opacity-50"
              >
                Try Again
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss error"
            className="rounded-lg p-1 text-red-500 hover:bg-red-100"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* ======================================
          APPLICATION STATISTICS
      ====================================== */}

      {isInitialLoading ? (
        <StatisticsSkeleton />
      ) : !error || myApplications.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {STAT_CARDS.map((item) => (
            <StatisticsCard
              key={item.status}
              title={item.title}
              value={statistics[item.status]}
              icon={item.icon}
              iconStyle={item.iconStyle}
              selected={statusFilter === item.status}
              onClick={() => handleStatusChange(item.status)}
            />
          ))}
        </div>
      ) : null}

      {/* ======================================
          SEARCH & FILTER SECTION
      ====================================== */}

      {!isInitialLoading && myApplications.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          {/* FILTER HEADER */}

          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter size={17} className="text-blue-600" />

              <h2 className="text-sm font-bold text-slate-900">
                Filter Applications
              </h2>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition hover:text-blue-700"
              >
                <X size={14} />
                Reset Filters
              </button>
            )}
          </div>

          {/* FILTER CONTROLS */}

          <div className="grid gap-3 lg:grid-cols-[1fr_210px_190px]">
            {/* SEARCH */}

            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                aria-label="Search applications"
                placeholder="Search job, employer or location..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            {/* STATUS FILTER */}

            <select
              value={statusFilter}
              aria-label="Filter by application status"
              onChange={(event) => {
                const filter = APPLICATION_STATUS_FILTERS.find(
                  (item) => item.value === event.target.value,
                );

                if (filter) {
                  handleStatusChange(filter.value);
                }
              }}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            >
              {APPLICATION_STATUS_FILTERS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            {/* SORT */}

            <select
              value={sortBy}
              aria-label="Sort applications"
              onChange={(event) => handleSortChange(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            >
              {SORT_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      {/* ======================================
          APPLICATION LIST
      ====================================== */}

      <section
        aria-label="My job applications"
        aria-busy={loading || isInitialLoading}
        className="space-y-4"
      >
        {/* INITIAL LOADING */}

        {isInitialLoading || (loading && myApplications.length === 0) ? (
          <>
            <ApplicationCardSkeleton />

            <ApplicationCardSkeleton />

            <ApplicationCardSkeleton />
          </>
        ) : error && myApplications.length === 0 ? (
          /* FAILED TO LOAD */

          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <AlertCircle size={36} className="mx-auto text-red-400" />

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Applications unavailable
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              We could not load your job applications. Please try again.
            </p>

            <button
              type="button"
              onClick={() => {
                void handleRefresh();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        ) : myApplications.length === 0 ? (
          /* NO APPLICATIONS */

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex size-20 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
              <FileText size={36} />
            </div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">
              No applications yet
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Start exploring job opportunities and submit your first
              application.
            </p>

            <Link
              href="/jobs"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              Explore Jobs
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : filteredApplications.length === 0 ? (
          /* NO FILTERED RESULTS */

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Search size={28} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              No matching applications
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Try changing your search or application status filter.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            {/* LIST HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                Submitted Applications
              </h2>

              <span aria-live="polite" className="text-sm text-slate-500">
                Showing {startIndex + 1}–{endIndex} of {totalResults}
              </span>
            </div>

            {/* APPLICATION CARDS */}

            <div className="grid grid-cols-1 gap-4">
              {visibleApplications.map((application) => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                />
              ))}
            </div>

            {/* ================================
                PAGINATION
            ================================ */}

            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
              {/* PAGE SIZE */}

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Show</span>

                <select
                  value={pageSize}
                  aria-label="Applications per page"
                  onChange={(event) => handlePageSizeChange(event.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
                >
                  {APPLICATION_PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>

                <span className="text-xs text-slate-500">per page</span>
              </div>

              {/* PAGE NAVIGATION */}

              {totalPages > 1 && (
                <nav
                  aria-label="Application pagination"
                  className="flex flex-wrap items-center justify-center gap-1.5"
                >
                  {/* PREVIOUS */}

                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    aria-label="Previous page"
                    onClick={() => setPage(currentPage - 1)}
                    className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={17} />
                  </button>

                  {/* PAGE NUMBERS */}

                  {pageNumbers.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      aria-label={`Page ${pageNumber}`}
                      aria-current={
                        currentPage === pageNumber ? "page" : undefined
                      }
                      onClick={() => setPage(pageNumber)}
                      className={[
                        "flex size-9 items-center justify-center",
                        "rounded-lg border text-xs font-semibold",
                        "transition-colors",
                        currentPage === pageNumber
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-blue-50",
                      ].join(" ")}
                    >
                      {pageNumber}
                    </button>
                  ))}

                  {/* NEXT */}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    aria-label="Next page"
                    onClick={() => setPage(currentPage + 1)}
                    className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={17} />
                  </button>
                </nav>
              )}

              {/* PAGE INFORMATION */}

              <p className="text-xs font-medium text-slate-500">
                Page {currentPage} of {totalPages}
              </p>
            </div>
          </>
        )}
      </section>
    </section>
  );
}
