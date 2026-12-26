"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";

import axios from "axios";

import {
  FileText,
  RefreshCw,
  Users,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Search,
  Building2,
  MapPin,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  ShieldAlert,
  Plus,
  X,
  FilePenLine,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";

import { jobApi } from "@/modules/jobs/job.api";

import { formatEmploymentType } from "@/modules/jobs/job.constants";

import type { Job, JobStatus } from "@/modules/jobs/job.types";

import JobStatusBadge from "@/components/jobs/JobStatusBadge";

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 8;

const JOBS_URL = "/dashboard/client/jobs";

const CREATE_JOB_URL = "/dashboard/client/jobs/create";

// ==========================================
// TYPES
// ==========================================

type StatusFilter = "ALL" | Exclude<JobStatus, "DRAFT">;

type SortOption = "LATEST" | "OLDEST" | "TITLE";

interface StatItem {
  label: string;

  value: number | null;

  icon: LucideIcon;

  color: string;
}

type JobWithApplicationCount = Job & {
  _count?: {
    applications?: number;
  };
};

// ==========================================
// STATUS FILTER OPTIONS
// ==========================================

const STATUS_OPTIONS: {
  value: StatusFilter;
  label: string;
}[] = [
  {
    value: "ALL",
    label: "All Jobs",
  },
  {
    value: "PUBLISHED",
    label: "Published",
  },
  {
    value: "PENDING",
    label: "Pending Review",
  },
  {
    value: "REJECTED",
    label: "Rejected",
  },
  {
    value: "CLOSED",
    label: "Closed",
  },
  {
    value: "EXPIRED",
    label: "Expired",
  },
];

// ==========================================
// CURRENT CLIENT VALIDATION
// ==========================================

function isCurrentClient(clientId: string): boolean {
  const { user, isAuthenticated, isInitialized } = useAuthStore.getState();

  return (
    isInitialized &&
    isAuthenticated &&
    user?.role === "CLIENT" &&
    user.id === clientId
  );
}

// ==========================================
// ERROR MESSAGE HELPER
// ==========================================

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (!error.response) {
      return (
        "Unable to connect to the server. " + "Please check your connection."
      );
    }

    if (error.response.status === 403) {
      return "You do not have permission to access these jobs.";
    }

    if (error.response.status === 401) {
      return "Your session has expired. Please sign in again.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to load your recruitment jobs.";
}

// ==========================================
// APPLICATION COUNT HELPER
// ==========================================

function getApplicationCount(job: Job): number | null {
  const count = (job as JobWithApplicationCount)._count?.applications;

  if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
    return null;
  }

  return count;
}

// ==========================================
// DATE HELPERS
// ==========================================

