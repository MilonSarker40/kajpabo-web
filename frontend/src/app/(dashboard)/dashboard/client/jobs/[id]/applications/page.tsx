"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  ArrowLeft,
  FileText,
  MapPin,
  RefreshCw,
  UserRound,
  Users,
  Loader2,
  AlertCircle,
  Star,
  Pencil,
  ExternalLink,
  CheckCircle2,
  BriefcaseBusiness,
  CalendarDays,
  MessageSquareText,
  Search,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";

import { toast } from "sonner";
import axios from "axios";

import { applicationApi } from "@/modules/applications/application.api";

import { useApplicationStore } from "@/modules/applications/application.store";

import { useAuthStore } from "@/modules/auth/auth.store";
import { jobApi } from "@/modules/jobs/job.api";
import type { Job } from "@/modules/jobs/job.types";

import { getResumeFileUrl } from "@/modules/resume/resume.api";

import { useEmployeeReviewStore } from "@/modules/employee-reviews/employee-review.store";

import { useEmployeeReviews } from "@/modules/employee-reviews/hooks/useEmployeeReviews";

import {
  DEFAULT_REVIEW_MODAL_STATE,
  formatReviewDate,
  getReviewerInitials,
} from "@/modules/employee-reviews/employee-review.constants";

import type {
  Application,
  ApplicationStatus,
  UpdatableApplicationStatus,
} from "@/modules/applications/application.types";

import type {
  EmployeeReview,
  EmployeeReviewModalState,
} from "@/modules/employee-reviews/employee-review.types";

import JobStatusBadge from "@/components/jobs/JobStatusBadge";

import StarRating from "@/components/employee-reviews/StarRating";

import EmployeeReviewModal from "@/components/employee-reviews/EmployeeReviewModal";

// ==========================================
// APPLICATION STATUS OPTIONS
// ==========================================

const statusOptions: UpdatableApplicationStatus[] = [
  "REVIEWING",
  "SHORTLISTED",
  "INTERVIEW",
  "ACCEPTED",
  "REJECTED",
];

// ==========================================
// APPLICATION STATUS LABELS
// ==========================================

const statusLabels: Record<ApplicationStatus, string> = {
  PENDING: "Pending",

  REVIEWING: "Reviewing",

  SHORTLISTED: "Shortlisted",

  INTERVIEW: "Interview",

  ACCEPTED: "Accepted",

  REJECTED: "Rejected",

  WITHDRAWN: "Withdrawn",
};

// ==========================================
// APPLICATION STATUS STYLES
// ==========================================

const statusStyles: Record<ApplicationStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",

  REVIEWING: "border-blue-200 bg-blue-50 text-blue-700",

  SHORTLISTED: "border-indigo-200 bg-indigo-50 text-indigo-700",

  INTERVIEW: "border-violet-200 bg-violet-50 text-violet-700",

  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-700",

  REJECTED: "border-red-200 bg-red-50 text-red-700",

  WITHDRAWN: "border-slate-200 bg-slate-100 text-slate-600",
};

// ==========================================
// TERMINAL APPLICATION STATUSES
// ==========================================

const terminalStatuses: ApplicationStatus[] = [
  "ACCEPTED",
  "REJECTED",
  "WITHDRAWN",
];

const PAGE_SIZE = 6;
type ApplicantFilter = "ALL" | ApplicationStatus;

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

    return error.message || "Something went wrong.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

// ==========================================
// SAFE RESUME URL
// ==========================================

