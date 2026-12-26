import type { JobStatus } from "@/modules/jobs/job.types";

interface Props {
  status: JobStatus;
}

const statusStyles: Record<JobStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  PENDING: "bg-yellow-100 text-yellow-700",
  PUBLISHED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  CLOSED: "bg-slate-200 text-slate-700",
  EXPIRED: "bg-orange-100 text-orange-700",
};

const statusLabels: Record<JobStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Pending Review",
  PUBLISHED: "Published",
  REJECTED: "Rejected",
  CLOSED: "Closed",
  EXPIRED: "Expired",
};

export default function JobStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}
