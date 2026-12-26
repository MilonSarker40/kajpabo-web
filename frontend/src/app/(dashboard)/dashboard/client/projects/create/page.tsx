"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

import ProjectForm from "@/components/projects/ProjectForm";

import type { Project } from "@/modules/projects/project.types";

export default function CreateProjectPage() {
  const router = useRouter();

  function handleSuccess(_project: Project) {
    router.push("/dashboard/client/projects");
    router.refresh();
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto">
        <Link
          href="/dashboard/client/projects"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to My Projects
        </Link>

        <h1 className="mb-2 mt-5 text-2xl font-bold text-gray-900">
          Post a New Project
        </h1>

        <p className="mb-6 text-sm text-gray-500">
          Save your project first, then submit it for admin review.
        </p>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
          <ProjectForm onSuccess={handleSuccess} />
        </div>
      </div>
    </main>
  );
}
