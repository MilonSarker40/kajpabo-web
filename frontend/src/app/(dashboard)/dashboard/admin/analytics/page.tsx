"use client";

import { useEffect } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BriefcaseBusiness,
  FileText,
  FolderKanban,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { useAdminStore } from "@/modules/admin/admin.store";

const numberFormat = new Intl.NumberFormat("en-US");

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: number;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {numberFormat.format(value ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span className="rounded-xl bg-violet-50 p-3 text-violet-700">
          <Icon size={20} />
        </span>
      </div>
    </article>
  );
}

function ProgressRow({
  label,
  value,
  total,
}: {
  label: string;
  value: number;
  total: number;
}) {
  const percent = total > 0 ? Math.min(100, (value / total) * 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold tabular-nums text-slate-900">
          {numberFormat.format(value)} ({Math.round(percent)}%)
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-violet-600 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const stats = useAdminStore((state) => state.dashboardStats);
  const loading = useAdminStore((state) => state.loading);
  const error = useAdminStore((state) => state.error);
  const fetchDashboardStats = useAdminStore((state) => state.fetchDashboardStats);

  useEffect(() => {
    void fetchDashboardStats().catch(() => toast.error("Failed to load analytics"));
  }, [fetchDashboardStats]);

  if (loading && !stats) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Loading platform analytics...</div>;
  }

  if (!stats) {
    return (
      <section className="rounded-2xl border border-red-100 bg-white p-8">
        <h1 className="text-xl font-bold text-slate-900">Analytics unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">{error || "Could not retrieve dashboard statistics."}</p>
        <button
          type="button"
          onClick={() => void fetchDashboardStats().catch(() => toast.error("Retry failed"))}
          className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Try again
        </button>
      </section>
    );
  }

  const activeRate = stats.users.total > 0
    ? Math.round((stats.users.active / stats.users.total) * 100)
    : 0;

  return (
    <section className="space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="text-violet-600" size={22} />
            <h1 className="text-2xl font-bold text-slate-900">Platform Analytics</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Live totals returned by the KajPabo AI administration API.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchDashboardStats().catch(() => toast.error("Refresh failed"))}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Users" value={stats.users.total} detail={`${activeRate}% active accounts`} icon={Users} />
        <MetricCard label="Total Jobs" value={stats.jobs.total} detail={`${stats.jobs.pending} awaiting review`} icon={BriefcaseBusiness} />
        <MetricCard label="Total Projects" value={stats.projects.total} detail={`${stats.projects.pending} awaiting review`} icon={FolderKanban} />
        <MetricCard label="Applications" value={stats.totalApplications} detail={`${stats.totalProposals} project proposals`} icon={FileText} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-semibold text-slate-900">User Overview</h2>
          <p className="mt-1 text-xs text-slate-500">Current user account totals</p>
          <div className="mt-6 space-y-5">
            <ProgressRow label="Active users" value={stats.users.active} total={stats.users.total} />
            <ProgressRow label="Clients" value={stats.users.clients} total={stats.users.total} />
            <ProgressRow label="Employees" value={stats.users.employees} total={stats.users.total} />
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-semibold text-slate-900">Marketplace Overview</h2>
          <p className="mt-1 text-xs text-slate-500">Published/open and pending content</p>
          <div className="mt-6 space-y-5">
            <ProgressRow label="Published jobs" value={stats.jobs.published} total={stats.jobs.total} />
            <ProgressRow label="Pending jobs" value={stats.jobs.pending} total={stats.jobs.total} />
            <ProgressRow label="Open projects" value={stats.projects.open} total={stats.projects.total} />
            <ProgressRow label="Pending projects" value={stats.projects.pending} total={stats.projects.total} />
          </div>
        </article>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/dashboard/admin/users" className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-violet-300">
          <Users className="text-violet-600" />
          <h3 className="mt-3 font-semibold text-slate-900">Manage users</h3>
          <p className="mt-1 text-sm text-slate-500">{numberFormat.format(stats.users.total)} registered accounts</p>
        </Link>
        <Link href="/dashboard/admin/jobs" className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-violet-300">
          <BriefcaseBusiness className="text-violet-600" />
          <h3 className="mt-3 font-semibold text-slate-900">Review jobs</h3>
          <p className="mt-1 text-sm text-slate-500">{numberFormat.format(stats.jobs.pending)} pending submissions</p>
        </Link>
        <Link href="/dashboard/admin/reports" className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-violet-300">
          <ShieldAlert className="text-violet-600" />
          <h3 className="mt-3 font-semibold text-slate-900">Review reports</h3>
          <p className="mt-1 text-sm text-slate-500">{numberFormat.format(stats.pendingReports)} reports need attention</p>
        </Link>
      </div>
    </section>
  );
}
