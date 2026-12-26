"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import type { LucideIcon } from "lucide-react";

import {
  Plus,
  BriefcaseBusiness,
  Clock3,
  CheckCircle2,
  FilePenLine,
  Search,
  ArrowRight,
  Building2,
  MapPin,
  Users,
  Loader2,
  RefreshCw,
  AlertCircle,
  ClipboardCheck,
  X,
  XCircle,
  CalendarDays,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";
import { useJobStore } from "@/modules/jobs/job.store";

import {
  JOB_POSTING_STEPS,
  REQUIRED_JOB_POSTING_STEPS,
  getJobPostingProgress,
  getNextJobPostingStep,
  isJobPostingComplete,
  formatEmploymentType,
  formatJobVacancies,
  formatSalary,
  isApplicationDeadlinePassed,
} from "@/modules/jobs/job.constants";

import JobStatusBadge from "@/components/jobs/JobStatusBadge";
import JobActions from "@/components/jobs/JobActions";

import type { Job, JobStatus } from "@/modules/jobs/job.types";

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 8;

// ==========================================
// TYPES
// ==========================================

type JobStatusFilter = JobStatus | "ALL";

type SortOption = "LATEST" | "OLDEST" | "TITLE";

type DraftFilter = "ALL" | "INCOMPLETE" | "READY";

interface StatusOption {
  value: JobStatusFilter;
  label: string;
}

interface StatItem {
  label: string;
  value: number;
  icon: LucideIcon;
  color: string;
  filter: JobStatusFilter;
}

// Supports optional Prisma relation count.

type JobWithApplicantCount = Job & {
  _count?: {
    applications?: number;
  };
};

// ==========================================
// STATUS OPTIONS
// ==========================================

const STATUS_OPTIONS: StatusOption[] = [
  { value: "ALL", label: "All Jobs" },
  { value: "DRAFT", label: "Drafts" },
  { value: "PENDING", label: "Pending" },
  { value: "PUBLISHED", label: "Published" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CLOSED", label: "Closed" },
  { value: "EXPIRED", label: "Expired" },
];

// ==========================================
// CREATE JOB URL
// ==========================================

const CREATE_JOB_URL = "/dashboard/client/jobs/create";

// ==========================================
// HELPERS
// ==========================================

function getApplicantCount(job: Job): number | null {
  const value = (job as JobWithApplicantCount)._count?.applications;

  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return null;
  }

  return value;
}

function getDateTimestamp(value: string): number {
  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatBangladeshDate(value: string | null): string {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

function getCompletedSteps(job: Job): number {
  const value = job.completedSteps;

  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(REQUIRED_JOB_POSTING_STEPS, Math.max(0, Math.floor(value)));
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function MyJobsPage() {
  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  // Wait for authentication hydration.

  if (!isInitialized) {
    return <JobsPageSkeleton />;
  }

  // Client authorization.

  if (!isAuthenticated || !user || user.role !== "CLIENT") {
    return (
      <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
        <XCircle size={32} className="mx-auto text-red-500" />

        <h2 className="mt-4 text-lg font-bold text-slate-900">Access Denied</h2>

        <p className="mt-2 text-sm text-slate-500">
          Only Client accounts can manage job postings.
        </p>

        <Link
          href="/dashboard"
          className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // Reset local page state when account changes.

  return <MyJobsContent key={user.id} clientId={user.id} />;
}

// ==========================================
// MY JOBS CONTENT
// ==========================================

function MyJobsContent({ clientId }: { clientId: string }) {
  // ========================================
  // ZUSTAND STORE
  // ========================================

  const myJobs = useJobStore((state) => state.myJobs);

  const loading = useJobStore((state) => state.myJobsLoading);

  const error = useJobStore((state) => state.myJobsError);

  const fetchMyJobs = useJobStore((state) => state.fetchMyJobs);

  const cancelFetchMyJobs = useJobStore((state) => state.cancelFetchMyJobs);

  const submitting = useJobStore((state) => state.submitting);

  const savingDraft = useJobStore((state) => state.savingDraft);

  const draftLoading = useJobStore((state) => state.draftLoading);

  const mutationBusy = submitting || savingDraft || draftLoading;

  // ========================================
  // LOCAL STATE
  // ========================================

  const [search, setSearch] = useState("");

  const [status, setStatus] = useState<JobStatusFilter>("ALL");

  const [sort, setSort] = useState<SortOption>("LATEST");

  const [draftFilter, setDraftFilter] = useState<DraftFilter>("ALL");

  const [page, setPage] = useState(1);

  const [initialSettled, setInitialSettled] = useState(false);

  // ========================================
  // LOAD CLIENT JOBS
  // ========================================

  useEffect(() => {
    let active = true;

    void fetchMyJobs()
      .catch(() => {
        // Errors are managed in the Zustand store.
      })
      .finally(() => {
        if (active) {
          setInitialSettled(true);
        }
      });

    return () => {
      active = false;

      cancelFetchMyJobs();
    };
  }, [clientId, fetchMyJobs, cancelFetchMyJobs]);

  // ========================================
  // OWNERSHIP PROTECTION
  // ========================================

  const ownedJobs = useMemo(
    () => myJobs.filter((job) => job.clientId === clientId),
    [myJobs, clientId],
  );

  // Do not present cached jobs as a verified fresh list before
  // the initial request for the current account has settled.
  const initialLoading = !initialSettled || (loading && ownedJobs.length === 0);

  const refreshing = loading && ownedJobs.length > 0;

  // ========================================
  // REFRESH JOBS
  // ========================================

  async function handleRefresh(): Promise<void> {
    const auth = useAuthStore.getState();
    const store = useJobStore.getState();

    if (
      !auth.isAuthenticated ||
      auth.user?.role !== "CLIENT" ||
      auth.user.id !== clientId ||
      store.myJobsLoading ||
      store.submitting ||
      store.savingDraft ||
      store.draftLoading
    ) {
      return;
    }

    try {
      await fetchMyJobs();
    } catch {
      // Error message is displayed below.
    }
  }

  // ========================================
  // SEARCH HANDLER
  // ========================================

  function handleSearch(value: string): void {
    setSearch(value);
    setPage(1);
  }

  // ========================================
  // STATUS FILTER
  // ========================================

  function handleStatusChange(value: JobStatusFilter): void {
    setStatus(value);
    setDraftFilter("ALL");
    setPage(1);
  }

  // ========================================
  // RESET FILTERS
  // ========================================

  function handleResetFilters(): void {
    setSearch("");
    setStatus("ALL");
    setDraftFilter("ALL");
    setSort("LATEST");
    setPage(1);
  }

  // ========================================
  // SHOW DRAFTS
  // ========================================

  function showDrafts(filter: DraftFilter = "ALL"): void {
    setSearch("");
    setStatus("DRAFT");
    setDraftFilter(filter);
    setPage(1);
  }

  // ========================================
  // STATUS COUNTS
  // ========================================

  const counts = useMemo(() => {
    const result: Record<JobStatusFilter, number> = {
      ALL: ownedJobs.length,
      DRAFT: 0,
      PENDING: 0,
      PUBLISHED: 0,
      REJECTED: 0,
      CLOSED: 0,
      EXPIRED: 0,
    };

    for (const job of ownedJobs) {
      if (job.status in result) {
        result[job.status] += 1;
      }
    }

    return result;
  }, [ownedJobs]);

  // ========================================
  // JOB STATISTICS
  // ========================================

  const stats: StatItem[] = [
    {
      label: "Total Jobs",
      value: counts.ALL,
      icon: BriefcaseBusiness,
      color: "bg-indigo-50 text-indigo-600",
      filter: "ALL",
    },
    {
      label: "Drafts",
      value: counts.DRAFT,
      icon: FilePenLine,
      color: "bg-slate-100 text-slate-600",
      filter: "DRAFT",
    },
    {
      label: "Pending Review",
      value: counts.PENDING,
      icon: Clock3,
      color: "bg-amber-50 text-amber-600",
      filter: "PENDING",
    },
    {
      label: "Published Jobs",
      value: counts.PUBLISHED,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
      filter: "PUBLISHED",
    },
  ];

  // ========================================
  // DRAFT STATISTICS
  // ========================================

  const { incompleteDrafts, readyDrafts } = useMemo(() => {
    let incompleteDrafts = 0;
    let readyDrafts = 0;

    for (const job of ownedJobs) {
      if (job.status !== "DRAFT") continue;

      if (isJobPostingComplete(job.completedSteps)) {
        readyDrafts += 1;
      } else {
        incompleteDrafts += 1;
      }
    }

    return {
      incompleteDrafts,
      readyDrafts,
    };
  }, [ownedJobs]);

  // ========================================
  // FILTER & SORT JOBS
  // ========================================

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = ownedJobs.filter((job) => {
      const searchableText = [
        job.title,
        job.description,
        job.company?.name,
        job.category?.name,
        job.district,
        formatEmploymentType(job.employmentType),
        ...(job.skills ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableText.includes(query);

      const matchesStatus = status === "ALL" || job.status === status;

      const matchesDraftProgress =
        status !== "DRAFT" ||
        draftFilter === "ALL" ||
        (draftFilter === "READY"
          ? isJobPostingComplete(job.completedSteps)
          : !isJobPostingComplete(job.completedSteps));

      return matchesSearch && matchesStatus && matchesDraftProgress;
    });

    return filtered.sort((a, b) => {
      switch (sort) {
        case "OLDEST":
          return getDateTimestamp(a.createdAt) - getDateTimestamp(b.createdAt);

        case "TITLE":
          return (a.title || "").localeCompare(b.title || "");

        case "LATEST":
        default:
          return getDateTimestamp(b.createdAt) - getDateTimestamp(a.createdAt);
      }
    });
  }, [ownedJobs, search, status, sort, draftFilter]);

  // ========================================
  // PAGINATION
  // ========================================

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / PAGE_SIZE));

  const currentPage = Math.min(Math.max(1, page), totalPages);

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const visibleJobs = filteredJobs.slice(startIndex, startIndex + PAGE_SIZE);

  const hasFilters =
    Boolean(search.trim()) ||
    status !== "ALL" ||
    sort !== "LATEST" ||
    draftFilter !== "ALL";

  // ========================================
  // INITIAL LOADING
  // ========================================

  if (initialLoading) {
    return <JobsPageSkeleton />;
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section className="min-w-0 space-y-6 pb-8">
      {/* ======================================
          PAGE HEADER
      ====================================== */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Manage Jobs
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage and track all your job postings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading || mutationBusy}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />

            {loading ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            href={CREATE_JOB_URL}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus size={19} />
            Post a Job
          </Link>
        </div>
      </div>

      {/* ======================================
          JOB STATISTICS
      ====================================== */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {stats.map((item) => (
          <StatsCard
            key={item.filter}
            item={item}
            active={status === item.filter}
            unavailable={Boolean(error) && ownedJobs.length === 0}
            onClick={() => handleStatusChange(item.filter)}
          />
        ))}
      </div>

      {/* ======================================
          DRAFT NOTICE
      ====================================== */}

      {incompleteDrafts > 0 && (
        <DraftNotice
          title="Continue Your Job Postings"
          description={`You have ${incompleteDrafts} incomplete ${
            incompleteDrafts === 1 ? "draft" : "drafts"
          }. Resume from your last saved step.`}
          buttonLabel="View Drafts"
          icon={FilePenLine}
          variant="blue"
          onClick={() => showDrafts("INCOMPLETE")}
        />
      )}

      {/* ======================================
          READY DRAFT NOTICE
      ====================================== */}

      {readyDrafts > 0 && (
        <DraftNotice
          title="Ready for Submission"
          description={`${readyDrafts} ${
            readyDrafts === 1 ? "job is" : "jobs are"
          } ready for final review and submission.`}
          buttonLabel="Review Drafts"
          icon={ClipboardCheck}
          variant="green"
          onClick={() => showDrafts("READY")}
        />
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

              {ownedJobs.length > 0 && (
                <p className="mt-1 text-xs text-red-600">
                  Showing previously loaded jobs.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || mutationBusy}
            onClick={() => void handleRefresh()}
            className="shrink-0 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            Try Again
          </button>
        </div>
      )}

      {/* ======================================
          JOB POSTINGS LIST
      ====================================== */}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* ====================================
            LIST HEADER
        ==================================== */}

        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Job Postings</h2>

            <p aria-live="polite" className="mt-1 text-sm text-slate-500">
              {error && ownedJobs.length === 0
                ? "Unable to load jobs"
                : `${filteredJobs.length} ${
                    filteredJobs.length === 1 ? "job" : "jobs"
                  } found`}
            </p>
          </div>

          {refreshing && (
            <span
              role="status"
              className="inline-flex items-center gap-2 text-xs font-medium text-indigo-600"
            >
              <Loader2 size={15} className="animate-spin" />
              Updating jobs...
            </span>
          )}
        </div>

        {/* ====================================
            STATUS FILTER TABS
        ==================================== */}

        <div className="overflow-x-auto border-b border-slate-200 px-5 sm:px-6">
          <div
            role="group"
            aria-label="Filter jobs by status"
            className="flex min-w-max items-center gap-4 sm:gap-6"
          >
            {STATUS_OPTIONS.map((option) => {
              const active = status === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleStatusChange(option.value)}
                  className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-0.5 pb-3 text-sm font-semibold transition ${
                    active
                      ? "border-indigo-600 text-indigo-600"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {option.label}

                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {error && ownedJobs.length === 0
                      ? "—"
                      : counts[option.value]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ====================================
            SEARCH & SORT
        ==================================== */}

        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:flex-row sm:items-center sm:flex-wrap">
          {/* SEARCH */}

          <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-50">
            <Search size={18} className="shrink-0 text-slate-400" />

            <input
              type="search"
              aria-label="Search job postings"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search by job, company or location..."
              className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => handleSearch("")}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* DRAFT PROGRESS FILTER */}

          {status === "DRAFT" && (
            <select
              aria-label="Filter draft progress"
              value={draftFilter}
              onChange={(event) => {
                const value = event.target.value;

                if (
                  value === "ALL" ||
                  value === "INCOMPLETE" ||
                  value === "READY"
                ) {
                  setDraftFilter(value);
                  setPage(1);
                }
              }}
              className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 outline-none focus:border-indigo-500"
            >
              <option value="ALL">All drafts</option>
              <option value="INCOMPLETE">In progress</option>
              <option value="READY">Ready for review</option>
            </select>
          )}

          {/* SORT */}

          <select
            aria-label="Sort jobs"
            value={sort}
            onChange={(event) => {
              const value = event.target.value;

              if (
                value === "LATEST" ||
                value === "OLDEST" ||
                value === "TITLE"
              ) {
                setSort(value);
                setPage(1);
              }
            }}
            className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 outline-none focus:border-indigo-500"
          >
            <option value="LATEST">Latest First</option>

            <option value="OLDEST">Oldest First</option>

            <option value="TITLE">Job Title (A–Z)</option>
          </select>

          {/* CLEAR FILTERS */}

          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <X size={15} />
              Clear Filters
            </button>
          )}
        </div>

        {/* ====================================
            JOB LIST CONTENT
        ==================================== */}

        {error && ownedJobs.length === 0 ? (
          <EmptyState
            variant="error"
            onAction={() => void handleRefresh()}
            actionDisabled={loading || mutationBusy}
          />
        ) : filteredJobs.length === 0 ? (
          <EmptyState
            variant={hasFilters ? "filtered" : "empty"}
            onAction={handleResetFilters}
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleJobs.map((job) => (
              <ManageJobItem key={job.id} job={job} refreshing={loading} />
            ))}
          </div>
        )}

        {/* ====================================
            PAGINATION FOOTER
        ==================================== */}

        {filteredJobs.length > 0 && (
          <div className="flex flex-col justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs leading-5 text-slate-500">
              Showing <strong>{startIndex + 1}</strong>
              {" – "}
              <strong>
                {Math.min(startIndex + PAGE_SIZE, filteredJobs.length)}
              </strong>{" "}
              of <strong>{filteredJobs.length}</strong> matching jobs
            </p>

            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <button
                  type="button"
                  disabled={currentPage <= 1 || loading}
                  onClick={() => setPage(currentPage - 1)}
                  aria-label="Previous page"
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="text-xs font-semibold text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage >= totalPages || loading}
                  onClick={() => setPage(currentPage + 1)}
                  aria-label="Next page"
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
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
  active,
  unavailable,
  onClick,
}: {
  item: StatItem;
  active: boolean;
  unavailable: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      disabled={unavailable}
      className={`min-w-0 rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:border-indigo-300 hover:shadow-md disabled:opacity-60 sm:p-5 ${
        active ? "border-indigo-400 ring-2 ring-indigo-50" : "border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-5 text-slate-500 sm:text-sm">
          {item.label}
        </p>

        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl sm:size-11 ${item.color}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
        {unavailable ? "—" : item.value.toLocaleString("en-BD")}
      </p>
    </button>
  );
}

// ==========================================
// DRAFT NOTICE
// ==========================================

function DraftNotice({
  title,
  description,
  buttonLabel,
  icon: Icon,
  variant,
  onClick,
}: {
  title: string;
  description: string;
  buttonLabel: string;
  icon: LucideIcon;
  variant: "blue" | "green";
  onClick: () => void;
}) {
  const green = variant === "green";

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 ${
        green
          ? "border-emerald-200 bg-emerald-50/70"
          : "border-indigo-200 bg-indigo-50/70"
      }`}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
              green
                ? "bg-emerald-100 text-emerald-600"
                : "bg-indigo-100 text-indigo-600"
            }`}
          >
            <Icon size={22} />
          </div>

          <div className="min-w-0">
            <h2
              className={`text-sm font-bold ${
                green ? "text-emerald-900" : "text-indigo-900"
              }`}
            >
              {title}
            </h2>

            <p
              className={`mt-1 text-sm leading-6 ${
                green ? "text-emerald-700" : "text-indigo-700"
              }`}
            >
              {description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClick}
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition ${
            green
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {buttonLabel}

          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

// ==========================================
// MANAGE JOB ITEM
// ==========================================

function ManageJobItem({ job, refreshing }: { job: Job; refreshing: boolean }) {
  // ========================================
  // JOB INFORMATION
  // ========================================

  const isDraft = job.status === "DRAFT";

  const isRejected = job.status === "REJECTED";

  const isPublished = job.status === "PUBLISHED";

  const applicantCount = getApplicantCount(job);

  const encodedJobId = encodeURIComponent(job.id);

  const title = job.title?.trim() || "Untitled Job";

  const companyName = job.company?.name || "Company not specified";

  const category = job.category?.name || "General";

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);

  const deadlinePassed = isApplicationDeadlinePassed(job.applicationDeadline);

  const location =
    job.district ||
    (job.employmentType === "REMOTE" ? "Remote" : "Location not specified");

  const titleHref = isPublished
    ? `/jobs/${encodedJobId}`
    : isDraft || isRejected
      ? `/dashboard/client/jobs/${encodedJobId}/edit`
      : null;

  // ========================================
  // RENDER
  // ========================================

  return (
    <article className="min-w-0 p-5 transition hover:bg-slate-50/50 sm:p-6">
      {/* ======================================
          JOB HEADER
      ====================================== */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            <BriefcaseBusiness size={22} />
          </div>

          <div className="min-w-0">
            {titleHref ? (
              <Link
                href={titleHref}
                className="break-words text-base font-bold text-slate-900 transition hover:text-indigo-600"
              >
                {title}
              </Link>
            ) : (
              <h3 className="break-words text-base font-bold text-slate-900">
                {title}
              </h3>
            )}

            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
              <Building2 size={14} className="shrink-0" />

              <span className="break-words">{companyName}</span>
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} />

                {location}
              </span>

              <span>{category}</span>

              <span className="rounded-md bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
                {formatEmploymentType(job.employmentType)}
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <JobStatusBadge status={job.status} />
        </div>
      </div>

      {/* ======================================
          JOB INFORMATION GRID
      ====================================== */}

      <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 xl:grid-cols-5">
        <JobInfo icon={Wallet} label="Salary" value={salary} />

        <JobInfo
          icon={Users}
          label="Vacancies"
          value={formatJobVacancies(job.vacancies)}
        />

        <JobInfo
          icon={Users}
          label="Applicants"
          value={
            isDraft
              ? "—"
              : applicantCount === null
                ? "Not available"
                : String(applicantCount)
          }
        />

        <JobInfo
          icon={CalendarDays}
          label="Created Date"
          value={formatBangladeshDate(job.createdAt)}
        />

        <JobInfo
          icon={Clock3}
          label="Deadline"
          value={
            job.applicationDeadline
              ? formatBangladeshDate(job.applicationDeadline)
              : "Not specified"
          }
          danger={deadlinePassed}
        />
      </div>

      {/* ======================================
          ADMIN REJECTION FEEDBACK
      ====================================== */}

      {isRejected && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />

          <div className="min-w-0">
            <p className="text-xs font-bold text-red-800">Admin Feedback</p>

            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-red-700">
              {job.rejectionReason?.trim() ||
                "This job was not approved. No rejection reason was provided."}
            </p>
          </div>
        </div>
      )}

      {/* ======================================
          JOB FOOTER
      ====================================== */}

      <div className="mt-5 flex flex-col justify-between gap-5 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
        {isDraft ? (
          <JobDraftProgress job={job} />
        ) : (
          <div className="text-xs text-slate-500">
            {isPublished && (
              <span
                className={`inline-flex items-center gap-1.5 ${
                  deadlinePassed ? "text-red-600" : "text-emerald-600"
                }`}
              >
                <span
                  className={`size-2 rounded-full ${
                    deadlinePassed ? "bg-red-500" : "bg-emerald-500"
                  }`}
                />

                {deadlinePassed
                  ? "Application deadline ended"
                  : "Accepting applications"}
              </span>
            )}

            {job.status === "PENDING" && (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-600">
                <Clock3 size={14} />
                Awaiting admin review
              </span>
            )}

            {job.status === "CLOSED" && (
              <span className="inline-flex items-center gap-1.5">
                <XCircle size={14} />
                Applications closed
              </span>
            )}

            {job.status === "EXPIRED" && (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={14} />
                Job expired
              </span>
            )}

            {isRejected && (
              <span className="inline-flex items-center gap-1.5 font-medium text-red-600">
                <AlertCircle size={14} />
                Changes required
              </span>
            )}
          </div>
        )}

        {/* ====================================
            REUSABLE JOB ACTIONS
        ==================================== */}

        <fieldset
          disabled={refreshing}
          className="min-w-0 border-0 p-0"
          aria-label="Job actions"
        >
          <JobActions job={job} />
        </fieldset>
      </div>
    </article>
  );
}

// ==========================================
// JOB INFORMATION ITEM
// ==========================================

function JobInfo({
  icon: Icon,
  label,
  value,
  danger = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <Icon size={14} className="shrink-0 text-slate-400" />

        {label}
      </div>

      <p
        className={`mt-2 break-words text-sm font-semibold ${
          danger ? "text-red-600" : "text-slate-800"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

// ==========================================
// DRAFT POSTING PROGRESS
// ==========================================

function JobDraftProgress({ job }: { job: Job }) {
  const completedSteps = getCompletedSteps(job);

  const progress = getJobPostingProgress(completedSteps);

  const isComplete = isJobPostingComplete(job.completedSteps);

  const nextStep = getNextJobPostingStep(completedSteps);

  const stepInformation = JOB_POSTING_STEPS.find(
    (step) => step.id === nextStep,
  );

  return (
    <div className="w-full max-w-xs">
      {/* PROGRESS HEADER */}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-500">
          {completedSteps} of {REQUIRED_JOB_POSTING_STEPS} steps saved
        </span>

        <span
          className={`text-xs font-bold ${
            isComplete ? "text-emerald-600" : "text-indigo-600"
          }`}
        >
          {progress}%
        </span>
      </div>

      {/* PROGRESS BAR */}

      <div
        role="progressbar"
        aria-label={`Posting progress for ${job.title || "job"}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          style={{
            width: `${progress}%`,
          }}
          className={`h-full rounded-full transition-all duration-300 ${
            isComplete ? "bg-emerald-500" : "bg-indigo-600"
          }`}
        />
      </div>

      {/* NEXT STEP */}

      <div className="mt-2">
        {isComplete ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
            <CheckCircle2 size={14} />
            Ready for final review
          </span>
        ) : (
          <p className="text-xs leading-5 text-slate-500">
            Next: {stepInformation?.shortTitle || `Step ${nextStep}`}
          </p>
        )}
      </div>
    </div>
  );
}

// ==========================================
// EMPTY STATE
// ==========================================

function EmptyState({
  variant,
  onAction,
  actionDisabled = false,
}: {
  variant: "empty" | "filtered" | "error";
  onAction: () => void;
  actionDisabled?: boolean;
}) {
  const config = {
    empty: {
      icon: BriefcaseBusiness,
      title: "No Jobs Posted Yet",
      description:
        "Create your first job posting and find the right candidates for your company.",
    },
    filtered: {
      icon: Search,
      title: "No Matching Jobs",
      description: "Try another search keyword or clear your filters.",
    },
    error: {
      icon: AlertCircle,
      title: "Unable to Load Jobs",
      description: "Your job postings could not be loaded. Please try again.",
    },
  }[variant];

  const Icon = config.icon;

  return (
    <div className="px-5 py-16 text-center sm:py-20">
      <div
        className={`mx-auto flex size-20 items-center justify-center rounded-3xl ${
          variant === "error"
            ? "bg-red-50 text-red-500"
            : "bg-slate-100 text-slate-400"
        }`}
      >
        <Icon size={34} />
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900">{config.title}</h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {config.description}
      </p>

      {variant === "empty" ? (
        <Link
          href={CREATE_JOB_URL}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={18} />
          Create Your First Job
        </Link>
      ) : (
        <button
          type="button"
          onClick={onAction}
          disabled={actionDisabled}
          className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} />

          {variant === "error" ? "Try Again" : "Reset Filters"}
        </button>
      )}
    </div>
  );
}

// ==========================================
// PAGE LOADING SKELETON
// ==========================================

function JobsPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your jobs"
      className="animate-pulse space-y-6"
    >
      {/* HEADER */}

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-3">
          <div className="h-7 w-40 rounded-lg bg-slate-200" />

          <div className="h-4 w-52 rounded bg-slate-100" />
        </div>

        <div className="h-11 w-28 rounded-xl bg-slate-200" />
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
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
          <div className="h-6 w-32 rounded bg-slate-200" />

          <div className="mt-5 h-10 w-full rounded-xl bg-slate-100" />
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

            <div className="h-20 rounded-xl bg-slate-100" />
            <div className="flex justify-end gap-2">
              <div className="h-9 w-20 rounded-lg bg-slate-100" />
              <div className="h-9 w-20 rounded-lg bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
