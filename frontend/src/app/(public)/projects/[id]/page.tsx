"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import { useProjectStore } from "@/modules/projects/project.store";
import { useAuthStore } from "@/modules/auth/auth.store";

import ProjectStatusBadge from "@/components/projects/ProjectStatusBadge";
import ProposalForm from "@/components/projects/ProposalForm";

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);

  const { selectedProject, loading, error, fetchProject } = useProjectStore();

  useEffect(() => {
    void fetchProject(params.id).catch(() => undefined);
  }, [params.id, fetchProject]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-8">
        <div className="mx-auto max-w-5xl animate-pulse rounded-2xl bg-white p-10">
          Loading project...
        </div>
      </main>
    );
  }

  if (error || !selectedProject) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-12">
        <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-gray-900">Project not found</h1>
          <p className="mt-2 text-sm text-gray-500">
            {error || "This project is not available."}
          </p>
          <Link
            href="/projects"
            className="mt-5 inline-block text-sm font-semibold text-blue-600"
          >
            Back to Projects
          </Link>
        </div>
      </main>
    );
  }

  const project = selectedProject;
  const isOwner = user?.id === project.clientId;

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/projects"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to Projects
        </Link>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {project.category || "General"}
              </span>
              <ProjectStatusBadge status={project.status} />
            </div>

            <h1 className="mt-5 text-2xl font-bold text-gray-900 sm:text-3xl">
              {project.title}
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              Posted by{" "}
              {project.client?.company?.name ||
                project.client?.name ||
                "Client"}
            </p>

            <div className="my-7 border-t border-gray-100" />

            <h2 className="text-lg font-bold text-gray-900">
              Project Description
            </h2>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-8 text-gray-600">
              {project.description}
            </p>

            <div className="mt-8">
              <h2 className="text-lg font-bold text-gray-900">
                Required Skills
              </h2>

              <div className="mt-4 flex flex-wrap gap-2">
                {project.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Project Budget</p>

            <p className="mt-2 text-xl font-bold text-gray-900">
              {project.budgetMin != null && project.budgetMax != null
                ? `BDT ${Number(project.budgetMin).toLocaleString("en-BD")} - ${Number(project.budgetMax).toLocaleString("en-BD")}`
                : project.budgetMin != null
                  ? `From BDT ${Number(project.budgetMin).toLocaleString("en-BD")}`
                  : project.budgetMax != null
                    ? `Up to BDT ${Number(project.budgetMax).toLocaleString("en-BD")}`
                    : "Negotiable"}
            </p>

            <div className="my-5 border-t border-gray-100" />

            <div>
              <p className="text-xs text-gray-500">Deadline</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {project.deadline
                  ? new Date(project.deadline).toLocaleDateString()
                  : "Not specified"}
              </p>
            </div>

            <div className="mt-4">
              <p className="text-xs text-gray-500">Proposals</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {project._count?.proposals ?? 0}
              </p>
            </div>

            {user?.role === "EMPLOYEE" && project.status === "OPEN" && (
              <div className="mt-6 border-t border-gray-100 pt-5">
                <h2 className="mb-4 font-bold text-gray-900">
                  Submit Your Proposal
                </h2>
                <ProposalForm projectId={project.id} />
              </div>
            )}

            {isOwner && (
              <Link
                href={`/dashboard/client/projects/${project.id}/proposals`}
                className="mt-6 block rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700"
              >
                View Proposals
              </Link>
            )}

            {!user && (
              <Link
                href="/login"
                className="mt-6 block rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white"
              >
                Login to Submit Proposal
              </Link>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
