"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useAdminStore } from "@/modules/admin/admin.store";

export default function AdminProjectsPage() {
  const projects = useAdminStore((state) => state.pendingProjects);
  const loading = useAdminStore((state) => state.loading);
  const updating = useAdminStore((state) => state.updating);
  const fetchPendingProjects = useAdminStore((state) => state.fetchPendingProjects);
  const reviewProject = useAdminStore((state) => state.reviewProject);

  useEffect(() => {
    void fetchPendingProjects().catch(() => toast.error("Failed to load pending projects"));
  }, [fetchPendingProjects]);

  async function review(id: string, decision: "APPROVE" | "REJECT") {
    try {
      await reviewProject(id, { decision, reason: decision === "REJECT" ? "Does not meet platform guidelines." : undefined });
      toast.success(decision === "APPROVE" ? "Project approved" : "Project rejected");
    } catch {
      toast.error("Could not update this project");
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Project Moderation</h1>
        <p className="mt-1 text-sm text-slate-500">Review freelance projects submitted by clients.</p>
      </div>
      {loading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading pending projects...</p>
      ) : projects.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No pending projects.</p>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => (
            <article key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row">
                <div className="min-w-0">
                  <h2 className="font-semibold text-slate-900">{project.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{project.client?.company?.name || project.client?.name || "Client"} · {new Date(project.createdAt).toLocaleDateString()}</p>
                  {project.description && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{project.description}</p>}
                  <p className="mt-2 text-xs text-slate-500">{project._count?.proposals ?? 0} proposals</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" disabled={updating} onClick={() => void review(project.id, "APPROVE")} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Approve</button>
                  <button type="button" disabled={updating} onClick={() => void review(project.id, "REJECT")} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Reject</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
