import {
  Clock3,
  CheckCircle2,
  XCircle,
  Ban,
  CheckCheck,
  HelpCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { HireRequestStatus } from "@/modules/hire-requests/hire-request.types";
import {
  HIRE_REQUEST_STATUS_LABELS,
  HIRE_REQUEST_STATUS_STYLES,
} from "@/modules/hire-requests/hire-request.constants";

// ==========================================
// TYPES
// ==========================================

interface HireRequestStatusBadgeProps {
  status: HireRequestStatus;
  className?: string;
}

// ==========================================
// STATUS ICONS
// ==========================================

const STATUS_ICONS: Record<HireRequestStatus, LucideIcon> = {
  PENDING: Clock3,
  ACCEPTED: CheckCircle2,
  REJECTED: XCircle,
  CANCELLED: Ban,
  COMPLETED: CheckCheck,
};

// ==========================================
// HIRE REQUEST STATUS BADGE
// ==========================================

export default function HireRequestStatusBadge({
  status,
  className = "",
}: HireRequestStatusBadgeProps) {
  const Icon = STATUS_ICONS[status] ?? HelpCircle;
  const label = HIRE_REQUEST_STATUS_LABELS[status] ?? "Unknown";
  const style =
    HIRE_REQUEST_STATUS_STYLES[status] ??
    "border-slate-200 bg-slate-100 text-slate-600";

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${style} ${className}`}
    >
      <Icon size={13} strokeWidth={2} aria-hidden="true" className="shrink-0" />
      {label}
    </span>
  );
}
