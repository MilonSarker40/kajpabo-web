import {
  Clock3,
  Eye,
  Star,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Undo2,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type { ApplicationStatus } from "@/modules/applications/application.types";

import {
  formatApplicationStatus,
  getApplicationStatusStyle,
  getApplicationStatusDotStyle,
  getApplicationStatusDescription,
} from "@/modules/applications/application.constants";

// ==========================================
// TYPES
// ==========================================

type BadgeSize = "sm" | "md" | "lg";

interface ApplicationStatusBadgeProps {
  status: ApplicationStatus;

  size?: BadgeSize;

  showDot?: boolean;

  showIcon?: boolean;

  showTooltip?: boolean;

  className?: string;
}

// ==========================================
// STATUS ICONS
// ==========================================

const STATUS_ICONS: Record<ApplicationStatus, LucideIcon> = {
  PENDING: Clock3,

  REVIEWING: Eye,

  SHORTLISTED: Star,

  INTERVIEW: CalendarDays,

  ACCEPTED: CheckCircle2,

  REJECTED: XCircle,

  WITHDRAWN: Undo2,
};

// ==========================================
// BADGE SIZE STYLES
// ==========================================

const BADGE_SIZE_STYLES: Record<BadgeSize, string> = {
  sm: "gap-1 px-2 py-0.5 text-[11px]",

  md: "gap-1.5 px-3 py-1 text-xs",

  lg: "gap-2 px-3.5 py-1.5 text-sm",
};

// ==========================================
// DOT SIZE STYLES
// ==========================================

const DOT_SIZE_STYLES: Record<BadgeSize, string> = {
  sm: "size-1.5",

  md: "size-2",

  lg: "size-2",
};

// ==========================================
// ICON SIZES
// ==========================================

const ICON_SIZES: Record<BadgeSize, number> = {
  sm: 12,

  md: 14,

  lg: 16,
};

// ==========================================
// APPLICATION STATUS BADGE
// ==========================================

export default function ApplicationStatusBadge({
  status,

  size = "md",

  showDot = true,

  showIcon = false,

  showTooltip = true,

  className = "",
}: ApplicationStatusBadgeProps) {
  // ========================================
  // STATUS INFORMATION
  // ========================================

  const label = formatApplicationStatus(status);

  const statusStyle = getApplicationStatusStyle(status);

  const dotStyle = getApplicationStatusDotStyle(status);

  const description = getApplicationStatusDescription(status);

  const Icon = STATUS_ICONS[status];

  // ========================================
  // COMPONENT STYLES
  // ========================================

  const sizeStyle = BADGE_SIZE_STYLES[size];

  const dotSize = DOT_SIZE_STYLES[size];

  const iconSize = ICON_SIZES[size];

  // ========================================
  // RENDER
  // ========================================

  return (
    <span
      title={showTooltip ? description : undefined}
      className={[
        "inline-flex w-fit shrink-0 items-center",
        "whitespace-nowrap rounded-full border",
        "font-semibold leading-none",
        sizeStyle,
        statusStyle,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* STATUS ICON */}

      {showIcon && Icon ? (
        <Icon
          size={iconSize}
          strokeWidth={2}
          aria-hidden="true"
          className="shrink-0"
        />
      ) : showDot ? (
        /* STATUS INDICATOR DOT */

        <span
          aria-hidden="true"
          className={["shrink-0 rounded-full", dotSize, dotStyle].join(" ")}
        />
      ) : null}

      {/* STATUS LABEL */}

      <span>{label}</span>
    </span>
  );
}