function getSafeResumeUrl(resumeUrl?: string | null): string {
  if (!resumeUrl?.trim()) {
    return "";
  }

  try {
    const resolved = getResumeFileUrl(resumeUrl);

    if (!resolved) {
      return "";
    }

    const url = new URL(resolved);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

// ==========================================
// APPLICATION STATUS BADGE
// ==========================================

function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex h-fit shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

// ==========================================
// APPLICANT REVIEW SECTION PROPS
// ==========================================

interface ApplicantReviewSectionProps {
  application: Application;

  onOpenReview: (
    application: Application,
    review: EmployeeReview | null,
  ) => void;
}

// ==========================================
// APPLICANT REVIEW SECTION
// ONLY FOR ACCEPTED APPLICATIONS
// ==========================================

function ApplicantReviewSection({
  application,

  onOpenReview,
}: ApplicantReviewSectionProps) {
  const {
    applicationReview,

    loadingApplicationReview,

    selectedApplicationReviewError,

    isApplicationReviewChecked,

    canCreateReview,

    canEditReview,

    submitting,
  } = useEmployeeReviews({
    applicationId: application.id,
    autoFetch: false,
  });

  const fetchApplicationReview = useEmployeeReviewStore(
    (state) => state.fetchApplicationReview,
  );

  const [checkAttempt, setCheckAttempt] = useState(0);
  const [checked, setChecked] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setChecked(false);
    setCheckError(null);

    void fetchApplicationReview(application.id)
      .then(() => {
        if (active) setChecked(true);
      })
      .catch((error) => {
        if (active) setCheckError(getErrorMessage(error));
      });

    return () => {
      active = false;
    };
  }, [application.id, fetchApplicationReview, checkAttempt]);

  const matchingReview =
    applicationReview?.applicationId === application.id
      ? applicationReview
      : null;

  const reviewError = checkError || selectedApplicationReviewError;

  // ========================================
  // RETRY REVIEW REQUEST
  // ========================================

  const handleRetry = () => {
    setChecked(false);
    setCheckAttempt((previous) => previous + 1);
  };

  // ========================================
  // REVIEW SECTION RENDER
  // ========================================

  return (
    <section className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5">
      {/* REVIEW HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-amber-100">
            <Star size={18} className="text-amber-600" />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Employee Review
            </h3>

            <p className="mt-0.5 text-xs text-slate-500">
              Accepted application feedback
            </p>
          </div>
        </div>

        {checked && isApplicationReviewChecked && matchingReview && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={13} />
            Reviewed
          </span>
        )}
      </div>

      {/* REVIEW LOADING */}

      {loadingApplicationReview || (!checked && !reviewError) ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-white p-4 text-sm text-slate-500">
          <Loader2 className="size-4 animate-spin text-indigo-600" />
          Loading employee review...
        </div>
      ) : reviewError ? (
        /* REVIEW ERROR */

        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" />

            <p className="text-sm text-red-700">{reviewError}</p>
          </div>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      ) : checked && canEditReview && matchingReview ? (
        /* EXISTING REVIEW */

        <div className="mt-4 rounded-xl border border-indigo-100 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StarRating
              value={matchingReview.rating}
              readOnly
              size="md"
              showValue
              showLabel
            />

            <span className="text-xs text-slate-400">
              {formatReviewDate(matchingReview.updatedAt)}
            </span>
          </div>

          {matchingReview.comment?.trim() ? (
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600 [overflow-wrap:anywhere]">
              {matchingReview.comment}
            </p>
          ) : (
            <p className="mt-3 text-sm italic text-slate-400">
              No written feedback provided.
            </p>
          )}

          <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onOpenReview(application, matchingReview)}
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Pencil size={15} />
              Edit Review
            </button>
          </div>
        </div>
      ) : checked &&
        isApplicationReviewChecked &&
        canCreateReview &&
        !applicationReview ? (
        /* CREATE NEW REVIEW */

        <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-dashed border-indigo-200 bg-white p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Rate this employee
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Share your feedback about this accepted applicant.
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => onOpenReview(application, null)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Star size={16} />
            Write a Review
          </button>
        </div>
      ) : (
        /* REVIEW NOT CHECKED */

        <div className="mt-4 rounded-xl bg-white p-4">
          <p className="text-sm text-slate-500">
            Check the application review before continuing.
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14} />
            Check Review
          </button>
        </div>
      )}
    </section>
  );
}

// ==========================================
// APPLICANT CARD PROPS
// ==========================================

interface ApplicantCardProps {
  application: Application;

  busyId: string | null;

  submitting: boolean;

  reviewRevision: number;

