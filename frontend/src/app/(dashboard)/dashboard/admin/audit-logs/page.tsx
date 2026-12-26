"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useAdminStore } from "@/modules/admin/admin.store";

export default function AdminAuditLogsPage() {
  const logs = useAdminStore((state) => state.auditLogs);
  const loading = useAdminStore((state) => state.loading);
  const fetchAuditLogs = useAdminStore((state) => state.fetchAuditLogs);

  useEffect(() => {
    void fetchAuditLogs({ page: 1, limit: 50 }).catch(() => toast.error("Failed to load audit logs"));
  }, [fetchAuditLogs]);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-slate-500">Administrative actions recorded by the platform.</p>
      </div>
      {loading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading audit logs...</p>
      ) : logs.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No audit logs found.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-3">Admin</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th><th className="px-4 py-3">Date</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-medium text-slate-800">{log.admin?.name || log.adminId}</td>
                  <td className="px-4 py-3 text-slate-700">{log.action}</td>
                  <td className="px-4 py-3 text-slate-600">{log.entityType} · {log.entityId}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
