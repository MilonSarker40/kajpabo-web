import {
  BriefcaseBusiness,
  Users,
  Building2,
  FolderKanban,
} from "lucide-react";
import { container } from "./HomeUI";
interface StatsSectionProps {
  stats: {
    totalJobs: number;
    totalEmployees: number;
    totalClients: number;
    totalProjects: number;
  };
}
export default function StatsSection({ stats }: StatsSectionProps) {
  const items = [
    {
      label: "Available jobs",
      value: stats.totalJobs,
      icon: BriefcaseBusiness,
    },
    { label: "Active employees", value: stats.totalEmployees, icon: Users },
    { label: "Active clients", value: stats.totalClients, icon: Building2 },
    {
      label: "Projects posted",
      value: stats.totalProjects,
      icon: FolderKanban,
    },
  ];
  if (!items.some(({ value }) => Number.isFinite(value) && value > 0))
    return null;
  return (
    <section
      className="border-b border-slate-200 bg-white py-6 sm:py-8"
      aria-label="Marketplace statistics"
    >
      <div className={container + " grid grid-cols-2 gap-4 lg:grid-cols-4"}>
        {items.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex min-w-0 items-center gap-3 lg:border-r lg:border-slate-200 lg:last:border-r-0"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
              <Icon size={21} />
            </span>
            <div>
              <p className="text-xl font-bold tabular-nums text-slate-950 sm:text-2xl">
                {Number.isFinite(value) ? value.toLocaleString("en-BD") : "—"}
              </p>
              <p className="text-xs text-slate-500 sm:text-sm">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
