"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useAdminStore } from "@/modules/admin/admin.store";

export default function AdminReportsPage() {
  const reports = useAdminStore((state) => state.reports);
  const loading = useAdminStore((state) => state.loading);
  const updating = useAdminStore((state) => state.updating);
  const fetchReports = useAdminStore((state) => state.fetchReports);
  const reviewReport = useAdminStore((state) => state.reviewReport);

  useEffect(() => {
    void fetchReports({ page: 1, limit: 50 }).catch(() => toast.error("Failed to load reports"));
  }, [fetchReports]);

  async function updateStatus(id: string, status: "REVIEWING" | "RESOLVED" | "DISMISSED") {
    try {
      await reviewReport(id, { status, reason: "Reviewed by administration." });
      toast.success("Report status updated");
    } catch {
      toast.error("Could not update report");
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Content Reports</h1>
        <p className="mt-1 text-sm text-slate-500">Review reports submitted about users and platform content.</p>
      </div>
      {loading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading reports...</p>
      ) : reports.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No reports found.</p>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <article key={report.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{report.status}</span>
                    <span className="text-xs text-slate-500">{report.targetType} · {report.targetId}</span>
                  </div>
                  <h2 className="mt-3 font-semibold text-slate-900">{report.reason || "Reported content"}</h2>
                  <p className="mt-1 text-sm text-slate-600">{report.description || "No additional description."}</p>
                  <p className="mt-2 text-xs text-slate-400">Reported by {report.reporter?.name || "User"} · {new Date(report.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={updating} onClick={() => void updateStatus(report.id, "REVIEWING")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50">Reviewing</button>
                  <button type="button" disabled={updating} onClick={() => void updateStatus(report.id, "RESOLVED")} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Resolve</button>
                  <button type="button" disabled={updating} onClick={() => void updateStatus(report.id, "DISMISSED")} className="rounded-lg bg-slate-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Dismiss</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
