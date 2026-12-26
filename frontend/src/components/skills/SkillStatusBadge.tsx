import {
  SKILL_STATUS_LABELS,
  SKILL_STATUS_STYLES,
} from "@/modules/skills/skill.constants";
import type { SkillStatus } from "@/modules/skills/skill.types";

interface Props {
  status: SkillStatus;
  className?: string;
}

export default function SkillStatusBadge({ status, className = "" }: Props) {
  const label = SKILL_STATUS_LABELS[status] ?? "Unknown";
  const style = SKILL_STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700";

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold leading-none ${style} ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-current"
      />
      {label}
    </span>
  );
}
