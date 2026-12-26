"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { BriefcaseBusiness, RefreshCw, Search, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";

import { useAdminStore } from "@/modules/admin/admin.store";
import type { AdminUserStatus } from "@/modules/admin/admin.types";

function statusClass(status: AdminUserStatus) {
  switch (status) {
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700";
    case "SUSPENDED":
      return "bg-red-50 text-red-700";
    case "INACTIVE":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

export default function AdminEmployeesPage() {
  const employees = useAdminStore((state) => state.users);
  const pagination = useAdminStore((state) => state.userPagination);
  const loading = useAdminStore((state) => state.loading);
  const updating = useAdminStore((state) => state.updating);
  const fetchUsers = useAdminStore((state) => state.fetchUsers);
  const updateUserStatus = useAdminStore((state) => state.updateUserStatus);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const loadEmployees = useCallback(async (nextPage = page, query = search) => {
    await fetchUsers({
      q: query.trim() || undefined,
      role: "EMPLOYEE",
      page: nextPage,
      limit: 20,
    });
  }, [fetchUsers, page, search]);

  useEffect(() => {
    void fetchUsers({ role: "EMPLOYEE", page: 1, limit: 20 }).catch(() =>
      toast.error("Failed to load employees"),
    );
  }, [fetchUsers]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    void loadEmployees(1, search).catch(() => toast.error("Employee search failed"));
  }

  async function toggleStatus(userId: string, currentStatus: AdminUserStatus, name: string) {
    const nextStatus = currentStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const reason = window.prompt(
      `${nextStatus === "SUSPENDED" ? "Suspend" : "Reactivate"} ${name}. Enter a reason (at least 3 characters):`,
    );
    if (reason === null) return;
    if (reason.trim().length < 3) {
      toast.error("Please enter a reason with at least 3 characters");
      return;
    }

    try {
      await updateUserStatus(userId, { status: nextStatus, reason: reason.trim() });
      toast.success(nextStatus === "SUSPENDED" ? "Employee suspended" : "Employee reactivated");
      await loadEmployees(page);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update employee access");
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <BriefcaseBusiness className="text-violet-600" size={22} />
            <h1 className="text-2xl font-bold text-slate-900">Employee Management</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            View registered employees and manage their platform access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadEmployees(page).catch(() => toast.error("Refresh failed"))}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <form onSubmit={handleSearch} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <label className="relative block flex-1">
          <span className="sr-only">Search employees</span>
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search employee name, email or phone"
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
        </label>
        <button type="submit" disabled={loading} className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
          Search employees
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Registered Employees</h2>
          <p className="text-xs text-slate-500">
            {pagination ? `${pagination.total} employees` : "Loading employee count"}
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading employees...</div>
        ) : employees.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No employees found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.filter((employee) => employee.role === "EMPLOYEE").map((employee) => (
                  <tr key={employee.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{employee.name || "Unnamed employee"}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{employee.id}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-slate-700">{employee.email || "No email"}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{employee.phone || "No phone"}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(employee.status)}`}>
                        {employee.status}
                      </span>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Phone {employee.phoneVerified ? "verified" : "unverified"} · Email {employee.emailVerified ? "verified" : "unverified"}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-slate-500">{new Date(employee.createdAt).toLocaleDateString()}</td>
                    <td className="px-5 py-4 text-right">
                      {employee.status === "DELETED" ? (
                        <span className="text-xs text-slate-400">Protected</span>
                      ) : (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={() => void toggleStatus(employee.id, employee.status, employee.name)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${employee.status === "SUSPENDED" ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-red-50 text-red-700 hover:bg-red-100"}`}
                        >
                          {employee.status === "SUSPENDED" ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}
                          {employee.status === "SUSPENDED" ? "Reactivate" : "Suspend"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
            <p className="text-xs text-slate-500">Page {pagination.page} of {pagination.totalPages}</p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => {
                  const nextPage = page - 1;
                  setPage(nextPage);
                  void loadEmployees(nextPage).catch(() => toast.error("Could not load previous page"));
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >Previous</button>
              <button
                type="button"
                disabled={page >= pagination.totalPages || loading}
                onClick={() => {
                  const nextPage = page + 1;
                  setPage(nextPage);
                  void loadEmployees(nextPage).catch(() => toast.error("Could not load next page"));
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >Next</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
