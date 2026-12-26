import type { ProjectStatus } from "@/modules/projects/project.types";

interface Props {
  status: ProjectStatus;
}

const styles: Record<ProjectStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  PENDING: "bg-amber-100 text-amber-800",
  OPEN: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-800",
  IN_PROGRESS: "bg-blue-100 text-blue-800",
};

export default function ProjectStatusBadge({ status }: Props) {
  const label = status.replaceAll("_", " ");

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {label}
    </span>
  );
}
