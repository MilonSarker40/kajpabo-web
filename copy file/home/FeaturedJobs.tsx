"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  MapPin,
  Clock,
  BriefcaseBusiness,
  ArrowRight,
  Building2,
  Wallet,
  Sparkles,
  CheckCircle2,
  Layers3,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

interface Company {
  id: string;
  name: string;
  logoUrl?: string | null;
  website?: string | null;
  industry?: string | null;
  size?: string | null;
  district?: string | null;
  verified?: boolean;
}

interface Job {
  id: string;
  slug: string;
  title: string;
  description: string;
  companyId?: string | null;
  company?: Company | null;
  companyName?: string;
  categoryName?: string | null;
  location: string;
  jobType: string;
  salary: string;
  createdAt: string;
  skills?: string[];
}

interface FeaturedJobsProps {
  jobs: Job[];
}

// ==========================================
// API IMAGE URL
// ==========================================

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

function getCompanyLogo(logoUrl?: string | null): string | null {
  if (!logoUrl) return null;

  try {
    if (/^https?:\/\//i.test(logoUrl)) {
      return logoUrl;
    }

    const apiOrigin = new URL(API_BASE_URL).origin;

    return new URL(
      logoUrl.startsWith("/") ? logoUrl : `/${logoUrl}`,
      apiOrigin,
    ).toString();
  } catch {
    return null;
  }
}

// ==========================================
// COMPANY LOGO
// ==========================================

function CompanyLogo({
  name,
  logoUrl,
}: {
  name: string;
  logoUrl?: string | null;
}) {
  const logo = getCompanyLogo(logoUrl);

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 group-hover:border-indigo-200">
      {logo ? (
        <Image
          src={logo}
          alt={`${name} logo`}
          fill
          sizes="56px"
          unoptimized
          className="object-contain p-2"
        />
      ) : (
        <Building2 size={25} className="text-indigo-500" />
      )}
    </div>
  );
}

// ==========================================
// COMPANY HEADER
// ==========================================

