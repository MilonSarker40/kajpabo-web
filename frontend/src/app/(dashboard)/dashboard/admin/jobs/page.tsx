"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock3,
  Eye,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAdminStore } from "@/modules/admin/admin.store";
import type { PendingJob, ReviewDecision } from "@/modules/admin/admin.types";
import {
  formatEmploymentType,
  formatJobDate,
  formatJobLocation,
  formatJobVacancies,
  formatJobWorkMode,
  formatSalary,
  getEmploymentTypeStyle,
  normalizeJobEmploymentTypes,
  normalizeJobTextList,
  parseEmploymentType,
  parseJobEmploymentType,
  parseJobWorkMode,
} from "@/modules/jobs/job.constants";
import {
  normalizeJobEducation,
  normalizeJobExperience,
} from "@/modules/jobs/job-qualifications";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const secondary =
  button + " border border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
const primary = button + " bg-indigo-600 text-white hover:bg-indigo-700";
const approve = button + " bg-emerald-600 text-white hover:bg-emerald-700";
const reject =
  button + " border border-red-200 bg-white text-red-700 hover:bg-red-50";

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asSalary(value: unknown): number | string | null {
  return typeof value === "number" || typeof value === "string" ? value : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function getJobInfo(job: PendingJob) {
  const types = normalizeJobEmploymentTypes(job.employmentTypes);
  const legacy = parseJobEmploymentType(job.employmentType);
  const employmentTypes = types.length ? types : legacy ? [legacy] : [];
  const workMode =
    parseJobWorkMode(job.workMode) ??
    (parseEmploymentType(job.employmentType) === "REMOTE" ? "REMOTE" : null);
  const selectedCompany = asRecord(job.company);
  const companyName = asText(selectedCompany?.name);
  const clientCompany = asText(job.client?.company?.name);
  return {
    employmentTypes,
    workMode: formatJobWorkMode(workMode),
    location: formatJobLocation(
      asText(job.district),
      parseEmploymentType(job.employmentType),
      workMode,
    ),
    salary: formatSalary(
      asSalary(job.salaryMin),
      asSalary(job.salaryMax),
      asText(job.salaryCurrency) || "BDT",
    ),
    vacancies: formatJobVacancies(
      typeof job.vacancies === "number" ? job.vacancies : null,
    ),
    company: companyName || clientCompany || "Not specified",
    companyLabel: companyName ? "Posting company" : "Client company",
    category: job.category?.name || "Not specified",
    submitted: formatJobDate(job.createdAt),
    deadline: formatJobDate(asText(job.applicationDeadline)),
    education: normalizeJobEducation(job.education),
    experience: normalizeJobExperience(job.experience),
    skills: normalizeJobTextList(job.skills),
    requirements: normalizeJobTextList(job.requirements),
    benefits: normalizeJobTextList(job.benefits),
  };
}

function EmploymentTypes({
  types,
}: {
  types: ReturnType<typeof getJobInfo>["employmentTypes"];
}) {
  if (!types.length)
    return <span className="text-sm text-slate-500">Not specified</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {types.map((type) => (
        <span
          key={type}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold ${getEmploymentTypeStyle(type)}`}
        >
          {formatEmploymentType(type)}
        </span>
      ))}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 p-3.5">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1.5 break-words text-sm font-semibold text-slate-800">
        {value}
      </dd>
    </div>
  );
}

function DetailList({
  title,
  items,
  chips = false,
}: {
  title: string;
  items: string[];
  chips?: boolean;
}) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {!items.length ? (
        <p className="text-sm text-slate-500">Not specified</p>
      ) : chips ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((item, index) => (
            <li
              key={index}
              className="max-w-full break-words rounded-lg bg-indigo-50 px-3 py-1.5 text-sm text-indigo-700"
            >
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-600 marker:text-indigo-400">
          {items.map((item, index) => (
            <li key={index} className="whitespace-pre-wrap break-words">
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function JobModerationCard({
  job,
  onView,
  disabled,
}: {
  job: PendingJob;
  onView: () => void;
  disabled: boolean;
}) {
  const info = getJobInfo(job);
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Building2 size={23} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-lg font-bold text-slate-900">
            {job.title}
          </h2>
          <p className="mt-1 break-words text-sm text-slate-500">
            {info.company === "Not specified"
              ? job.client?.name || "Client"
              : info.company}{" "}
            · {info.category}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
          <Clock3 size={13} /> Pending
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <EmploymentTypes types={info.employmentTypes} />
        {info.workMode !== "Not specified" && (
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {info.workMode}
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 sm:grid-cols-3">
        <span className="flex min-w-0 items-center gap-2 break-words">
          <MapPin size={16} className="shrink-0 text-indigo-500" />
          {info.location}
        </span>
        <span className="flex min-w-0 items-center gap-2 break-words">
          <Users size={16} className="shrink-0 text-indigo-500" />
          {info.vacancies}
        </span>
        <span className="flex items-center gap-2 font-semibold text-slate-800">
          <BriefcaseBusiness size={16} className="shrink-0 text-indigo-500" />
          {info.salary}
        </span>
      </div>
      <p className="mt-4 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
        {job.description || "No job description provided."}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarDays size={15} /> Created {info.submitted}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={onView}
          className={primary}
        >
          <Eye size={16} /> Review job
        </button>
      </div>
    </article>
  );
}

export default function AdminJobsPage() {
  const jobs = useAdminStore((state) => state.pendingJobs);
  const loading = useAdminStore((state) => state.loading);
  const updating = useAdminStore((state) => state.updating);
  const fetchPendingJobs = useAdminStore((state) => state.fetchPendingJobs);
  const reviewJob = useAdminStore((state) => state.reviewJob);

  const [search, setSearch] = useState("");
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState<PendingJob | null>(null);
  const [decision, setDecision] = useState<ReviewDecision | null>(null);
  const [reason, setReason] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [isReviewing, setIsReviewing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const confirmationRef = useRef<HTMLElement>(null);
  const lock = useRef(false);

  useEffect(() => {
    let active = true;
    void fetchPendingJobs().catch(() => {
      if (active)
        setLoadError("Failed to load pending jobs. Please try again.");
    });
    return () => {
      active = false;
    };
  }, [fetchPendingJobs]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selected && !dialog.open) dialog.showModal();
    else if (!selected && dialog.open) dialog.close();
  }, [selected]);

  useEffect(() => {
    if (!decision) return;
    confirmationRef.current?.scrollIntoView({ block: "nearest" });
    if (decision === "REJECT")
      reasonRef.current?.focus({ preventScroll: true });
    else confirmationRef.current?.focus({ preventScroll: true });
  }, [decision]);

  const busy = loading || updating || isReviewing;
  const query = search.trim().toLowerCase();
  const filteredJobs = jobs.filter((job) => {
    const info = getJobInfo(job);
    return [
      job.title,
      job.client?.name,
      info.company,
      info.category,
      info.location,
    ].some((value) => value?.toLowerCase().includes(query));
  });
  const details = selected ? getJobInfo(selected) : null;

  async function refresh() {
    if (busy || lock.current) return;
    setLoadError("");
    try {
      await fetchPendingJobs();
    } catch {
      setLoadError("Failed to load pending jobs. Please try again.");
    }
  }

  function openReview(job: PendingJob) {
    if (busy || lock.current) return;
    setDecision(null);
    setReason("");
    setReviewError("");
    setSelected(job);
  }

  function closeReview() {
    if (lock.current) return;
    setSelected(null);
    setDecision(null);
    setReason("");
    setReviewError("");
  }

  function chooseDecision(value: ReviewDecision) {
    setDecision(value);
    setReason("");
    setReviewError("");
  }

  async function submitReview() {
    if (!selected || !decision || busy || lock.current) return;
    const trimmedReason = reason.trim();
    if (
      decision === "REJECT" &&
      (trimmedReason.length < 3 || trimmedReason.length > 1000)
    ) {
      setReviewError("Enter a rejection reason of 3–1000 characters.");
      return;
    }
    lock.current = true;
    setIsReviewing(true);
    setReviewError("");
    try {
      await reviewJob(
        selected.id,
        decision === "REJECT"
          ? { decision, reason: trimmedReason }
          : { decision },
      );
      toast.success(
        decision === "APPROVE"
          ? "Job approved successfully"
          : "Job rejected successfully",
      );
      setSelected(null);
      setDecision(null);
      setReason("");
    } catch {
      const message =
        useAdminStore.getState().error ||
        "Could not update this job. Please try again.";
      setReviewError(message);
      toast.error(message);
    } finally {
      lock.current = false;
      setIsReviewing(false);
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white">
            <ClipboardCheck size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Job Moderation
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review job postings before publication.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={busy}
          className={secondary}
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
          Refresh
        </button>
      </header>
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-amber-50 p-3 text-amber-600">
            <Clock3 size={22} />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500">Pending review</p>
            <p className="text-2xl font-bold text-slate-900">
              {loading && !jobs.length ? "—" : jobs.length}
            </p>
          </div>
        </div>
        <div className="flex h-11 w-full items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 sm:max-w-sm">
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            type="search"
            aria-label="Search pending jobs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, company or category..."
            className="w-full min-w-0 bg-transparent text-sm outline-none"
          />
        </div>
      </div>
      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />
          <span>
            {loadError}
            {jobs.length > 0 && " Previously loaded jobs are shown below."}
          </span>
        </div>
      )}
      {loading ? (
        <div
          role="status"
          className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500"
        >
          <Loader2 className="mx-auto mb-3 animate-spin text-indigo-600" />
          Loading pending jobs...
        </div>
      ) : !filteredJobs.length ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <ClipboardCheck size={36} className="mx-auto text-slate-300" />
          <h2 className="mt-3 font-semibold text-slate-900">
            {loadError
              ? "Unable to load jobs"
              : query
                ? "No matching jobs"
                : "You're all caught up"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {loadError
              ? "Refresh to try again."
              : query
                ? "Try another search term."
                : "New job submissions will appear here."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 2xl:grid-cols-2">
          {filteredJobs.map((job) => (
            <JobModerationCard
              key={job.id}
              job={job}
              disabled={busy || !!loadError}
              onView={() => openReview(job)}
            />
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="job-review-title"
        onCancel={(event) => {
          event.preventDefault();
          closeReview();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55"
      >
        {selected && details && (
          <div className="flex max-h-[90dvh] flex-col">
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6">
              <div className="min-w-0">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  Job review
                </p>
                <h2
                  id="job-review-title"
                  className="break-words text-xl font-bold sm:text-2xl"
                >
                  {selected.title}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {details.category} · Created {details.submitted}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close review"
                disabled={isReviewing}
                onClick={closeReview}
                className={secondary + " !px-2.5"}
              >
                <X size={20} />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Detail label={details.companyLabel} value={details.company} />
                <Detail
                  label="Posted by"
                  value={selected.client?.name || "Not specified"}
                />
                <Detail
                  label="Client email"
                  value={selected.client?.email || "Not specified"}
                />
                <Detail
                  label="Employment types"
                  value={<EmploymentTypes types={details.employmentTypes} />}
                />
                <Detail label="Work mode" value={details.workMode} />
                <Detail label="Location" value={details.location} />
                <Detail label="Salary" value={details.salary} />
                <Detail label="Vacancies" value={details.vacancies} />
                <Detail label="Application deadline" value={details.deadline} />
              </dl>
              <section>
                <h3 className="font-semibold text-slate-900">
                  Job description
                </h3>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                  {selected.description || "No description provided."}
                </p>
              </section>
              <div className="grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <DetailList
                  title="Educational qualifications"
                  items={details.education}
                />
                <DetailList
                  title="Work experience"
                  items={details.experience}
                />
                <DetailList
                  title="Job requirements"
                  items={details.requirements}
                />
                <DetailList
                  title="Employee benefits"
                  items={details.benefits}
                />
              </div>
              <DetailList
                title="Required skills"
                items={details.skills}
                chips
              />
              {decision && (
                <section
                  ref={confirmationRef}
                  tabIndex={-1}
                  aria-label="Confirm review decision"
                  className={`space-y-3 rounded-xl border p-4 ${decision === "APPROVE" ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}
                >
                  <h3 className="font-semibold">
                    {decision === "APPROVE"
                      ? "Confirm approval"
                      : "Confirm rejection"}
                  </h3>
                  {decision === "APPROVE" ? (
                    <p className="text-sm text-slate-700">
                      Approve this job for publication on the marketplace?
                    </p>
                  ) : (
                    <div>
                      <label
                        htmlFor="job-rejection-reason"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Rejection reason <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        ref={reasonRef}
                        id="job-rejection-reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        disabled={isReviewing}
                        maxLength={1000}
                        rows={4}
                        placeholder="Explain what the client should correct before resubmitting..."
                        className="mt-2 w-full resize-y rounded-xl border border-red-200 bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-red-200"
                      />
                      <p className="mt-1 text-right text-xs text-slate-500">
                        {reason.length}/1000 characters
                      </p>
                    </div>
                  )}
                  {reviewError && (
                    <p
                      role="alert"
                      className="text-sm font-medium text-red-700"
                    >
                      {reviewError}
                    </p>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={isReviewing}
                      className={secondary}
                      onClick={() => {
                        setDecision(null);
                        setReviewError("");
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={
                        busy ||
                        (decision === "REJECT" && reason.trim().length < 3)
                      }
                      className={
                        decision === "APPROVE"
                          ? approve
                          : button + " bg-red-600 text-white hover:bg-red-700"
                      }
                      onClick={() => void submitReview()}
                    >
                      {isReviewing && (
                        <Loader2 size={16} className="animate-spin" />
                      )}
                      {isReviewing
                        ? "Saving..."
                        : decision === "APPROVE"
                          ? "Confirm approval"
                          : "Confirm rejection"}
                    </button>
                  </div>
                </section>
              )}
            </div>
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white p-4 sm:px-6">
              <button
                type="button"
                disabled={isReviewing}
                className={secondary}
                onClick={closeReview}
              >
                Close
              </button>
              {!decision && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    className={reject}
                    onClick={() => chooseDecision("REJECT")}
                  >
                    <X size={16} /> Reject
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className={approve}
                    onClick={() => chooseDecision("APPROVE")}
                  >
                    <Check size={16} /> Approve
                  </button>
                </>
              )}
            </footer>
          </div>
        )}
      </dialog>
    </section>
  );
}
