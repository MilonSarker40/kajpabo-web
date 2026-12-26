"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Search, RefreshCw, ShieldCheck, ShieldOff, Users } from "lucide-react";
import { toast } from "sonner";

import { useAdminStore } from "@/modules/admin/admin.store";
import type {
  AdminUserRole,
  AdminUserStatus,
} from "@/modules/admin/admin.types";

const roleOptions: Array<{ label: string; value: AdminUserRole | "" }> = [
  { label: "All roles", value: "" },
  { label: "Admin", value: "ADMIN" },
  { label: "Client", value: "CLIENT" },
  { label: "Employee", value: "EMPLOYEE" },
];

const statusOptions: Array<{ label: string; value: AdminUserStatus | "" }> = [
  { label: "All statuses", value: "" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Deleted", value: "DELETED" },
];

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

export default function AdminUsersPage() {
  const users = useAdminStore((state) => state.users);
  const pagination = useAdminStore((state) => state.userPagination);
  const loading = useAdminStore((state) => state.loading);
  const updating = useAdminStore((state) => state.updating);
  const fetchUsers = useAdminStore((state) => state.fetchUsers);
  const updateUserStatus = useAdminStore((state) => state.updateUserStatus);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState<AdminUserRole | "">("");
  const [status, setStatus] = useState<AdminUserStatus | "">("");
  const [page, setPage] = useState(1);

  const loadUsers = useCallback(
    async (nextPage = page) => {
      await fetchUsers({
        q: search.trim() || undefined,
        role: role || undefined,
        status: status || undefined,
        page: nextPage,
        limit: 20,
      });
    },
    [fetchUsers, page, role, search, status],
  );

  useEffect(() => {
    void fetchUsers({ page: 1, limit: 20 }).catch(() =>
      toast.error("Failed to load users"),
    );
  }, [fetchUsers]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    void fetchUsers({
      q: search.trim() || undefined,
      role: role || undefined,
      status: status || undefined,
      page: 1,
      limit: 20,
    }).catch(() => toast.error("Failed to search users"));
  }

  async function toggleUserStatus(
    userId: string,
    currentStatus: AdminUserStatus,
    userName: string,
  ) {
    const nextStatus = currentStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const reason = window.prompt(
      `${nextStatus === "SUSPENDED" ? "Suspend" : "Reactivate"} ${userName}. Enter a reason (at least 3 characters):`,
    );

    if (reason === null) return;
    if (reason.trim().length < 3) {
      toast.error("Please enter a reason with at least 3 characters");
      return;
    }

    try {
      await updateUserStatus(userId, {
        status: nextStatus,
        reason: reason.trim(),
      });
      toast.success(
        nextStatus === "SUSPENDED"
          ? "User suspended successfully"
          : "User reactivated successfully",
      );
      await loadUsers(page);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update user",
      );
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <Users className="text-violet-600" size={22} />
            <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Search platform accounts and manage client and employee access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadUsers(page).catch(() => toast.error("Refresh failed"))}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <form
        onSubmit={handleSearch}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[minmax(220px,1fr)_180px_180px_auto]"
      >
        <label className="relative block">
          <span className="sr-only">Search users</span>
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or phone"
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
        </label>

        <select
          value={role}
          onChange={(event) => setRole(event.target.value as AdminUserRole | "")}
          className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-400"
        >
          {roleOptions.map((option) => (
            <option key={option.label} value={option.value}>{option.label}</option>
          ))}
        </select>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as AdminUserStatus | "")}
          className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-400"
        >
          {statusOptions.map((option) => (
            <option key={option.label} value={option.value}>{option.label}</option>
          ))}
        </select>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Platform Users</h2>
          <p className="text-xs text-slate-500">
            {pagination ? `${pagination.total} total accounts` : "Loading account count"}
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No users match these filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{user.name || "Unnamed user"}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{user.id}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-slate-700">{user.email || "No email"}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{user.phone}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(user.status)}`}>
                        {user.status}
                      </span>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Phone {user.phoneVerified ? "verified" : "unverified"} · Email {user.emailVerified ? "verified" : "unverified"}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {user.role === "ADMIN" || user.status === "DELETED" ? (
                        <span className="text-xs text-slate-400">Protected</span>
                      ) : (
                        <button
                          type="button"
                          disabled={updating}
                          onClick={() => void toggleUserStatus(user.id, user.status, user.name)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                            user.status === "SUSPENDED"
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-red-50 text-red-700 hover:bg-red-100"
                          }`}
                        >
                          {user.status === "SUSPENDED" ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}
                          {user.status === "SUSPENDED" ? "Reactivate" : "Suspend"}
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
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => {
                  const next = page - 1;
                  setPage(next);
                  void loadUsers(next).catch(() => toast.error("Could not load previous page"));
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages || loading}
                onClick={() => {
                  const next = page + 1;
                  setPage(next);
                  void loadUsers(next).catch(() => toast.error("Could not load next page"));
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
