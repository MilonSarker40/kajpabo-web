"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Store,
  Tags,
  Users,
} from "lucide-react";
import { adminApi } from "@/modules/admin/admin.api";
import type { AdminDashboardStats } from "@/modules/admin/admin.types";
import { MetricCard, WorkspaceHero } from "./DashboardUI";

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const request = useRef(0);

  const load = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    setError("");
    try {
      const data = await adminApi.getDashboardStats();
      if (id === request.current) setStats(data);
    } catch (failure) {
      if (id === request.current)
        setError(
          failure instanceof Error
            ? failure.message
            : "Could not load dashboard.",
        );
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      request.current++;
    };
  }, [load]);

  if (!stats && loading)
    return (
      <div
        role="status"
        className="flex min-h-80 items-center justify-center gap-3 text-sm text-slate-500"
      >
        <Loader2 className="animate-spin text-indigo-600" /> Loading
        administration dashboard...
      </div>
    );
  if (!stats)
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-white p-6"
      >
        <h2 className="font-bold">Dashboard unavailable</h2>
        <p className="mt-2 text-sm text-red-700">
          {error || "Unable to load statistics."}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white"
        >
          <RefreshCw size={15} /> Try again
        </button>
      </div>
    );

  const reviews = [
    {
      title: "Job reviews",
      value: stats.jobs.pending,
      icon: BriefcaseBusiness,
      href: "/dashboard/admin/jobs",
    },
    {
      title: "Project reviews",
      value: stats.projects.pending,
      icon: FolderKanban,
      href: "/dashboard/admin/projects",
    },
    {
      title: "Service reviews",
      value: stats.skillServices.pending,
      icon: Store,
      href: "/dashboard/admin/skill-services",
    },
    {
      title: "Content reports",
      value: stats.pendingReports,
      icon: ShieldAlert,
      href: "/dashboard/admin/reports",
    },
  ];
  return (
    <div className="space-y-6">
      <WorkspaceHero
        title="Platform overview"
        description="Monitor marketplace activity, review submissions and manage platform access."
        tone="violet"
        onRefresh={load}
        actions={[
          {
            label: "Moderate services",
            href: "/dashboard/admin/skill-services",
          },
          {
            label: "Manage categories",
            href: "/dashboard/admin/job-categories",
          },
        ]}
      />
      {loading && (
        <p role="status" className="text-xs text-slate-500">
          Refreshing statistics...
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800"
        >
          Showing last available data. {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total users"
          value={stats.users.total}
          hint={`${stats.users.active} active accounts`}
          icon={Users}
          tone="violet"
        />
        <MetricCard
          title="Total jobs"
          value={stats.jobs.total}
          hint={`${stats.jobs.published} published`}
          icon={BriefcaseBusiness}
        />
        <MetricCard
          title="Total projects"
          value={stats.projects.total}
          hint={`${stats.projects.open} open projects`}
          icon={FolderKanban}
          tone="violet"
        />
        <MetricCard
          title="Skill services"
          value={stats.skillServices.total}
          hint={`${stats.skillServices.approved} approved`}
          icon={Store}
          tone="emerald"
        />
        <MetricCard title="Clients" value={stats.users.clients} icon={Users} />
        <MetricCard
          title="Employees"
          value={stats.users.employees}
          icon={Users}
          tone="emerald"
        />
        <MetricCard
          title="Applications"
          value={stats.totalApplications}
          icon={FileText}
          tone="violet"
        />
        <MetricCard
          title="Proposals"
          value={stats.totalProposals}
          icon={FolderKanban}
        />
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Needs attention</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {reviews.map(({ title, value, icon: Icon, href }) => (
            <Link
              key={href}
              href={href}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 px-4 py-4 transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-xl ${value ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}
              >
                <Icon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs text-slate-500">
                  {title}
                </span>
                <span className="block text-xl font-bold tabular-nums text-slate-900">
                  {value}
                </span>
              </span>
              <ArrowUpRight size={16} className="shrink-0 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/dashboard/admin/analytics"
          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-800 hover:border-indigo-300"
        >
          <Activity className="text-indigo-600" /> Platform analytics{" "}
          <ArrowUpRight size={16} className="ml-auto" />
        </Link>
        <Link
          href="/dashboard/admin/job-categories"
          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-800 hover:border-indigo-300"
        >
          <Tags className="text-indigo-600" /> Job categories{" "}
          <ArrowUpRight size={16} className="ml-auto" />
        </Link>
      </div>
    </div>
  );
}