function CompanyHeader({ job }: { job: Job }) {
  const companyName = job.company?.name || job.companyName || "Company";

  return (
    <div className="flex min-w-0 items-center gap-3">
      <CompanyLogo name={companyName} logoUrl={job.company?.logoUrl} />

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
            {companyName}
          </h3>

          {job.company?.verified && (
            <span title="Verified company">
              <CheckCircle2 size={15} className="shrink-0 text-blue-600" />
            </span>
          )}
        </div>

        <p className="mt-1 truncate text-xs font-medium text-slate-500">
          {job.company?.industry || "Employer on KajPabo"}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// POSTED DATE
// ==========================================

function formatPostedDate(date: string) {
  if (!date) return "Recently posted";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Recently posted";
  }

  return parsedDate.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ==========================================
// INFO ITEM
// ==========================================

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </p>

        <p className="mt-1 truncate text-xs font-bold text-slate-700 sm:text-sm">
          {value}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// FEATURED JOBS
// ==========================================

export default function FeaturedJobs({ jobs }: FeaturedJobsProps) {
  return (
    <section className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#f8faff_0%,#f0f3ff_38%,#faf5ff_72%,#eef5ff_100%)] py-16 sm:py-20 lg:py-24">
      {/* Background Glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_10%_15%,rgba(99,102,241,0.15),transparent_38%),radial-gradient(ellipse_at_90%_20%,rgba(168,85,247,0.13),transparent_35%),radial-gradient(ellipse_at_50%_100%,rgba(59,130,246,0.13),transparent_40%)]" />
      <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-indigo-300/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-violet-300/20 blur-[120px]" />

      {/* Professional Grid Background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.25]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(99,102,241,0.13) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(99,102,241,0.13) 1px, transparent 1px)
          `,
          backgroundSize: "48px 48px",
          maskImage:
            "linear-gradient(to bottom, black 0%, black 70%, transparent 100%)",
        }}
      />

      {/* Main Container */}
      <div className="container-main relative z-10">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/80 px-4 py-2 text-xs font-bold tracking-wide text-indigo-700 shadow-sm backdrop-blur-md">
              <Sparkles size={15} />
              CAREER OPPORTUNITIES
            </div>
            <h2 className="section-heading">
              Featured{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 bg-clip-text text-transparent">
                Jobs
              </span>
            </h2>
            <p className="section-description mt-3 max-w-xl">
              Discover exciting career opportunities from leading companies and
              find the right job for your skills.
            </p>
          </div>

          <Link
            href="/jobs"
            className="group inline-flex w-fit items-center gap-2 rounded-xl border border-indigo-200 bg-white/90 px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-lg"
          >
            Explore All Jobs
            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>

        {/* Job Cards */}
        {jobs.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {jobs.map((job) => {
              const skills = job.skills || [];

              return (
                <article
                  key={job.id}
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-indigo-100/80 bg-white/95 shadow-[0_8px_35px_rgba(30,41,100,0.06)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-[0_20px_55px_rgba(79,70,229,0.13)]"
                >
                  {/* Top Gradient Accent */}
                  <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-blue-500 to-violet-500" />

                  {/* Inner Card Content */}
                  <div className="flex flex-1 flex-col p-5 sm:p-7">
                    {/* Company Information */}
                    <div className="flex items-center justify-between gap-3">
                      <CompanyHeader job={job} />

                      <span className="shrink-0 rounded-lg border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700">
                        Featured
                      </span>
                    </div>

                    {/* Job Title */}
                    <div className="mt-4">
                      {/* Category & Job Type */}
                      <div className="mb-3 flex flex-wrap gap-2">
                        {job.categoryName && (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-violet-100 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                            <Layers3 size={13} />
                            {job.categoryName}
                          </span>
                        )}

                        {job.jobType && (
                          <span className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold capitalize text-indigo-700">
                            {job.jobType}
                          </span>
                        )}
                      </div>

                      {/* Title */}
                      <Link
                        href={`/jobs/${job.slug}`}
                        className="line-clamp-2 text-xl font-extrabold leading-snug text-slate-900 transition-colors hover:text-indigo-600 sm:text-2xl"
                      >
                        {job.title}
                      </Link>

                      {/* Description */}
                      <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-6 text-slate-500">
                        {job.description}
                      </p>
                    </div>

                    {/* Required Skills */}
                    {skills.length > 0 && (
                      <div className="mt-4 border-t border-slate-100 pt-2 pb-2">
                        <div className="mb-2 flex items-center justify-between">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Required Skills
                          </p>
                          <span className="text-[10px] font-semibold text-slate-400">
                            {skills.length} skills
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {skills.slice(0, 4).map((skill, index) => (
                            <span
                              key={`${job.id}-${index}`}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              {skill}
                            </span>
                          ))}
                          {skills.length > 4 && (
                            <span className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600">
                              +{skills.length - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Job Information */}
                    {/* <div className="mt-3 grid grid-cols-2 gap-4 border-t border-slate-100 pt-2 pb-2">
                      <InfoItem
                        icon={<MapPin size={17} />}
                        label="Location"
                        value={job.location || "Not specified"}
                      />

                      <InfoItem
                        icon={<Clock size={17} />}
                        label="Posted Date"
                        value={formatPostedDate(job.createdAt)}
                      />
                    </div> */}

                    {/* Footer */}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 mt-4">
                      {/* Salary */}
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Salary Offered
                        </p>

                        <p className="mt-1 flex items-center gap-1.5 text-base font-extrabold text-indigo-700">
                          <Wallet size={17} className="shrink-0" />

                          <span className="truncate">
                            {job.salary || "Negotiable"}
                          </span>
                        </p>
                      </div>

                      {/* Details Button */}
                      <Link
                        href={`/jobs/${job.slug}`}
                        className="group/button inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                      >
                        View Details
                        <ArrowRight
                          size={16}
                          className="transition-transform group-hover/button:translate-x-1"
                        />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white/85 px-6 py-16 text-center shadow-sm backdrop-blur-md">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <BriefcaseBusiness size={35} />
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              No Featured Jobs Available
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              New career opportunities will appear here when companies publish
              their jobs.
            </p>

            <Link
              href="/jobs"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              Browse All Jobs
              <ArrowRight size={17} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