  reviewExpanded: boolean;

  onToggleReview: () => void;

  onUpdateStatus: (
    applicationId: string,
    status: UpdatableApplicationStatus,
  ) => void;

  onOpenReview: (
    application: Application,
    review: EmployeeReview | null,
  ) => void;
}

// ==========================================
// APPLICANT CARD
// ==========================================

function ApplicantCard({
  application,

  busyId,

  submitting,

  reviewRevision,

  reviewExpanded,

  onToggleReview,

  onUpdateStatus,

  onOpenReview,
}: ApplicantCardProps) {
  // ========================================
  // EMPLOYEE INFORMATION
  // ========================================

  const employee = application.employee;

  const profile = employee?.profile;

  const employeeName = employee?.name?.trim() || "Employee";

  const employeeHeadline = profile?.headline || "Professional";

  const district = profile?.district || "Location not provided";

  const skills = profile?.skills ?? [];

  const isAccepted = application.status === "ACCEPTED";

  const canUpdateStatus = !terminalStatuses.includes(application.status);

  const isBusy = busyId === application.id;

  // ========================================
  // APPLICATION-SPECIFIC RESUME ONLY
  // ========================================

  const resumeUrl = getSafeResumeUrl(application.resumeUrl);

  // ========================================
  // RENDER CARD
  // ========================================

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 sm:p-6">
      {/* ==================================
          EMPLOYEE HEADER
      ================================== */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-lg font-bold text-indigo-600 sm:size-16">
            {getReviewerInitials(employeeName)}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="break-words text-lg font-bold text-slate-900">
              {employeeName}
            </h2>

            <p className="mt-1 text-sm text-slate-600">{employeeHeadline}</p>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} className="shrink-0" />

                {district}
              </span>

              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} className="shrink-0" />
                Applied {formatReviewDate(application.appliedAt)}
              </span>
            </div>
          </div>
        </div>

        <ApplicationStatusBadge status={application.status} />
      </div>

      {/* ==================================
          EMPLOYEE SKILLS
      ================================== */}

      {skills.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-xs font-semibold text-slate-500">Skills</h3>

          <div className="flex flex-wrap gap-2">
            {skills.map((skill, index) => (
              <span
                key={`${skill}-${index}`}
                className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* ==================================
          COVER LETTER
      ================================== */}

      {application.coverLetter && (
        <section className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <MessageSquareText size={16} className="text-slate-500" />
            Cover Letter
          </h3>

          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
            {application.coverLetter}
          </p>
        </section>
      )}

      {/* ==================================
          ATTACHED RESUME
      ================================== */}

      <section className="mt-5">
        {resumeUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                <FileText size={21} className="text-indigo-600" />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Attached Resume
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Resume submitted with this application
                </p>
              </div>
            </div>

            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 sm:text-sm"
            >
              View Resume
              <ExternalLink size={14} />
            </a>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
            <FileText size={18} className="shrink-0 text-slate-400" />

            {application.resumeUrl
              ? "The attached resume is unavailable."
              : "No resume attached to this application."}
          </div>
        )}
      </section>

      {/* ==================================
          UPDATE APPLICATION STATUS
      ================================== */}

      {canUpdateStatus && (
        <section className="mt-5 border-t border-slate-100 pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-800">
              Update Application Status
            </h3>
            {isBusy && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs text-indigo-600"
              >
                <Loader2 size={14} className="animate-spin" />
                Updating status...
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {statusOptions.map((status) => (
              <button
                key={status}
                type="button"
                disabled={submitting || isBusy || application.status === status}
                onClick={() => onUpdateStatus(application.id, status)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  status === "ACCEPTED"
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : status === "REJECTED"
                      ? "border border-red-200 text-red-600 hover:bg-red-50"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                }`}
              >
                {statusLabels[status]}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ==================================
          EMPLOYEE RATING & REVIEW
          ACCEPTED APPLICATIONS ONLY
      ================================== */}

      {isAccepted && (
        <section className="mt-5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onToggleReview}
            disabled={submitting}
            aria-expanded={reviewExpanded}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
          >
            <Star size={16} />
            {reviewExpanded ? "Hide Employee Review" : "Employee Review"}
          </button>

          {reviewExpanded && (
            <ApplicantReviewSection
              key={`${application.id}-${reviewRevision}`}
              application={application}
              onOpenReview={onOpenReview}
            />
          )}
        </section>
      )}
    </article>
  );
}

// ==========================================
// APPLICANTS PAGE CONTENT
// ==========================================

function JobApplicantsContent({
  jobId,
  clientId,
}: {
  jobId: string;
  clientId: string;
}) {
  // ========================================
  // JOB STORE
  // ========================================

  const [job, setJob] = useState<Job | null>(null);

  // ========================================
  // APPLICATION STORE ACTIONS
  // ========================================

  const submitting = useApplicationStore((state) => state.submitting);

  const updateApplicationStatus = useApplicationStore(
    (state) => state.updateApplicationStatus,
  );

  // ========================================
  // REVIEW STORE
  // ========================================

  const reviewSubmitting = useEmployeeReviewStore((state) => state.submitting);

  // ========================================
  // PAGE STATE
  // ========================================

  const [applicants, setApplicants] = useState<Application[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);

  const [reviewRevision, setReviewRevision] = useState(0);

  const [expandedReviewId, setExpandedReviewId] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState<ApplicantFilter>("ALL");

  const [page, setPage] = useState(1);

  const requestIdRef = useRef(0);

  const updatingRef = useRef(false);

  const mountedRef = useRef(false);

  // ========================================
  // REVIEW MODAL STATE
  // ========================================

  const [reviewModal, setReviewModal] = useState<EmployeeReviewModalState>({
    ...DEFAULT_REVIEW_MODAL_STATE,
  });

  // ========================================
  // LOAD APPLICATIONS
  // ========================================

  const loadApplicants = useCallback(async () => {
    if (!isCurrentClient(clientId)) return;

    const requestId = ++requestIdRef.current;

    setLoading(true);

    setExpandedReviewId(null);

    setError(null);

    try {
      // Verify ownership using the authenticated client's own job list
      // before requesting or displaying any applicant data.
      const jobs = await jobApi.getMyJobs();

      if (requestId !== requestIdRef.current || !isCurrentClient(clientId))
        return;

      const ownedJob = jobs.find(
        (item) => item.id === jobId && item.clientId === clientId,
      );

      if (!ownedJob) {
        setJob(null);
        setApplicants([]);
        throw new Error(
          "Job not found or you do not have permission to view it.",
        );
      }

      setJob(ownedJob);

      const result = await applicationApi.getJobApplicants(jobId);

      if (requestId !== requestIdRef.current || !isCurrentClient(clientId))
        return;

      const jobApplicants = result.filter(
        (application) => application.jobId === jobId,
      );

      setApplicants(jobApplicants);

      // Recheck application reviews
      // when the list is refreshed.

      setReviewRevision((previous) => previous + 1);
    } catch (error) {
      if (requestId !== requestIdRef.current || !isCurrentClient(clientId))
        return;

      // A failed authorization or load must not keep applicant
      // personal information visible from an earlier request.
      setApplicants([]);
      setJob(null);
      setError(getErrorMessage(error));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [jobId, clientId]);

  // ========================================
  // INITIAL PAGE LOAD
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    void loadApplicants();

    return () => {
      mountedRef.current = false;

      requestIdRef.current++;
    };
  }, [loadApplicants]);

  // ========================================
  // UPDATE APPLICATION STATUS
  // ========================================

  const handleUpdateStatus = async (
    applicationId: string,

    status: UpdatableApplicationStatus,
  ) => {
    if (
      loading ||
      submitting ||
      reviewSubmitting ||
      reviewModal.isOpen ||
      updatingRef.current ||
      useApplicationStore.getState().submitting ||
      !isCurrentClient(clientId) ||
      job?.clientId !== clientId
    ) {
      return;
    }

    const currentApplication = applicants.find(
      (item) => item.id === applicationId,
    );

    if (
      !currentApplication ||
      currentApplication.jobId !== jobId ||
      terminalStatuses.includes(currentApplication.status) ||
      currentApplication.status === status ||
      !statusOptions.includes(status)
    ) {
      return;
    }

    if (
      (status === "ACCEPTED" || status === "REJECTED") &&
      !window.confirm(
        `Are you sure you want to ${status === "ACCEPTED" ? "accept" : "reject"} this application? This status cannot be changed afterward.`,
      )
    )
      return;

    updatingRef.current = true;
    setExpandedReviewId(null);
    setBusyId(applicationId);

    try {
      const updated = await updateApplicationStatus(applicationId, status);

      if (!mountedRef.current || !isCurrentClient(clientId)) return;

      // Status update responses contain only minimal employee/job
      // relations. Preserve the full applicant details from the list.
      if (updated.id !== applicationId || updated.jobId !== jobId) {
        await loadApplicants();
        return;
      }

      setApplicants((previous) =>
        previous.map((application) =>
          application.id === applicationId
            ? {
                ...application,
                ...updated,
                employee: application.employee,
                job: application.job ?? updated.job,
              }
            : application,
        ),
      );

      toast.success(
        `Application marked as ${statusLabels[updated.status].toLowerCase()}.`,
      );
    } catch (error) {
      if (mountedRef.current && isCurrentClient(clientId)) {
        toast.error(getErrorMessage(error));

        if (
          axios.isAxiosError(error) &&
          (error.response?.status === 409 ||
            error.response?.status === 403 ||
            error.response?.status === 404)
        ) {
          await loadApplicants();
        }
      }
    } finally {
      updatingRef.current = false;

      if (mountedRef.current) {
        setBusyId(null);
      }
    }
  };

  // ========================================
  // OPEN REVIEW MODAL
  // ========================================

  const handleOpenReview = (
    application: Application,

    review: EmployeeReview | null,
  ) => {
    if (
      loading ||
      submitting ||
      reviewSubmitting ||
      updatingRef.current ||
      reviewModal.isOpen ||
      !isCurrentClient(clientId) ||
      job?.clientId !== clientId
    )
      return;

    // The backend also verifies
    // ownership and accepted status.

    const currentApplication = applicants.find(
      (item) => item.id === application.id,
    );

    if (
      !currentApplication ||
      currentApplication.jobId !== jobId ||
      currentApplication.status !== "ACCEPTED"
    ) {
      toast.error("Only accepted applicants can be reviewed.");

      return;
    }

    if (review && review.applicationId !== application.id) {
      toast.error("Invalid application review.");

      return;
    }

    setReviewModal({
      isOpen: true,

      mode: review ? "edit" : "create",

      applicationId: application.id,

      employee: {
        id: application.employeeId,

        name: application.employee?.name || "Employee",

        avatarUrl: review?.application.employee.avatarUrl ?? null,
      },

      jobTitle: job?.title || application.job?.title || "Job Application",

      review,
    });
  };

  // ========================================
  // CLOSE REVIEW MODAL
  // ========================================

  const handleCloseReview = () => {
    if (useEmployeeReviewStore.getState().submitting) return;

    setReviewModal({
      ...DEFAULT_REVIEW_MODAL_STATE,
    });

    // Remount only the expanded review to refresh after create/edit.
    setReviewRevision((previous) => previous + 1);
  };

  // ========================================
  // APPLICATION STATISTICS
  // ========================================

  const totalApplicants = applicants.length;

  const pendingApplicants = applicants.filter(
    (application) => application.status === "PENDING",
  ).length;

  const shortlistedApplicants = applicants.filter(
    (application) => application.status === "SHORTLISTED",
  ).length;

  const acceptedApplicants = applicants.filter(
    (application) => application.status === "ACCEPTED",
  ).length;

  const stats = [
    {
      label: "Total Applicants",

      value: totalApplicants,

      icon: Users,

      style: "bg-indigo-50 text-indigo-600",
    },

    {
      label: "Pending",

      value: pendingApplicants,

      icon: FileText,

      style: "bg-amber-50 text-amber-600",
    },

    {
      label: "Shortlisted",

      value: shortlistedApplicants,

      icon: UserRound,

      style: "bg-blue-50 text-blue-600",
    },

    {
      label: "Accepted",

      value: acceptedApplicants,

      icon: CheckCircle2,

      style: "bg-emerald-50 text-emerald-600",
    },
  ];

  // ========================================
  // SEARCH, STATUS FILTER & PAGINATION
  // ========================================

  const filteredApplicants = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applicants.filter((application) => {
      const employee = application.employee;
      const profile = employee?.profile;

      const text = [
        employee?.name,
        profile?.headline,
        profile?.district,
        ...(profile?.skills ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (statusFilter === "ALL" || application.status === statusFilter) &&
        (!query || text.includes(query))
      );
    });
  }, [applicants, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplicants.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleApplicants = filteredApplicants.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const controlsDisabled =
    loading ||
    submitting ||
    reviewSubmitting ||
    busyId !== null ||
    reviewModal.isOpen;

  function changePage(nextPage: number) {
    setExpandedReviewId(null);
    setPage(nextPage);
  }

  // ========================================
  // PAGE RENDER
  // ========================================

  return (
    <section className="space-y-6 pb-10">
      {/* ==================================
          BACK LINK
      ================================== */}

      <Link
        href="/dashboard/client/applications"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
      >
        <ArrowLeft size={16} />
        Back to Job Applications
      </Link>

      {/* ==================================
          PAGE HEADER
      ================================== */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100">
            <Users size={24} className="text-indigo-600" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Applicants
              </h1>

              {job && <JobStatusBadge status={job.status} />}
            </div>

            {job && (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-600">
                <BriefcaseBusiness size={15} />

                {job.title}
              </p>
            )}

            <p className="mt-2 text-sm text-slate-500">
              Manage applications and review accepted applicants.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadApplicants()}
          disabled={controlsDisabled}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* ==================================
          STATISTICS CARDS
      ================================== */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500 sm:text-sm">
                    {item.label}
                  </p>

                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {loading ? "..." : error ? "—" : item.value}
                  </p>
                </div>

                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-12 ${item.style}`}
                >
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ==================================
          LOADING STATE
      ================================== */}

      {loading ? (
        <div
          role="status"
          className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white"
        >
          <Loader2 className="size-8 animate-spin text-indigo-600" />

          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading applicants...
          </p>
        </div>
      ) : error ? (
        /* =================================
           ERROR STATE
        ================================= */

        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center"
        >
          <AlertCircle className="mx-auto size-9 text-red-600" />

          <h2 className="mt-3 font-bold text-red-800">
            Unable to load applicants
          </h2>

          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => void loadApplicants()}
            disabled={controlsDisabled}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            <RefreshCw size={15} />
            Try Again
          </button>
        </div>
      ) : applicants.length === 0 ? (
        /* =================================
           EMPTY STATE
        ================================= */

        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-indigo-50">
            <Users size={32} className="text-indigo-500" />
          </div>

          <h2 className="mt-5 text-lg font-bold text-slate-900">
            No applicants yet
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Applications submitted for this job will appear here.
          </p>
        </div>
      ) : (
        /* =================================
           APPLICANTS LIST
        ================================= */

        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 px-3">
              <Search size={18} className="shrink-0 text-slate-400" />
              <input
                type="search"
                aria-label="Search applicants"
                placeholder="Search by name, skill or district..."
                value={search}
                disabled={controlsDisabled}
                onChange={(event) => {
                  setSearch(event.target.value);
                  changePage(1);
                }}
                className="h-11 w-full min-w-0 bg-transparent text-sm outline-none disabled:opacity-60"
              />
            </div>

            <select
              aria-label="Filter applicants by status"
              value={statusFilter}
              disabled={controlsDisabled}
              onChange={(event) => {
                const value = event.target.value;
                if (
                  value === "ALL" ||
                  Object.prototype.hasOwnProperty.call(statusLabels, value)
                ) {
                  setStatusFilter(value as ApplicantFilter);
                  changePage(1);
                }
              }}
              className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none disabled:opacity-60"
            >
              <option value="ALL">All statuses</option>
              {(Object.keys(statusLabels) as ApplicationStatus[]).map(
                (status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ),
              )}
            </select>

            {(search || statusFilter !== "ALL") && (
              <button
                type="button"
                disabled={controlsDisabled}
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                  changePage(1);
                }}
                className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 disabled:opacity-50"
              >
                Clear Filters
              </button>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Job Applicants</h2>

            <span className="text-sm text-slate-500">
              {filteredApplicants.length}{" "}
              {filteredApplicants.length === 1 ? "applicant" : "applicants"}
            </span>
          </div>

          {filteredApplicants.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
              <Search className="mx-auto text-slate-400" size={28} />
              <h3 className="mt-3 font-bold text-slate-800">
                No Matching Applicants
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try another keyword or status.
              </p>
            </div>
          )}

          {visibleApplicants.map((application) => (
            <ApplicantCard
              key={application.id}
              application={application}
              busyId={busyId}
              submitting={controlsDisabled}
              reviewRevision={reviewRevision}
              reviewExpanded={expandedReviewId === application.id}
              onToggleReview={() =>
                setExpandedReviewId((previous) =>
                  previous === application.id ? null : application.id,
                )
              }
              onUpdateStatus={(applicationId, status) => {
                void handleUpdateStatus(applicationId, status);
              }}
              onOpenReview={handleOpenReview}
            />
          ))}

          {totalPages > 1 && (
            <nav
              aria-label="Applicant pages"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
            >
              <span className="text-sm text-slate-500">
                Showing {startIndex + 1}–
                {Math.min(startIndex + PAGE_SIZE, filteredApplicants.length)} of{" "}
                {filteredApplicants.length}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={currentPage <= 1 || controlsDisabled}
                  onClick={() => changePage(currentPage - 1)}
                  className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="text-sm text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={currentPage >= totalPages || controlsDisabled}
                  onClick={() => changePage(currentPage + 1)}
                  className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </nav>
          )}
        </section>
      )}

      {/* ==================================
          EMPLOYEE REVIEW MODAL
      ================================== */}

      <EmployeeReviewModal {...reviewModal} onClose={handleCloseReview} />
    </section>
  );
}

// ==========================================
// MAIN CLIENT JOB APPLICANTS PAGE
// ==========================================

export default function ClientJobApplicantsPage() {
  const params = useParams<{ id: string }>();

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const jobId = typeof params.id === "string" ? params.id.trim() : "";

  if (!isInitialized) {
    return (
      <div
        role="status"
        className="flex min-h-56 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500"
      >
        <Loader2 size={24} className="animate-spin text-indigo-600" />
        Checking your session...
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== "CLIENT") {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-100 bg-white p-8 text-center"
      >
        <ShieldAlert size={32} className="mx-auto text-red-600" />
        <h2 className="mt-4 text-lg font-bold text-slate-900">Access Denied</h2>
        <p className="mt-2 text-sm text-slate-500">
          Only Client accounts can manage applicants for their jobs.
        </p>
        <Link
          href={isAuthenticated ? "/dashboard" : "/login"}
          className="mt-5 inline-flex text-sm font-semibold text-indigo-600 hover:underline"
        >
          {isAuthenticated ? "Back to Dashboard" : "Sign In"}
        </Link>
      </div>
    );
  }

  if (!jobId) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <AlertCircle className="mx-auto size-8 text-red-600" />

        <h2 className="mt-3 font-bold text-red-800">Invalid Job</h2>

        <p className="mt-2 text-sm text-red-600">Job information is missing.</p>

        <Link
          href="/dashboard/client/applications"
          className="mt-4 inline-flex text-sm font-semibold text-indigo-600 hover:underline"
        >
          Back to Job Applications
        </Link>
      </div>
    );
  }

  return (
    <JobApplicantsContent
      key={`${user.id}:${jobId}`}
      jobId={jobId}
      clientId={user.id}
    />
  );
}
