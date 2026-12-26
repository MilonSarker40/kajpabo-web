"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Award,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Globe,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Users,
  Wallet,
  Loader2,
  Sparkles,
  XCircle,
  AlertCircle,
  RefreshCw,
  FileText,
} from "lucide-react";

import axios from "axios";
import { toast } from "sonner";

import jobApi from "@/modules/jobs/job.api";
import type { Job } from "@/modules/jobs/job.types";

import { applicationApi } from "@/modules/applications/application.api";
import { useAuthStore } from "@/modules/auth/auth.store";

import {
  formatEmploymentType,
  formatSalary,
  canApplyForJob,
} from "@/modules/jobs/job.constants";

// ==========================================
// CONFIGURATION
// ==========================================

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

const BACKEND_URL = API_URL.replace(/\/api\/v1\/?$/, "");

// ==========================================
// TYPES
// ==========================================

type ApplyState =
  | "checking"
  | "applied"
  | "closed"
  | "guest"
  | "restricted"
  | "error"
  | "ready";

type QualificationEntry = string | Record<string, unknown>;

interface JobResult {
  retry: number;
  job: Job | null;
  error: string | null;
}

interface ApplicationCheck {
  key: string;
  status: "applied" | "not-applied" | "error";
}

// ==========================================
// HELPERS
// ==========================================

function formatDate(date?: string | null): string {
  if (!date) return "Not specified";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not specified";
  }

  return parsedDate.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (error.response?.status === 404) {
      return "This job is no longer available.";
    }
  }

  return "Unable to load job details. Please try again.";
}

