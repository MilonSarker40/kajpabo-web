"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MetricCard, StatusOverview, WorkspaceHero } from "./DashboardUI";
import Link from "next/link";

import {
  BriefcaseBusiness,
  FolderKanban,
  Users,
  FileText,
  RefreshCw,
  Loader2,
  AlertCircle,
  ChevronRight,
} from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";

import {
  getMyJobs,
  getMyProjects,
  getJobApplicants,
  type Job,
  type Project,
} from "@/modules/dashboard/dashboard.api";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US").format(value ?? 0);

const formatDate = (value?: string) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB");
};

const formatBudget = (value?: number | string | null, currency = "BDT") => {
  if (value == null) return "Negotiable";

  const amount = Number(value);

  if (!Number.isFinite(amount)) return "Negotiable";

  return `${currency === "BDT" ? "৳" : `${currency} `}${formatNumber(amount)}`;
};

// ==========================================
// DASHBOARD METRIC HELPERS
// Counts are derived from the authenticated client's API records.
// ==========================================

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PUBLISHED: "bg-emerald-50 text-emerald-700",
    OPEN: "bg-emerald-50 text-emerald-700",
    IN_PROGRESS: "bg-blue-50 text-blue-700",
    PENDING: "bg-amber-50 text-amber-700",
    DRAFT: "bg-slate-100 text-slate-600",
    CLOSED: "bg-slate-100 text-slate-600",
    EXPIRED: "bg-slate-100 text-slate-600",
    REJECTED: "bg-red-50 text-red-600",
    COMPLETED: "bg-emerald-50 text-emerald-700",
    CANCELLED: "bg-red-50 text-red-600",
  };

  return (
    <span
      className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-500">
        <FileText size={22} />
      </div>

      <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export default function ClientDashboard() {
  const user = useAuthStore((state) => state.user);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [totalApplicants, setTotalApplicants] = useState(0);
  const [applicantCounts, setApplicantCounts] = useState<
    Record<string, number>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const request = useRef(0);

  const loadDashboard = useCallback(async () => {
    const id = ++request.current;
    try {
      setLoading(true);
      setError("");

      const [jobData, projectData] = await Promise.all([
        getMyJobs(),
        getMyProjects(),
      ]);

      // The backend exposes applicants per owned job, not as a jobs _count
      // aggregate. Fetch each job's applicants to avoid showing a fake zero.
      const applicantLists = await Promise.all(
        jobData.map((job) => getJobApplicants(job.id)),
      );

      if (id !== request.current) return;
      setJobs(jobData);
      setApplicantCounts(
        Object.fromEntries(
          jobData.map((job, index) => [job.id, applicantLists[index].length]),
        ),
      );
      setProjects(projectData);
      setTotalApplicants(
        applicantLists.reduce(
          (total, applicants) => total + applicants.length,
          0,
        ),
      );
    } catch (err) {
      if (id === request.current)
        setError(err instanceof Error ? err.message : "Dashboard load failed");
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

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

          <p className="text-sm font-medium">{error}</p>
        </div>

        <button
          onClick={loadDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          <RefreshCw size={14} />
          Try Again
        </button>
      </div>
    );
  }

  const activeProjects = projects.filter((project) =>
    ["OPEN", "IN_PROGRESS"].includes(project.status),
  ).length;

  const totalProposals = projects.reduce(
    (total, project) => total + (project._count?.proposals ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      <WorkspaceHero
        title={`Welcome back, ${user?.name?.split(" ")[0] || "Client"}`}
        description="Manage recruitment, review applications and find the right talent."
        tone="blue"
        onRefresh={loadDashboard}
        actions={[
          { label: "Post a job", href: "/dashboard/client/jobs/create" },
          {
            label: "Create project",
            href: "/dashboard/client/projects/create",
          },
        ]}
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Posted Jobs"
          value={jobs.length}
          icon={BriefcaseBusiness}
        />

        <MetricCard
          title="Active Projects"
          value={activeProjects}
          icon={FolderKanban}
        />

        <MetricCard
          title="Total Applicants"
          value={totalApplicants}
          icon={Users}
        />

        <MetricCard
          title="Project Proposals"
          value={totalProposals}
          icon={FileText}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <StatusOverview
          title="Job status overview"
          records={jobs}
          statuses={[
            "DRAFT",
            "PENDING",
            "PUBLISHED",
            "REJECTED",
            "CLOSED",
            "EXPIRED",
          ]}
        />
        <StatusOverview
          title="Project status overview"
          records={projects}
          statuses={[
            "DRAFT",
            "PENDING",
            "OPEN",
            "IN_PROGRESS",
            "REJECTED",
            "COMPLETED",
            "CANCELLED",
          ]}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* RECENT JOBS */}

        <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h3 className="font-semibold text-slate-900">Recent Jobs</h3>

              <p className="mt-1 text-xs text-slate-500">
                Your latest job posts
              </p>
            </div>

            <Link
              href="/dashboard/client/jobs"
              className="inline-flex items-center text-xs font-semibold text-blue-600 transition hover:text-blue-700"
            >
              View all
              <ChevronRight size={13} className="ml-1" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {jobs.slice(0, 5).map((job) => (
              <div
                key={job.id}
                className="flex items-center justify-between gap-3 p-4 transition hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {job.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(job.createdAt)}
                    {" · "}
                    {applicantCounts[job.id] ?? 0} applicants
                  </p>
                </div>

                <StatusBadge status={job.status} />
              </div>
            ))}

            {jobs.length === 0 && (
              <EmptyState message="You have not posted any jobs yet." />
            )}
          </div>
        </article>

        {/* RECENT PROJECTS */}

        <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h3 className="font-semibold text-slate-900">Recent Projects</h3>

              <p className="mt-1 text-xs text-slate-500">
                Your marketplace projects
              </p>
            </div>

            <Link
              href="/dashboard/client/projects"
              className="inline-flex items-center text-xs font-semibold text-blue-600 transition hover:text-blue-700"
            >
              View all
              <ChevronRight size={13} className="ml-1" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {projects.slice(0, 5).map((project) => (
              <div
                key={project.id}
                className="flex items-center justify-between gap-3 p-4 transition hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {project.title}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {formatBudget(project.budgetMin, project.currency)}
                    {" – "}
                    {formatBudget(project.budgetMax, project.currency)}
                    {" · "}
                    {project._count?.proposals ?? 0} proposals
                  </p>
                </div>

                <StatusBadge status={project.status} />
              </div>
            ))}

            {projects.length === 0 && (
              <EmptyState message="You have not posted any projects yet." />
            )}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* CREATE JOB */}

        <Link
          href="/dashboard/client/jobs/create"
          className="group flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
            <BriefcaseBusiness size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900">Create a Job</h3>

            <p className="mt-1 text-xs text-slate-500">
              Find qualified employees for your work
            </p>
          </div>

          <ChevronRight
            size={18}
            className="text-slate-500 transition group-hover:translate-x-1 group-hover:text-blue-600"
          />
        </Link>

        {/* CREATE PROJECT */}

        <Link
          href="/dashboard/client/projects/create"
          className="group flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition group-hover:bg-violet-600 group-hover:text-white">
            <FolderKanban size={22} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900">Create a Project</h3>

            <p className="mt-1 text-xs text-slate-500">
              Post a project and receive proposals
            </p>
          </div>

          <ChevronRight
            size={18}
            className="text-slate-500 transition group-hover:translate-x-1 group-hover:text-violet-600"
          />
        </Link>
      </section>
    </div>
  );
}
