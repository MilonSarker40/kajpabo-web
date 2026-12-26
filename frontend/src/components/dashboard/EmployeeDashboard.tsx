"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ElementType } from "react";
import { MetricCard, StatusOverview, WorkspaceHero } from "./DashboardUI";
import Link from "next/link";

import {
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  Bookmark,
  RefreshCw,
  Loader2,
  AlertCircle,
  ChevronRight,
  TrendingUp,
  Clock,
  Clock3,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";

import {
  getMyApplications,
  getMyProposals,
  getAvailableJobs,
  getMyResumes,
  getMySkills,
  type Application,
  type Proposal,
  type Job,
} from "@/modules/dashboard/dashboard.api";

const formatDate = (value?: string) => {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-GB");
};

const formatSalary = (
  min?: number | string | null,
  max?: number | string | null,
) => {
  if (min == null && max == null) return "Negotiable";

  const low = min == null ? "" : Number(min).toLocaleString("en-US");
  const high = max == null ? "" : Number(max).toLocaleString("en-US");

  return `৳${low || "—"} - ৳${high || "—"}`;
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-700",
    REVIEWING: "bg-blue-50 text-blue-700",
    SHORTLISTED: "bg-violet-50 text-violet-700",
    INTERVIEW: "bg-indigo-50 text-indigo-700",
    ACCEPTED: "bg-emerald-50 text-emerald-700",
    REJECTED: "bg-red-50 text-red-600",
    WITHDRAWN: "bg-slate-100 text-slate-600",
  };

  const icons: Record<string, ElementType> = {
    PENDING: Clock3,
    REVIEWING: Clock,
    SHORTLISTED: TrendingUp,
    INTERVIEW: Clock,
    ACCEPTED: CheckCircle2,
    REJECTED: XCircle,
    WITHDRAWN: XCircle,
  };

  const Icon = icons[status] ?? Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      <Icon size={12} />
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function EmployeeDashboard() {
  const user = useAuthStore((state) => state.user);

  // Dynamic API States
  const [applications, setApplications] = useState<Application[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);

  const [resumeCount, setResumeCount] = useState(0);
  const [skillCount, setSkillCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const request = useRef(0);

  const loadDashboard = useCallback(async () => {
    const id = ++request.current;
    try {
      setLoading(true);
      setError("");

      const [applicationData, proposalData, jobData, resumeData, skillData] =
        await Promise.all([
          getMyApplications(),
          getMyProposals(),
          getAvailableJobs(),
          getMyResumes(),
          getMySkills(),
        ]);

      if (id !== request.current) return;
      setApplications(applicationData);
      setProposals(proposalData);
      setJobs(jobData.items ?? []);

      setResumeCount(resumeData.length);
      setSkillCount(skillData.length);
    } catch (err) {
      if (id === request.current)
        setError(err instanceof Error ? err.message : "Dashboard load failed");
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  // Initial API Call
  useEffect(() => {
    void loadDashboard();
    return () => {
      request.current++;
    };
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
        <div className="flex items-center gap-2">
          <AlertCircle size={19} />
          <p className="text-sm">{error}</p>
        </div>

        <button
          onClick={loadDashboard}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm text-white transition hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* WELCOME SECTION */}
      <WorkspaceHero
        title={`Welcome back, ${user?.name?.split(" ")[0] || "Employee"}`}
        description="Track applications, manage your services and discover new work."
        tone="emerald"
        onRefresh={loadDashboard}
        actions={[
          { label: "Find jobs", href: "/jobs" },
          { label: "My profile", href: "/dashboard/employee/profile" },
        ]}
      />

      {/* STATISTICS - DYNAMIC API */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          tone="emerald"
          title="Applied Jobs"
          value={applications.length}
          icon={BriefcaseBusiness}
        />

        <MetricCard
          tone="emerald"
          title="My Proposals"
          value={proposals.length}
          icon={FolderKanban}
        />

        <MetricCard
          tone="emerald"
          title="My Resumes"
          value={resumeCount}
          icon={FileText}
        />

        <MetricCard
          tone="emerald"
          title="My Skills"
          value={skillCount}
          icon={Bookmark}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <StatusOverview
          title="Application status"
          records={applications}
          statuses={[
            "PENDING",
            "REVIEWING",
            "SHORTLISTED",
            "INTERVIEW",
            "ACCEPTED",
            "REJECTED",
            "WITHDRAWN",
          ]}
        />
        <StatusOverview
          title="Proposal status"
          records={proposals}
          statuses={["PENDING", "ACCEPTED", "REJECTED"]}
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h3 className="font-semibold text-slate-900">
              Recent Applications
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Your latest job applications
            </p>
          </div>

          <Link
            href="/dashboard/employee/applications"
            className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
          >
            View all <ChevronRight size={13} className="inline" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {applications.slice(0, 5).map((application) => (
            <div
              key={application.id}
              className="flex items-center justify-between gap-3 p-4 transition hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {application.job?.title ?? "Job application"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {application.job?.client?.company?.name ??
                    application.job?.client?.name ??
                    "Client"}{" "}
                  · {formatDate(application.createdAt)}
                </p>
              </div>

              <StatusBadge status={application.status} />
            </div>
          ))}

          {applications.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              You have not applied for any jobs yet.
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h3 className="font-semibold text-slate-900">Latest jobs</h3>

            <p className="mt-1 text-xs text-slate-500">
              Recently published opportunities
            </p>
          </div>

          <Link
            href="/jobs"
            className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
          >
            View all <ChevronRight size={13} className="inline" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {jobs.slice(0, 5).map((job) => (
            <Link
              key={job.id}
              href={`/jobs/${job.id}`}
              className="flex items-center justify-between gap-3 p-4 transition hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {job.title}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {job.location ?? "Location not specified"} ·{" "}
                  {formatDate(job.createdAt)}
                </p>
              </div>

              <span className="whitespace-nowrap text-xs font-semibold text-slate-700">
                {formatSalary(job.salaryMin, job.salaryMax)}
              </span>
            </Link>
          ))}

          {jobs.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              No published jobs found.
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h3 className="font-semibold text-slate-900">Recent Proposals</h3>

            <p className="mt-1 text-xs text-slate-500">
              Your submitted project proposals
            </p>
          </div>

          <Link
            href="/dashboard/employee/projects/proposals"
            className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
          >
            View all <ChevronRight size={13} className="inline" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {proposals.slice(0, 5).map((proposal) => (
            <div
              key={proposal.id}
              className="flex items-center justify-between gap-3 p-4 transition hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {proposal.project?.title ?? "Project proposal"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Submitted {formatDate(proposal.createdAt)}
                </p>
              </div>

              <StatusBadge status={proposal.status} />
            </div>
          ))}

          {proposals.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              You have not submitted any proposals yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
