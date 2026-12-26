"use client";

import { useEffect } from "react";
import Link from "next/link";

import { useProjectStore } from "@/modules/projects/project.store";
import ProjectStatusBadge from "@/components/projects/ProjectStatusBadge";
import ProjectSubmitButton from "@/components/projects/ProjectSubmitButton";

export default function ClientProjectsPage() {
  const { myProjects, loading, error, fetchMyProjects } = useProjectStore();

  useEffect(() => {
    void fetchMyProjects().catch(() => undefined);
  }, [fetchMyProjects]);

  return (
    <main className="min-h-screen">
      <div className="mx-auto">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Projects</h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage your projects and review employee proposals.
            </p>
          </div>

          <Link
            href="/dashboard/client/projects/create"
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            + Post New Project
          </Link>
        </div>

        {error && (
          <p className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center text-sm text-gray-500">
            Loading projects...
          </div>
        ) : myProjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <h2 className="font-bold text-gray-900">
              You haven't posted any projects
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Create your first project to find qualified employees.
            </p>
            <Link
              href="/dashboard/client/projects/create"
              className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
            >
              Create Project
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {myProjects.map((project) => (
              <article
                key={project.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-lg font-bold text-gray-900">
                        {project.title}
                      </h2>

                      <ProjectStatusBadge status={project.status} />
                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                      {project.category || "General Project"}
                    </p>

                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-600">
                      {project.description}
                    </p>

                    <p className="mt-3 text-xs text-gray-500">
                      Proposals: {project._count?.proposals ?? 0}
                    </p>

                    {project.status === "REJECTED" &&
                      project.rejectionReason && (
                        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                          Admin feedback: {project.rejectionReason}
                        </p>
                      )}

                    {project.status === "PENDING" && (
                      <p className="mt-3 text-xs text-amber-700">
                        Waiting for admin approval.
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {(project.status === "DRAFT" ||
                      project.status === "REJECTED") && (
                      <>
                        <Link
                          href={`/dashboard/client/projects/${project.id}/edit`}
                          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          Edit
                        </Link>

                        <ProjectSubmitButton projectId={project.id} />
                      </>
                    )}

                    {project.status === "OPEN" && (
                      <Link
                        href={`/dashboard/client/projects/${project.id}/proposals`}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                      >
                        View Proposals
                      </Link>
                    )}

                    {project.status === "IN_PROGRESS" && (
                      <span className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                        Work in progress
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