function getTimestamp(value: string): number {
  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatDate(value?: string | null): string {
  if (!value) {
    return "Not specified";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function ClientApplicationsOverviewPage() {
  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  // ========================================
  // AUTH INITIALIZATION
  // ========================================

  if (!isInitialized) {
    return <ApplicationsSkeleton />;
  }

  // ========================================
  // CLIENT AUTHORIZATION
  // ========================================

  if (!isAuthenticated || !user || user.role !== "CLIENT") {
    return (
      <section
        role="alert"
        className="mx-auto max-w-xl rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm"
      >
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert size={32} />
        </div>

        <h1 className="mt-4 text-lg font-bold text-slate-900">Access Denied</h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Only Client accounts can manage job applications.
        </p>

        <Link
          href={isAuthenticated ? "/dashboard" : "/login"}
          className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          {isAuthenticated ? "Back to Dashboard" : "Sign In"}
        </Link>
      </section>
    );
  }

  // Reset local data when account changes.

  return <ApplicationsContent key={user.id} clientId={user.id} />;
}

// ==========================================
// APPLICATIONS PAGE CONTENT
// ==========================================

function ApplicationsContent({ clientId }: { clientId: string }) {
  // ========================================
  // LOCAL JOB DATA
  // ========================================

  const [jobs, setJobs] = useState<Job[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [hasLoaded, setHasLoaded] = useState(false);

  const [refreshAttempt, setRefreshAttempt] = useState(0);

  // ========================================
  // FILTER STATES
  // ========================================

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState<StatusFilter>("ALL");

  const [sort, setSort] = useState<SortOption>("LATEST");

  const [page, setPage] = useState(1);

  // ========================================
  // LOAD CLIENT JOBS
  // ========================================

  useEffect(() => {
    let active = true;

    async function loadJobs() {
      if (!isCurrentClient(clientId)) {
        return;
      }

      setLoading(true);

      setError(null);

      try {
        // Use the authenticated client's
        // own jobs endpoint.

        const result = await jobApi.getMyJobs();

        // Ignore old responses following
        // navigation or account changes.

        if (!active || !isCurrentClient(clientId)) {
          return;
        }

        // Additional frontend ownership
        // validation.

        const ownedJobs = result.filter((job) => job.clientId === clientId);

        setJobs(ownedJobs);

        setHasLoaded(true);
      } catch (error) {
        if (!active || !isCurrentClient(clientId)) {
          return;
        }

        // Remove cached personal information
        // when authorization fails.

        if (
          axios.isAxiosError(error) &&
          (error.response?.status === 401 || error.response?.status === 403)
        ) {
          setJobs([]);

          setHasLoaded(false);
        }

        setError(getErrorMessage(error));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadJobs();

    return () => {
      active = false;
    };
  }, [clientId, refreshAttempt]);

  // ========================================
  // REFRESH
  // ========================================

  function handleRefresh(): void {
    if (loading || !isCurrentClient(clientId)) {
      return;
    }

    setLoading(true);

    setError(null);

    setRefreshAttempt((previous) => previous + 1);
  }

  // ========================================
  // RECRUITMENT JOBS
  // ========================================

  // Draft jobs have not been submitted.
  // Manage them from the My Jobs page.

  const recruitmentJobs = useMemo(
    () => jobs.filter((job) => job.status !== "DRAFT"),
    [jobs],
  );

  const draftCount = useMemo(
    () => jobs.filter((job) => job.status === "DRAFT").length,
    [jobs],
  );

  // ========================================
  // STATISTICS
  // ========================================

  const publishedCount = recruitmentJobs.filter(
    (job) => job.status === "PUBLISHED",
  ).length;

  const pendingCount = recruitmentJobs.filter(
    (job) => job.status === "PENDING",
  ).length;

  // Show a total only when every included
  // job contains an application count.

  const totalApplications = useMemo(() => {
    let total = 0;

    for (const job of recruitmentJobs) {
      const count = getApplicationCount(job);

      if (count === null) {
        return null;
      }

      total += count;
    }

    return total;
  }, [recruitmentJobs]);

  const stats: StatItem[] = [
    {
      label: "Recruitment Jobs",

      value: recruitmentJobs.length,

      icon: BriefcaseBusiness,

      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Published Jobs",

      value: publishedCount,

      icon: CheckCircle2,

      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Pending Review",

      value: pendingCount,

      icon: Clock3,

      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Total Applications",

      value: totalApplications,

      icon: Users,

      color: "bg-violet-50 text-violet-600",
    },
  ];

  // ========================================
  // SEARCH & FILTER
  // ========================================

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = recruitmentJobs.filter((job) => {
      const searchableText = [
        job.title,
        job.company?.name,
        job.category?.name,
        job.district,
        formatEmploymentType(job.employmentType),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);

      const matchesStatus = status === "ALL" || job.status === status;

      return matchesSearch && matchesStatus;
    });

    // ====================================
    // SORT JOBS
    // ====================================

    return result.sort((a, b) => {
      switch (sort) {
        case "OLDEST":
          return getTimestamp(a.createdAt) - getTimestamp(b.createdAt);

        case "TITLE":
          return (a.title || "").localeCompare(b.title || "");

        case "LATEST":
        default:
          return getTimestamp(b.createdAt) - getTimestamp(a.createdAt);
      }
    });
  }, [recruitmentJobs, search, status, sort]);

  // ========================================
  // PAGINATION
  // ========================================

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));

  const currentPage = Math.min(Math.max(page, 1), totalPages);

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const visibleJobs = filteredJobs.slice(startIndex, startIndex + PAGE_SIZE);

  const hasFilters =
    Boolean(search.trim()) || status !== "ALL" || sort !== "LATEST";

  // ========================================
  // CLEAR FILTERS
  // ========================================

  function clearFilters(): void {
    setSearch("");

    setStatus("ALL");

    setSort("LATEST");

    setPage(1);
  }

  // ========================================
  // INITIAL LOADING
  // ========================================

  if (loading && !hasLoaded) {
    return <ApplicationsSkeleton />;
  }

  // ========================================
  // MAIN RENDER
  // ========================================

  return (
    <section className="min-w-0 space-y-6 pb-8">
      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <FileText size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Job Applications
            </h1>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Manage applicants across your job postings.
            </p>
          </div>
        </div>

        {/* REFRESH ACTION */}

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />

          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {/* ======================================
          STATISTICS CARDS
      ====================================== */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((item) => (
          <StatsCard key={item.label} item={item} unavailable={!hasLoaded} />
        ))}
      </div>

      {/* ======================================
          DRAFT JOB NOTICE
      ====================================== */}

      {hasLoaded && draftCount > 0 && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <FilePenLine size={21} />
            </div>

            <div>
              <p className="text-sm font-bold text-blue-900">
                {draftCount} {draftCount === 1 ? "Draft Job" : "Draft Jobs"}
              </p>

              <p className="mt-1 text-xs leading-5 text-blue-700">
                Complete your draft postings from the Manage Jobs page.
              </p>
            </div>
          </div>

          <Link
            href={JOBS_URL}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100"
          >
            Manage Jobs
            <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {/* ======================================
          API ERROR
      ====================================== */}

      {error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 items-start gap-3">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-600" />

            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-red-800">
                {error}
              </p>

              {hasLoaded && (
                <p className="mt-1 text-xs text-red-600">
                  Showing previously loaded information.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="shrink-0 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            Try Again
          </button>
        </div>
      )}

      {/* ======================================
          JOB LIST CONTAINER
      ====================================== */}

      <section
        aria-busy={loading}
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        {/* ====================================
            LIST HEADER
        ==================================== */}

        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Recruitment Jobs
            </h2>

            <p aria-live="polite" className="mt-1 text-sm text-slate-500">
              {hasLoaded
                ? `${filteredJobs.length} ${
                    filteredJobs.length === 1 ? "job" : "jobs"
                  } found`
                : "Job information unavailable"}
            </p>
          </div>

          <Link
            href={CREATE_JOB_URL}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus size={18} />
            Post a Job
          </Link>
        </div>

        {/* ====================================
            SEARCH & FILTERS
        ==================================== */}

        <div className="flex flex-col gap-3 border-y border-slate-100 bg-slate-50/60 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:p-5">
          {/* SEARCH */}

          <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
            <Search size={18} className="shrink-0 text-slate-400" />

            <input
              type="search"
              value={search}
              aria-label="Search recruitment jobs"
              placeholder="Search job, company or location..."
              onChange={(event) => {
                setSearch(event.target.value);

                setPage(1);
              }}
              className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");

                  setPage(1);
                }}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* STATUS FILTER */}

          <select
            aria-label="Filter jobs by status"
            value={status}
            onChange={(event) => {
              const selected = STATUS_OPTIONS.find(
                (option) => option.value === event.target.value,
              );

              if (selected) {
                setStatus(selected.value);

                setPage(1);
              }
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 outline-none focus:border-indigo-500"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {/* SORT */}

          <select
            aria-label="Sort recruitment jobs"
            value={sort}
            onChange={(event) => {
              const selected = event.target.value;

              if (
                selected === "LATEST" ||
                selected === "OLDEST" ||
                selected === "TITLE"
              ) {
                setSort(selected);

                setPage(1);
              }
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-600 outline-none focus:border-indigo-500"
          >
            <option value="LATEST">Latest First</option>

            <option value="OLDEST">Oldest First</option>

            <option value="TITLE">Job Title (A–Z)</option>
          </select>

          {/* CLEAR FILTERS */}

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <X size={15} />
              Clear Filters
            </button>
          )}
        </div>

        {/* ====================================
            INITIAL ERROR
        ==================================== */}

        {!hasLoaded ? (
          <EmptyState
            icon={AlertCircle}
            title="Unable to Load Jobs"
            description="Your recruitment jobs could not be loaded."
          >
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </EmptyState>
        ) : recruitmentJobs.length === 0 ? (
          /* ==================================
             NO RECRUITMENT JOBS
          ================================== */

          <EmptyState
            icon={BriefcaseBusiness}
            title="No Recruitment Jobs Yet"
            description={
              draftCount > 0
                ? "Complete and submit your draft job postings to start recruiting candidates."
                : "Create a job posting to start receiving applications from candidates."
            }
          >
            <Link
              href={draftCount > 0 ? JOBS_URL : CREATE_JOB_URL}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {draftCount > 0 ? <FilePenLine size={17} /> : <Plus size={17} />}

              {draftCount > 0 ? "Manage Drafts" : "Post a Job"}
            </Link>
          </EmptyState>
        ) : filteredJobs.length === 0 ? (
          /* ==================================
             FILTERED EMPTY STATE
          ================================== */

          <EmptyState
            icon={Search}
            title="No Matching Jobs"
            description="Try another search keyword or clear your filters."
          >
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <X size={16} />
              Clear Filters
            </button>
          </EmptyState>
        ) : (
          /* ==================================
             RECRUITMENT JOB LIST
          ================================== */

          <div className="divide-y divide-slate-100">
            {visibleJobs.map((job) => (
              <RecruitmentJobCard key={job.id} job={job} />
            ))}
          </div>
        )}

        {/* ====================================
            PAGINATION
        ==================================== */}

        {hasLoaded && filteredJobs.length > 0 && (
          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs leading-5 text-slate-500">
              Showing <strong>{startIndex + 1}</strong>
              {" – "}
              <strong>
                {Math.min(startIndex + PAGE_SIZE, filteredJobs.length)}
              </strong>{" "}
              of <strong>{filteredJobs.length}</strong> jobs
            </p>

            {totalPages > 1 && (
              <nav
                aria-label="Recruitment job pages"
                className="flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={currentPage <= 1 || loading}
                  onClick={() => setPage(currentPage - 1)}
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="text-xs font-semibold text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  aria-label="Next page"
                  disabled={currentPage >= totalPages || loading}
                  onClick={() => setPage(currentPage + 1)}
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </nav>
            )}
          </div>
        )}
      </section>
    </section>
  );
}

// ==========================================
// STATISTICS CARD
// ==========================================

function StatsCard({
  item,

  unavailable,
}: {
  item: StatItem;

  unavailable: boolean;
}) {
  const Icon = item.icon;

  const value =
    unavailable || item.value === null
      ? "—"
      : item.value.toLocaleString("en-BD");

  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-5 text-slate-500 sm:text-sm">
          {item.label}
        </p>

        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-11 ${item.color}`}
        >
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        {value}
      </p>

      {!unavailable && item.value === null && (
        <p className="mt-1 text-xs text-slate-400">Count not available</p>
      )}
    </article>
  );
}

// ==========================================
// RECRUITMENT JOB CARD
// ==========================================

function RecruitmentJobCard({ job }: { job: Job }) {
  const count = getApplicationCount(job);

  const applicantsHref = `/dashboard/client/jobs/${encodeURIComponent(
    job.id,
  )}/applications`;

  const location =
    job.district ||
    (job.employmentType === "REMOTE" ? "Remote" : "Location not specified");

  return (
    <article className="min-w-0 p-5 transition hover:bg-slate-50/50 sm:p-6">
      {/* ======================================
          JOB HEADER
      ====================================== */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            <BriefcaseBusiness size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <Link
              href={applicantsHref}
              className="break-words text-base font-bold text-slate-900 transition hover:text-indigo-600 sm:text-lg"
            >
              {job.title?.trim() || "Untitled Job"}
            </Link>

            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-500">
              <Building2 size={15} className="mt-0.5 shrink-0" />

              <span className="break-words">
                {job.company?.name || "Company not specified"}
              </span>
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} />

                {location}
              </span>

              <span>{job.category?.name || "Uncategorized"}</span>

              <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
                {formatEmploymentType(job.employmentType)}
              </span>
            </div>
          </div>
        </div>

        {/* STATUS */}

        <JobStatusBadge status={job.status} />
      </div>

      {/* ======================================
          JOB INFORMATION
      ====================================== */}

      <div className="mt-5 grid gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-slate-500">Created Date</p>

          <p className="mt-1.5 text-sm font-semibold text-slate-800">
            {formatDate(job.createdAt)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">
            Application Deadline
          </p>

          <p className="mt-1.5 text-sm font-semibold text-slate-800">
            {formatDate(job.applicationDeadline)}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">Vacancies</p>

          <p className="mt-1.5 text-sm font-semibold text-slate-800">
            {Number.isInteger(job.vacancies) && job.vacancies > 0
              ? job.vacancies
              : "Not specified"}
          </p>
        </div>
      </div>

      {/* ======================================
          CARD FOOTER
      ====================================== */}

      <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Users size={21} />
          </div>

          <div>
            <p className="text-lg font-bold text-slate-900">
              {count === null ? "—" : count.toLocaleString("en-BD")}
            </p>

            <p className="text-xs text-slate-500">
              {count === null
                ? "Application count unavailable"
                : count === 1
                  ? "Application"
                  : "Applications"}
            </p>
          </div>
        </div>

        {/* REVIEW APPLICANTS */}

        <Link
          href={applicantsHref}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-200"
        >
          <Users size={17} />
          Review Applicants
          <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
}

// ==========================================
// REUSABLE EMPTY STATE
// ==========================================

function EmptyState({
  icon: Icon,

  title,

  description,

  children,
}: {
  icon: LucideIcon;

  title: string;

  description: string;

  children: React.ReactNode;
}) {
  return (
    <div className="px-5 py-16 text-center sm:py-20">
      <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
        <Icon size={34} />
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>

      <div className="mt-6 flex justify-center">{children}</div>
    </div>
  );
}

// ==========================================
// PAGE LOADING SKELETON
// ==========================================

function ApplicationsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading job applications"
      className="animate-pulse space-y-6"
    >
      {/* HEADER */}

      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-3">
          <div className="h-7 w-48 max-w-full rounded-lg bg-slate-200" />

          <div className="h-4 w-56 max-w-full rounded bg-slate-100" />
        </div>

        <div className="h-10 w-24 shrink-0 rounded-xl bg-slate-200" />
      </div>

      {/* STATS */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-4 w-20 rounded bg-slate-200" />

              <div className="size-10 rounded-xl bg-slate-100" />
            </div>

            <div className="mt-4 h-8 w-12 rounded bg-slate-200" />
          </div>
        ))}
      </div>

      {/* JOB LIST */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <div className="h-6 w-40 rounded bg-slate-200" />

          <div className="mt-4 h-11 w-full rounded-xl bg-slate-100" />
        </div>

        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="space-y-5 border-b border-slate-100 p-5 last:border-0"
          >
            <div className="flex items-center gap-3">
              <div className="size-12 shrink-0 rounded-xl bg-slate-100" />

              <div className="min-w-0 flex-1 space-y-3">
                <div className="h-5 w-40 max-w-full rounded bg-slate-200" />

                <div className="h-3 w-28 rounded bg-slate-100" />
              </div>

              <div className="h-6 w-16 shrink-0 rounded-full bg-slate-100" />
            </div>

            <div className="h-16 rounded-xl bg-slate-100" />

            <div className="flex justify-end">
              <div className="h-10 w-36 rounded-xl bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