function getSafeWebsite(value?: string | null): string | null {
  if (!value?.trim()) return null;

  try {
    const url = new URL(value.trim());

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function getCompanyLogoUrl(value?: string | null): string | null {
  if (!value?.trim()) return null;

  try {
    const url = new URL(value.trim(), `${BACKEND_URL.replace(/\/+$/, "")}/`);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function normalizeTextList(value: unknown): string[] {
  const items = Array.isArray(value) ? value : [value];

  const strings = items
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);

  return [...new Set(strings)];
}

function normalizeEntries(value: unknown): QualificationEntry[] {
  const entries = Array.isArray(value) ? value : [value];

  return entries.filter((entry): entry is QualificationEntry => {
    if (typeof entry === "string") {
      return Boolean(entry.trim());
    }

    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return false;
    }

    return Object.values(entry).some(
      (field) =>
        (typeof field === "string" && field.trim()) ||
        (typeof field === "number" && Number.isFinite(field)),
    );
  });
}

function readText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "";
}

// ==========================================
// JOB DETAILS PAGE
// ==========================================

export default function JobDetailsPage() {
  const params = useParams<{ id: string }>();

  const id = params.id;

  if (!id) {
    return <PageError message="Invalid job identifier." />;
  }

  // Reset page-specific state when route changes.
  return <JobDetailsContent key={id} id={id} />;
}

// ==========================================
// JOB DETAILS CONTENT
// ==========================================

function JobDetailsContent({ id }: { id: string }) {
  // ========================================
  // AUTHENTICATION
  // ========================================

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  const employeeId =
    isInitialized && isAuthenticated && user?.role === "EMPLOYEE"
      ? user.id
      : null;

  // ========================================
  // LOCAL STATE
  // ========================================

  const [jobRetry, setJobRetry] = useState(0);

  const [jobResult, setJobResult] = useState<JobResult | null>(null);

  const [applicationRetry, setApplicationRetry] = useState(0);

  const [applicationCheck, setApplicationCheck] =
    useState<ApplicationCheck | null>(null);

  // Refresh deadline status while the page is open.
  const [, setDeadlineTick] = useState(0);

  // ========================================
  // DERIVED STATE
  // ========================================

  const selectedJob = jobResult?.retry === jobRetry ? jobResult.job : null;

  const loading = jobResult?.retry !== jobRetry;

  const error = jobResult?.retry === jobRetry ? jobResult.error : null;

  const jobId = selectedJob?.id;

  const checkKey =
    employeeId && jobId
      ? JSON.stringify([employeeId, jobId, applicationRetry])
      : null;

  // ========================================
  // FETCH PUBLIC JOB DETAILS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchJob() {
      try {
        const job = await jobApi.getJob(id, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setJobResult({
          retry: jobRetry,
          job,
          error: null,
        });
      } catch (error) {
        if (controller.signal.aborted || axios.isCancel(error)) {
          return;
        }

        setJobResult({
          retry: jobRetry,
          job: null,
          error: getErrorMessage(error),
        });
      }
    }

    void fetchJob();

    return () => {
      controller.abort();
    };
  }, [id, jobRetry]);

  // ========================================
  // DEADLINE REFRESH
  // ========================================

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDeadlineTick((previous) => previous + 1);
    }, 30000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  // ========================================
  // CHECK EXISTING APPLICATION
  // ========================================

  useEffect(() => {
    if (!employeeId || !jobId || !checkKey) {
      return;
    }

    let active = true;

    async function checkApplication() {
      try {
        const applications = await applicationApi.getMyApplications();

        if (!active) return;

        const alreadyApplied = applications.some(
          (application) =>
            application.jobId === jobId &&
            application.employeeId === employeeId,
        );

        setApplicationCheck({
          key: checkKey!,
          status: alreadyApplied ? "applied" : "not-applied",
        });
      } catch {
        if (!active) return;

        setApplicationCheck({
          key: checkKey!,
          status: "error",
        });
      }
    }

    void checkApplication();

    return () => {
      active = false;
    };
  }, [employeeId, jobId, checkKey]);

  // ========================================
  // APPLY STATE
  // ========================================

  const applicationStatus =
    checkKey && applicationCheck?.key === checkKey
      ? applicationCheck.status
      : "checking";

  const applicationsOpen = selectedJob
    ? canApplyForJob(selectedJob.status, selectedJob.applicationDeadline)
    : false;

  const applyState: ApplyState = !isInitialized
    ? "checking"
    : employeeId && applicationStatus === "applied"
      ? "applied"
      : !applicationsOpen
        ? "closed"
        : !isAuthenticated
          ? "guest"
          : !employeeId
            ? "restricted"
            : applicationStatus === "error"
              ? "error"
              : applicationStatus === "checking"
                ? "checking"
                : "ready";

  // ========================================
  // LOADING
  // ========================================

  if (loading) {
    return <JobDetailsSkeleton />;
  }

  // ========================================
  // ERROR
  // ========================================

  if (error || !selectedJob) {
    return (
      <PageError
        message={error || "This job may have been removed."}
        onRetry={() => setJobRetry((previous) => previous + 1)}
      />
    );
  }

  // ========================================
  // JOB INFORMATION
  // ========================================

  const job = selectedJob;

  const company = job.company;

  const companyName = company?.name || job.client?.name || "Employer";

  const companyWebsite = getSafeWebsite(company?.website);

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);

  const location =
    job.district ||
    (job.employmentType === "REMOTE" ? "Remote" : "Not specified");

  const vacancies =
    job.vacancies == null
      ? "Not specified"
      : `${job.vacancies} ${job.vacancies === 1 ? "Position" : "Positions"}`;

  const postedDate = formatDate(job.publishedAt || job.createdAt);

  const deadline = job.applicationDeadline
    ? formatDate(job.applicationDeadline)
    : "No deadline specified";

  const employmentType = formatEmploymentType(job.employmentType);

  const skills = normalizeTextList(job.skills);

  const requirements = normalizeTextList(job.requirements);

  const benefits = normalizeTextList(job.benefits);

  const education = normalizeEntries(job.education);

  const experience = normalizeEntries(job.experience);

  // ========================================
  // APPLICATION ACTION
  // ========================================

  const applyButton = (light = false) => (
    <ApplyAction
      job={job}
      state={applyState}
      light={light}
      onRetry={() => setApplicationRetry((previous) => previous + 1)}
    />
  );

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      {/* ======================================
          JOB HERO
      ====================================== */}

      <section className="relative overflow-hidden bg-[#111c38] text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[450px] rounded-full bg-indigo-500/25 blur-[100px]" />

        <div className="pointer-events-none absolute -bottom-40 left-1/4 size-[400px] rounded-full bg-blue-500/20 blur-[100px]" />

        <div className="container-main relative py-9 sm:py-14">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
          >
            <ArrowLeft size={17} />
            Back to Jobs
          </Link>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_250px] lg:items-end">
            <div className="min-w-0">
              {/* STATUS & CATEGORY */}

              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold">
                  {employmentType}
                </span>

                {job.category?.name && (
                  <span className="rounded-full bg-indigo-400/15 px-3 py-1.5 text-xs font-semibold text-indigo-200">
                    {job.category.name}
                  </span>
                )}

                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    applicationsOpen
                      ? "bg-emerald-400/15 text-emerald-300"
                      : "bg-red-400/15 text-red-300"
                  }`}
                >
                  <span
                    className={`size-2 rounded-full ${
                      applicationsOpen ? "bg-emerald-400" : "bg-red-400"
                    }`}
                  />

                  {applicationsOpen
                    ? "Applications Open"
                    : "Applications Closed"}
                </span>
              </div>

              {/* JOB TITLE */}

              <h1 className="mt-6 break-words text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                {job.title}
              </h1>

              {/* COMPANY */}

              <div className="mt-7 flex items-center gap-4">
                <CompanyLogo
                  logoUrl={company?.logoUrl}
                  companyName={companyName}
                  large
                />

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words font-bold">{companyName}</p>

                    {company?.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                        <ShieldCheck size={13} />
                        Verified
                      </span>
                    )}
                  </div>

                  {company?.industry && (
                    <p className="mt-1 text-sm text-slate-300">
                      {company.industry}
                    </p>
                  )}
                </div>
              </div>

              {/* JOB META */}

              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
                <MetaItem icon={<MapPin size={16} />} value={location} />

                <MetaItem
                  icon={<CalendarDays size={16} />}
                  value={`Posted ${postedDate}`}
                />

                <MetaItem icon={<Users size={16} />} value={vacancies} />
              </div>
            </div>

            {/* HERO APPLY BUTTON */}

            <div className="w-full">{applyButton(true)}</div>
          </div>
        </div>
      </section>

      {/* ======================================
          MAIN CONTENT
      ====================================== */}

      <div className="container-main grid gap-7 py-8 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* ====================================
            LEFT COLUMN
        ==================================== */}

        <div className="min-w-0 space-y-6">
          {/* JOB OVERVIEW */}

          <ContentCard
            icon={<BriefcaseBusiness size={21} />}
            title="Job Overview"
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <OverviewItem
                icon={<BriefcaseBusiness size={18} />}
                label="Employment Type"
                value={employmentType}
              />

              <OverviewItem
                icon={<MapPin size={18} />}
                label="Job Location"
                value={location}
              />

              <OverviewItem
                icon={<Wallet size={18} />}
                label="Salary Range"
                value={salary}
              />

              <OverviewItem
                icon={<Users size={18} />}
                label="Vacancies"
                value={vacancies}
              />

              <OverviewItem
                icon={<CalendarDays size={18} />}
                label="Application Deadline"
                value={deadline}
              />

              <OverviewItem
                icon={<Clock3 size={18} />}
                label="Posted Date"
                value={postedDate}
              />
            </div>
          </ContentCard>

          {/* JOB DESCRIPTION */}

          <ContentCard icon={<FileText size={21} />} title="Job Description">
            <p className="whitespace-pre-wrap break-words text-sm leading-8 text-slate-600">
              {job.description?.trim() || "No job description provided."}
            </p>
          </ContentCard>

          {/* EDUCATION */}

          <ContentCard
            icon={<GraduationCap size={21} />}
            title="Education Requirements"
          >
            <QualificationList entries={education} kind="education" />
          </ContentCard>

          {/* EXPERIENCE */}

          <ContentCard icon={<Award size={21} />} title="Work Experience">
            <QualificationList entries={experience} kind="experience" />
          </ContentCard>

          {/* SKILLS */}

          {skills.length > 0 && (
            <ContentCard icon={<Sparkles size={21} />} title="Required Skills">
              <div className="flex flex-wrap gap-2.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="max-w-full break-words rounded-lg border border-indigo-100 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </ContentCard>
          )}

          {/* REQUIREMENTS */}

          {requirements.length > 0 && (
            <ContentCard
              icon={<CheckCircle2 size={21} />}
              title="Job Requirements"
            >
              <BulletList items={requirements} />
            </ContentCard>
          )}

          {/* BENEFITS */}

          {benefits.length > 0 && (
            <ContentCard icon={<Award size={21} />} title="Benefits & Perks">
              <div className="grid gap-3 sm:grid-cols-2">
                {benefits.map((benefit) => (
                  <div
                    key={benefit}
                    className="flex min-w-0 items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4"
                  >
                    <CheckCircle2
                      size={17}
                      className="mt-1 shrink-0 text-emerald-600"
                    />

                    <p className="min-w-0 break-words text-sm font-medium leading-6 text-slate-700">
                      {benefit}
                    </p>
                  </div>
                ))}
              </div>
            </ContentCard>
          )}

          {/* BOTTOM APPLY SECTION */}

          {(applyState === "ready" ||
            applyState === "guest" ||
            applyState === "applied") && (
            <section className="rounded-3xl bg-gradient-to-br from-indigo-700 to-blue-600 p-7 text-white shadow-lg sm:p-9">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-2xl font-bold">
                    {applyState === "applied"
                      ? "Application Submitted"
                      : "Ready to Apply?"}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-indigo-100">
                    {applyState === "applied"
                      ? "Track the status of your application."
                      : "Submit your application for this position."}
                  </p>
                </div>

                <div className="w-full shrink-0 sm:w-auto">
                  {applyButton(true)}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* ====================================
            RIGHT SIDEBAR
        ==================================== */}

        <aside className="min-w-0 space-y-6">
          <div className="space-y-6 lg:sticky lg:top-24">
            {/* SALARY & APPLY */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                  <Wallet size={24} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">
                    Salary Range
                  </p>

                  <p className="mt-1 break-words text-2xl font-extrabold text-slate-900">
                    {salary}
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-6">
                {applyButton()}
              </div>
            </section>

            {/* EMPLOYER INFORMATION */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <SectionHeading
                icon={<Building2 size={20} />}
                title="About the Employer"
              />

              <div className="mt-6 flex items-center gap-3">
                <CompanyLogo
                  logoUrl={company?.logoUrl}
                  companyName={companyName}
                  large
                />

                <div className="min-w-0">
                  <p className="break-words font-bold text-slate-900">
                    {companyName}
                  </p>

                  {company?.verified && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600">
                      <ShieldCheck size={14} />
                      Verified Company
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 space-y-5 border-t border-slate-100 pt-5">
                <EmployerInfo
                  icon={<Building2 size={17} />}
                  label="Industry"
                  value={company?.industry || "Not specified"}
                />

                <EmployerInfo
                  icon={<Users size={17} />}
                  label="Company Size"
                  value={company?.size || "Not specified"}
                />

                <EmployerInfo
                  icon={<MapPin size={17} />}
                  label="Company Location"
                  value={company?.district || "Not specified"}
                />

                <EmployerInfo
                  icon={<ShieldCheck size={17} />}
                  label="Verification"
                  value={
                    company?.verified ? "Verified Company" : "Not verified"
                  }
                />

                {companyWebsite && (
                  <div className="flex items-start gap-3">
                    <Globe
                      size={17}
                      className="mt-0.5 shrink-0 text-slate-400"
                    />

                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">Website</p>

                      <a
                        href={companyWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline"
                      >
                        Visit Website
                        <ExternalLink size={13} />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* APPLICATION DEADLINE */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <div
                  className={`rounded-xl p-3 ${
                    applicationsOpen
                      ? "bg-amber-50 text-amber-600"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  <Clock3 size={22} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">
                    Application Deadline
                  </p>

                  <p className="mt-1 font-bold text-slate-900">{deadline}</p>

                  <p
                    className={`mt-2 text-xs font-medium leading-5 ${
                      applicationsOpen ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {applicationsOpen
                      ? "Applications are currently open."
                      : "Applications are currently closed."}
                  </p>
                </div>
              </div>
            </section>

            {/* SAFETY NOTICE */}

            <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
              <div className="flex items-center gap-2 font-semibold text-amber-800">
                <ShieldCheck size={19} />
                Apply Safely
              </div>

              <p className="mt-2 text-xs leading-6 text-amber-700">
                Never pay money to apply for a job. Do not share your passwords
                or OTP with anyone.
              </p>
            </div>

            <Link
              href="/jobs"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
            >
              <ArrowLeft size={16} />
              Explore More Jobs
            </Link>
          </div>
        </aside>
      </div>

      {/* ======================================
          RELATED JOBS
      ====================================== */}

      <RelatedJobs
        key={`${job.id}-${job.category?.slug ?? ""}`}
        jobId={job.id}
        category={job.category?.slug}
      />
    </div>
  );
}

// ==========================================
// APPLY ACTION
// ==========================================

function ApplyAction({
  job,
  state,
  light = false,
  onRetry,
}: {
  job: Job;
  state: ApplyState;
  light?: boolean;
  onRetry: () => void;
}) {
  const applyUrl = `/jobs/${encodeURIComponent(job.id)}/apply`;

  const baseClass =
    "flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-center text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

  const activeClass = light
    ? "bg-white text-indigo-700 hover:bg-indigo-50"
    : "bg-indigo-600 text-white hover:bg-indigo-700";

  const disabledClass = light
    ? "bg-white/15 text-white"
    : "bg-slate-100 text-slate-500";

  // Already applied.

  if (state === "applied") {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
          <CheckCircle2 size={18} />
          Already Applied
        </div>

        <Link
          href="/dashboard/employee/applications"
          className={`${baseClass} ${activeClass}`}
        >
          View My Applications
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  // Guest or eligible employee.

  if (state === "ready" || state === "guest") {
    return (
      <Link
        href={
          state === "guest"
            ? `/login?redirect=${encodeURIComponent(applyUrl)}`
            : applyUrl
        }
        onClick={(event) => {
          // Recheck deadline immediately before navigation.
          if (!canApplyForJob(job.status, job.applicationDeadline)) {
            event.preventDefault();

            toast.error("This job is not accepting applications.");
          }
        }}
        className={`${baseClass} ${activeClass}`}
      >
        {state === "guest" ? "Login to Apply" : "Apply Now"}

        <ArrowRight size={17} />
      </Link>
    );
  }

  // Application verification failed.

  if (state === "error") {
    return (
      <div>
        <button
          type="button"
          onClick={onRetry}
          className={`${baseClass} ${activeClass}`}
        >
          <RefreshCw size={16} />
          Retry Application Check
        </button>

        <p
          role="status"
          className={`mt-2 text-center text-xs leading-5 ${
            light ? "text-white/90" : "text-red-600"
          }`}
        >
          Unable to verify your application status.
        </p>
      </div>
    );
  }

  // Disabled states.

  const label =
    state === "checking"
      ? "Checking Application..."
      : state === "restricted"
        ? "Employee Account Required"
        : "Applications Closed";

  return (
    <button
      type="button"
      disabled
      aria-busy={state === "checking"}
      className={`${baseClass} ${disabledClass} cursor-not-allowed`}
    >
      {state === "checking" && (
        <Loader2 size={17} className="shrink-0 animate-spin" />
      )}

      {state === "closed" && <XCircle size={17} className="shrink-0" />}

      {label}
    </button>
  );
}

// ==========================================
// COMPANY LOGO
// ==========================================

function CompanyLogo({
  logoUrl,
  companyName,
  large = false,
}: {
  logoUrl?: string | null;
  companyName: string;
  large?: boolean;
}) {
  const url = getCompanyLogoUrl(logoUrl);

  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const size = large ? "size-16" : "size-12";

  if (!url || failedUrl === url) {
    return (
      <div
        aria-label={companyName}
        className={`flex ${size} shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-blue-100 text-xl font-extrabold text-indigo-600`}
      >
        {companyName.trim().charAt(0).toUpperCase() || "C"}
      </div>
    );
  }

  return (
    <div
      className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={`${companyName} logo`}
        onError={() => setFailedUrl(url)}
        className="size-full object-contain"
      />
    </div>
  );
}

// ==========================================
// SECTION HEADING
// ==========================================

function SectionHeading({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        {icon}
      </div>

      <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">
        {title}
      </h2>
    </div>
  );
}

// ==========================================
// CONTENT CARD
// ==========================================

function ContentCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <SectionHeading icon={icon} title={title} />

      <div className="mt-6 border-t border-slate-100 pt-6">{children}</div>
    </section>
  );
}

// ==========================================
// OVERVIEW ITEM
// ==========================================

function OverviewItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="shrink-0 rounded-xl bg-slate-100 p-2.5 text-indigo-600">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>

        <p className="mt-1 break-words text-sm font-bold leading-6 text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// META ITEM
// ==========================================

function MetaItem({ icon, value }: { icon: ReactNode; value: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      {icon}
      {value}
    </span>
  );
}

// ==========================================
// EMPLOYER INFO
// ==========================================

function EmployerInfo({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 text-slate-400">{icon}</span>

      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>

        <p className="mt-1 break-words text-sm font-semibold text-slate-700">
          {value}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// BULLET LIST
// ==========================================

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <CheckCircle2 size={18} className="mt-1 shrink-0 text-emerald-600" />

          <span className="min-w-0 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ==========================================
// QUALIFICATION LIST
// ==========================================

// Supports:
// 1. Legacy string arrays
// 2. Structured education JSON
// 3. Structured experience JSON

function QualificationList({
  entries,
  kind,
}: {
  entries: QualificationEntry[];
  kind: "education" | "experience";
}) {
  if (!entries.length) {
    return (
      <p className="text-sm text-slate-500">
        {kind === "education"
          ? "No specific educational qualifications listed."
          : "No specific work experience listed."}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {entries.map((entry, index) => {
        // Legacy string entry.

        if (typeof entry === "string") {
          return (
            <div
              key={index}
              className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700"
            >
              {entry}
            </div>
          );
        }

        // Structured JSON entry.

        const isEducation = kind === "education";

        const title = isEducation
          ? readText(entry.degree)
          : readText(entry.jobTitle ?? entry.position);

        const organization = isEducation
          ? readText(entry.institution)
          : readText(entry.companyName ?? entry.company);

        const fieldOfStudy = readText(entry.fieldOfStudy ?? entry.department);

        const passingYear = readText(entry.passingYear ?? entry.endYear);

        const employmentType = readText(entry.employmentType);

        const description = readText(entry.description);

        const startDate = readText(entry.startDate);

        const endDate = readText(entry.endDate);

        const period = [
          startDate ? formatDate(startDate) : "",
          entry.currentlyWorking === true
            ? "Present"
            : endDate
              ? formatDate(endDate)
              : "",
        ]
          .filter(Boolean)
          .join(" – ");

        return (
          <article
            key={index}
            className="min-w-0 rounded-xl border border-slate-200 p-4 sm:p-5"
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 rounded-xl bg-indigo-50 p-3 text-indigo-600">
                {isEducation ? (
                  <GraduationCap size={20} />
                ) : (
                  <BriefcaseBusiness size={20} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="break-words text-sm font-bold text-slate-900">
                  {title || (isEducation ? "Qualification" : "Experience")}
                </h3>

                {organization && (
                  <p className="mt-1 break-words text-sm text-slate-600">
                    {organization}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                  {isEducation && fieldOfStudy && <span>{fieldOfStudy}</span>}

                  {isEducation && passingYear && (
                    <span>Passing Year: {passingYear}</span>
                  )}

                  {!isEducation && employmentType && (
                    <span>{employmentType.replaceAll("_", " ")}</span>
                  )}

                  {!isEducation && period && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={13} />
                      {period}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {description && (
              <p className="mt-4 whitespace-pre-wrap break-words border-t border-slate-100 pt-4 text-sm leading-6 text-slate-600">
                {description}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}

// ==========================================
// RELATED JOBS
// ==========================================

function RelatedJobs({
  jobId,
  category,
}: {
  jobId: string;
  category?: string;
}) {
  const [jobs, setJobs] = useState<Job[]>([]);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRelatedJobs() {
      try {
        const result = await jobApi.getJobs(
          {
            category: category || undefined,
            page: 1,
            limit: 6,
          },
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        const relatedJobs = result.items
          .filter(
            (job) =>
              job.id !== jobId &&
              canApplyForJob(job.status, job.applicationDeadline),
          )
          .slice(0, 3);

        setJobs(relatedJobs);
      } catch {
        if (!controller.signal.aborted) {
          setJobs([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchRelatedJobs();

    return () => {
      controller.abort();
    };
  }, [jobId, category]);

  if (!loading && jobs.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-slate-200 bg-white py-12">
      <div className="container-main">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Related Jobs
          </h2>

          <Link
            href={
              category
                ? `/jobs?category=${encodeURIComponent(category)}`
                : "/jobs"
            }
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View All Jobs
            <ArrowRight size={17} />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }, (_, index) => (
                <div
                  key={index}
                  className="h-56 animate-pulse rounded-2xl bg-slate-100"
                />
              ))
            : jobs.map((job) => <RelatedJobCard key={job.id} job={job} />)}
        </div>
      </div>
    </section>
  );
}

// ==========================================
// RELATED JOB CARD
// ==========================================

function RelatedJobCard({ job }: { job: Job }) {
  const companyName = job.company?.name || job.client?.name || "Employer";

  return (
    <article className="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-md">
      <div className="flex items-start gap-3">
        <CompanyLogo logoUrl={job.company?.logoUrl} companyName={companyName} />

        <div className="min-w-0">
          <Link
            href={`/jobs/${encodeURIComponent(job.id)}`}
            className="line-clamp-2 font-bold leading-6 text-slate-900 hover:text-indigo-600"
          >
            {job.title}
          </Link>

          <p className="mt-1 truncate text-xs text-slate-500">{companyName}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700">
          {formatEmploymentType(job.employmentType)}
        </span>

        {job.district && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600">
            <MapPin size={13} />
            {job.district}
          </span>
        )}
      </div>

      <p className="mt-5 font-bold text-slate-900">
        {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency)}
      </p>

      <div className="flex-1" />

      <Link
        href={`/jobs/${encodeURIComponent(job.id)}`}
        className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
      >
        View Job Details
        <ArrowRight
          size={17}
          className="transition-transform group-hover:translate-x-1"
        />
      </Link>
    </article>
  );
}

// ==========================================
// LOADING SKELETON
// ==========================================

function JobDetailsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading job details"
      className="min-h-screen animate-pulse bg-slate-50"
    >
      <div className="bg-[#111c38]">
        <div className="container-main space-y-5 py-14">
          <div className="h-4 w-28 rounded bg-white/15" />

          <div className="h-5 w-48 rounded bg-white/15" />

          <div className="h-11 w-full max-w-xl rounded-xl bg-white/15" />

          <div className="flex items-center gap-4">
            <div className="size-16 rounded-2xl bg-white/15" />

            <div className="space-y-3">
              <div className="h-4 w-36 rounded bg-white/15" />

              <div className="h-3 w-24 rounded bg-white/15" />
            </div>
          </div>
        </div>
      </div>

      <div className="container-main grid gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_350px]">
        <div className="space-y-6">
          <div className="h-64 rounded-2xl border border-slate-200 bg-white" />

          <div className="h-72 rounded-2xl border border-slate-200 bg-white" />

          <div className="h-40 rounded-2xl border border-slate-200 bg-white" />
        </div>

        <div className="space-y-6">
          <div className="h-48 rounded-2xl border border-slate-200 bg-white" />

          <div className="h-80 rounded-2xl border border-slate-200 bg-white" />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// ERROR STATE
// ==========================================

function PageError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex min-h-[65vh] items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
          <AlertCircle size={30} />
        </div>

        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          Job Unavailable
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">{message}</p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          )}

          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft size={16} />
            Browse Jobs
          </Link>
        </div>
      </section>
    </div>
  );
}
