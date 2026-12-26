"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  BriefcaseBusiness,
  CalendarDays,
  Building2,
  Users,
  ArrowRight,
  Clock3,
  BadgeCheck,
  Wallet,
  CircleCheck,
  CircleX,
} from "lucide-react";
import type { Job } from "@/modules/jobs/job.types";
import {
  formatEmploymentType,
  formatSalary,
  formatJobDate,
  getEmploymentTypeStyle,
  getJobEmploymentTypes,
  getJobWorkMode,
  formatJobWorkMode,
  formatJobLocation,
  isApplicationDeadlinePassed,
} from "@/modules/jobs/job.constants";
// ==========================================
// COMPONENT PROPS
// ==========================================
interface JobCardProps {
  job: Job;
}
// ==========================================
// CONFIGURATION
// ==========================================
const MAX_VISIBLE_SKILLS = 4;
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const BACKEND_URL = API_URL.replace(/\/api\/v1\/?$/i, "").replace(/\/+$/, "");
// ==========================================
// GET COMPANY LOGO URL
// ==========================================
function getCompanyLogoUrl(fileUrl?: string | null): string | null {
  if (!fileUrl?.trim()) {
    return null;
  }
  const value = fileUrl.trim();
  try {
    // Reject protocol-relative URLs.
    if (value.startsWith("//")) {
      return null;
    }
    // Resolve absolute or relative URLs.
    const url = new URL(value, `${BACKEND_URL}/`);
    // Only allow HTTP and HTTPS image URLs.
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}
// ==========================================
// GET COMPANY LOGO
// ==========================================
function getCompanyLogo(job: Job): string | null {
  const company = job.company;
  if (!company) {
    return null;
  }
  // Check the logoUrl property without
  // assuming every API response includes it.
  if ("logoUrl" in company && typeof company.logoUrl === "string") {
    return getCompanyLogoUrl(company.logoUrl);
  }
  return null;
}
// ==========================================
// GET JOB POSTED DATE
// ==========================================
function getPostedDate(job: Job): string {
  // Prefer publishedAt when available.
  if (
    "publishedAt" in job &&
    typeof job.publishedAt === "string" &&
    !Number.isNaN(new Date(job.publishedAt).getTime())
  ) {
    return formatJobDate(job.publishedAt);
  }
  return formatJobDate(job.createdAt);
}
// ==========================================
// NORMALIZE REQUIRED SKILLS
// ==========================================
function getRequiredSkills(skills?: string[] | null): string[] {
  if (!Array.isArray(skills)) {
    return [];
  }
  const uniqueSkills = new Map<string, string>();
  for (const skill of skills) {
    if (typeof skill !== "string") {
      continue;
    }
    const normalized = skill.trim();
    if (!normalized) {
      continue;
    }
    const key = normalized.toLowerCase();
    if (!uniqueSkills.has(key)) {
      uniqueSkills.set(key, normalized);
    }
  }
  return Array.from(uniqueSkills.values());
}
// ==========================================
// COMPANY LOGO PROPS
// ==========================================
interface CompanyLogoProps {
  logoUrl: string | null;
}
// ==========================================
// COMPANY LOGO COMPONENT
// ==========================================
function CompanyLogo({ logoUrl }: CompanyLogoProps) {
  const [imageError, setImageError] = useState(false);
  const showLogo = Boolean(logoUrl && !imageError);
  return (
    <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 sm:size-16">
      {showLogo && logoUrl ? (
        // Backend image URLs can use different
        // domains, depending on the deployment.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt=""
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          onError={() => setImageError(true)}
          className="h-full w-full object-contain p-2"
        />
      ) : (
        <Building2
          size={28}
          strokeWidth={1.7}
          aria-hidden="true"
          className="text-blue-500"
        />
      )}
    </div>
  );
}
// ==========================================
// JOB CARD
// ==========================================
export default function JobCard({ job }: JobCardProps) {
  // ========================================
  // COMPANY INFORMATION
  // ========================================
  const companyName =
    job.company?.name?.trim() || job.client?.name?.trim() || "Company";
  const companyLogo = getCompanyLogo(job);
  const isVerified = job.company?.verified === true;
  // ========================================
  // CATEGORY INFORMATION
  // ========================================
  const categoryName = job.category?.name || "General";
  // ========================================
  // EMPLOYMENT TYPE
  // ========================================
  const employmentTypes = getJobEmploymentTypes(job);
  const workMode = getJobWorkMode(job);

  // ========================================
  // VACANCIES
  // ========================================
  const vacancies =
    typeof job.vacancies === "number" &&
    Number.isSafeInteger(job.vacancies) &&
    job.vacancies >= 0
      ? job.vacancies
      : null;
  const vacancyLabel =
    vacancies === null
      ? "Not specified"
      : `${vacancies.toLocaleString("en-BD")} ${
          vacancies === 1 ? "Position" : "Positions"
        }`;
  // ========================================
  // JOB LOCATION
  // ========================================
  const location = formatJobLocation(
    job.district,
    job.employmentType,
    workMode,
  );

  // ========================================
  // REQUIRED SKILLS
  // ========================================
  const skills = useMemo(() => getRequiredSkills(job.skills), [job.skills]);
  const visibleSkills = skills.slice(0, MAX_VISIBLE_SKILLS);
  const remainingSkills = skills.length - visibleSkills.length;
  // ========================================
  // JOB DATES
  // ========================================
  const postedDate = getPostedDate(job);
  const deadlinePassed = isApplicationDeadlinePassed(job.applicationDeadline);
  const deadlineLabel = job.applicationDeadline
    ? formatJobDate(job.applicationDeadline)
    : "No deadline";
  // ========================================
  // APPLICATION STATUS
  // ========================================
  const isApplicationOpen = job.status === "PUBLISHED" && !deadlinePassed;
  // ========================================
  // SALARY INFORMATION
  // ========================================
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  // ========================================
  // JOB DETAILS URL
  // ========================================
  const detailsUrl = `/jobs/${encodeURIComponent(job.id)}`;
  // ========================================
  // RENDER
  // ========================================
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:border-blue-300 hover:shadow-[0_12px_35px_rgba(15,23,42,0.07)] sm:p-6">
      {/* =====================================
          JOB CARD HEADER
      ===================================== */}
      <div className="flex items-start gap-3 sm:gap-4">
        {/* COMPANY LOGO */}
        <CompanyLogo key={companyLogo ?? "fallback"} logoUrl={companyLogo} />
        {/* JOB TITLE & COMPANY */}
        <div className="min-w-0 flex-1">
          <h3>
            <Link
              href={detailsUrl}
              className="line-clamp-2 break-words text-lg font-bold leading-6 text-slate-900 transition-colors hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {job.title}
            </Link>
          </h3>
          {/* COMPANY NAME */}
          <div className="mt-1.5 flex min-w-0 items-center gap-1.5">
            <p
              title={companyName}
              className="truncate text-sm font-medium text-slate-600"
            >
              {companyName}
            </p>
            {/* VERIFIED COMPANY */}
            {isVerified && (
              <span
                title="Verified company"
                aria-label="Verified company"
                className="inline-flex shrink-0 text-emerald-600"
              >
                <BadgeCheck size={18} strokeWidth={2} aria-hidden="true" />
              </span>
            )}
          </div>
          {/* POSTED DATE */}
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
            <Clock3 size={13} aria-hidden="true" className="shrink-0" />
            Posted {postedDate}
          </p>
        </div>
      </div>
      {/* =====================================
          JOB TYPE AND CATEGORY
      ===================================== */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {employmentTypes.map((type) => (
          <span
            key={type}
            className={`inline-flex max-w-full items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold ${getEmploymentTypeStyle(type)}`}
          >
            {formatEmploymentType(type)}
          </span>
        ))}
        {workMode && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700">
            <MapPin size={13} aria-hidden="true" />
            {formatJobWorkMode(workMode)}
          </span>
        )}
        {/* CATEGORY */}
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600">
          <BriefcaseBusiness
            size={13}
            aria-hidden="true"
            className="shrink-0"
          />
          <span className="break-words">{categoryName}</span>
        </span>
      </div>
      {/* =====================================
          JOB DESCRIPTION
      ===================================== */}
      {job.description?.trim() && (
        <p className="mt-4 line-clamp-2 break-words text-sm leading-6 text-slate-500">
          {job.description}
        </p>
      )}
      {/* =====================================
          JOB INFORMATION GRID
      ===================================== */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        {/* LOCATION */}
        <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin size={15} aria-hidden="true" className="shrink-0" />
            Location
          </div>
          <p className="mt-2 break-words text-sm font-semibold leading-5 text-slate-800">
            {location}
          </p>
        </div>
        {/* VACANCIES */}
        <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Users size={15} aria-hidden="true" className="shrink-0" />
            Vacancies
          </div>
          <p className="mt-2 break-words text-sm font-semibold leading-5 text-slate-800">
            {vacancyLabel}
          </p>
        </div>
      </div>
      {/* =====================================
          REQUIRED SKILLS
      ===================================== */}
      {visibleSkills.length > 0 && (
        <section className="mt-5">
          <h4 className="mb-2.5 text-xs font-semibold text-slate-500">
            Required Skills
          </h4>
          <div className="flex flex-wrap gap-2">
            {visibleSkills.map((skill) => (
              <span
                key={skill.toLowerCase()}
                className="max-w-full break-words rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600"
              >
                {skill}
              </span>
            ))}
            {/* REMAINING SKILLS */}
            {remainingSkills > 0 && (
              <span
                title={skills.slice(MAX_VISIBLE_SKILLS).join(", ")}
                className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700"
              >
                +{remainingSkills} more
              </span>
            )}
          </div>
        </section>
      )}
      {/* =====================================
          EQUAL HEIGHT CARD SPACER
      ===================================== */}
      <div className="flex-1" />
      {/* =====================================
          SALARY RANGE
      ===================================== */}
      <section className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Wallet size={16} aria-hidden="true" className="text-blue-600" />
          Salary Range
        </div>
        <p className="mt-2 break-words text-lg font-bold tracking-tight text-blue-900">
          {salary}
        </p>
      </section>
      {/* =====================================
          JOB CARD FOOTER
      ===================================== */}
      <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
        {/* DEADLINE & APPLICATION STATUS */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3">
          {/* APPLICATION DEADLINE */}
          <span
            className={`
              inline-flex max-w-full
              items-center gap-1.5 text-xs
              ${
                deadlinePassed ? "font-semibold text-red-600" : "text-slate-500"
              }
            `}
          >
            <CalendarDays size={15} aria-hidden="true" className="shrink-0" />
            <span className="break-words">
              {job.applicationDeadline
                ? `Deadline: ${deadlineLabel}`
                : deadlineLabel}
            </span>
          </span>
          {/* APPLICATION STATUS */}
          {isApplicationOpen ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">
              <CircleCheck size={13} aria-hidden="true" />
              Open
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-600">
              <CircleX size={13} aria-hidden="true" />
              Closed
            </span>
          )}
        </div>
        {/* ===================================
            VIEW DETAILS BUTTON
        =================================== */}
        <Link
          href={detailsUrl}
          aria-label={`View details for ${job.title}`}
          className="
            inline-flex h-11 w-full
            items-center justify-center gap-2
            rounded-xl bg-blue-600
            px-5 text-sm font-semibold text-white
            shadow-sm transition-all duration-200
            hover:bg-blue-700 hover:shadow-md
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-blue-500
            focus-visible:ring-offset-2
          "
        >
          View Details
          <ArrowRight
            size={17}
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-1"
          />
        </Link>
      </div>
    </article>
  );
}
