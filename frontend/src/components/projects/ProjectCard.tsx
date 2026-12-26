import Link from "next/link";

import type { Project } from "@/modules/projects/project.types";

interface Props {
  project: Project;
}

function formatBudget(value: number | string | null) {
  if (value === null || value === undefined) return null;

  return Number(value).toLocaleString("en-BD");
}

export default function ProjectCard({ project }: Props) {
  const min = formatBudget(project.budgetMin);
  const max = formatBudget(project.budgetMax);

  let budget = "Negotiable";

  if (min && max) budget = `${project.currency} ${min} - ${max}`;
  else if (min) budget = `From ${project.currency} ${min}`;
  else if (max) budget = `Up to ${project.currency} ${max}`;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          {project.category || "General Project"}
        </span>

        <span className="text-xs text-gray-500">
          {project._count?.proposals ?? 0} proposals
        </span>
      </div>

      <h2 className="mt-4 text-lg font-bold text-gray-900">{project.title}</h2>

      <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600">
        {project.description}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {project.skills.slice(0, 5).map((skill) => (
          <span
            key={skill}
            className="rounded-md bg-gray-100 px-2.5 py-1 text-xs text-gray-700"
          >
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-auto border-t border-gray-100 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-gray-500">Project Budget</p>
            <p className="mt-1 text-sm font-bold text-gray-900">{budget}</p>
          </div>

          <div className="text-right">
            <p className="text-xs text-gray-500">Client</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">
              {project.client?.company?.name ||
                project.client?.name ||
                "Client"}
            </p>
          </div>
        </div>

        <Link
          href={`/projects/${project.id}`}
          className="mt-5 block rounded-xl bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700"
        >
          View Project
        </Link>
      </div>
    </article>
  );
}
