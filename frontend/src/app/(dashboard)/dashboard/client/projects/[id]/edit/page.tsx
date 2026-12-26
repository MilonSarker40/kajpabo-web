"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import ProjectForm from "@/components/projects/ProjectForm";
import { useProjectStore } from "@/modules/projects/project.store";

export default function EditProjectPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const { myProjects, loading, error, fetchMyProjects } = useProjectStore();

  useEffect(() => {
    void fetchMyProjects().catch(() => undefined);
  }, [fetchMyProjects]);

  const project = myProjects.find((item) => item.id === params.id);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard/client/projects"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to My Projects
        </Link>

        <h1 className="mb-6 mt-5 text-2xl font-bold text-gray-900">
          Edit Project
        </h1>

        {loading && !project ? (
          <div className="rounded-xl bg-white p-10 text-center">
            Loading project...
          </div>
        ) : error && !project ? (
          <div className="rounded-xl bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        ) : project && (project.status === "DRAFT" || project.status === "REJECTED") ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8">
            <ProjectForm
              key={project.id}
              initialData={project}
              onSuccess={() => {
                router.push("/dashboard/client/projects");
                router.refresh();
              }}
            />
          </div>
        ) : project ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            Only draft or rejected projects can be edited.
          </div>
        ) : (
          <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500">
            Project not found.
          </div>
        )}
      </div>
    </main>
  );
}
