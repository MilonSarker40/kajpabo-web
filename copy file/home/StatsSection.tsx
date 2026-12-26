import {
  BriefcaseBusiness,
  Users,
  Building2,
  FolderKanban,
  ArrowUpRight,
} from "lucide-react";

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
      label: "Available Jobs",
      value: stats.totalJobs,
      icon: BriefcaseBusiness,
      color: "text-violet-600",
      bg: "bg-violet-100",
      accent: "bg-violet-500",
    },
    {
      label: "Active Employees",
      value: stats.totalEmployees,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-100",
      accent: "bg-blue-500",
    },
    {
      label: "Active Clients",
      value: stats.totalClients,
      icon: Building2,
      color: "text-orange-600",
      bg: "bg-orange-100",
      accent: "bg-orange-500",
    },
    {
      label: "Projects Posted",
      value: stats.totalProjects,
      icon: FolderKanban,
      color: "text-emerald-600",
      bg: "bg-emerald-100",
      accent: "bg-emerald-500",
    },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-[#f4f5fb] py-14 sm:py-16 lg:py-20">
      {/* Background design */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-0 h-80 w-80 rounded-full bg-violet-200/40 blur-[100px]" />
        <div className="absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-blue-200/40 blur-[100px]" />

        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              "linear-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(90deg, #cbd5e1 1px, transparent 1px)",
            backgroundSize: "42px 42px",
            maskImage:
              "linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)",
          }}
        />
      </div>

      <div className="container-main relative z-10">
        {/* Heading */}
        <div className="mb-10 text-center sm:mb-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-violet-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
            KajPabo Overview
          </span>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]">
            Opportunities at a Glance
          </h2>

          <p className="mt-3 text-sm text-slate-500 sm:text-base">
            A growing network of talent, businesses and opportunities.
          </p>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {items.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="group relative overflow-hidden rounded-2xl border border-white bg-white/90 p-5 shadow-[0_8px_30px_rgba(30,41,59,0.06)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-[0_16px_40px_rgba(99,102,241,0.12)] sm:p-6"
              >
                {/* Top accent */}
                <div
                  className={`absolute left-0 top-0 h-1 w-full ${item.accent} opacity-80`}
                />

                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.bg} ${item.color} transition-transform duration-300 group-hover:rotate-[-5deg] group-hover:scale-110`}
                  >
                    <Icon size={24} strokeWidth={1.9} />
                  </div>

                  <ArrowUpRight
                    size={19}
                    className="text-slate-300 transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-violet-500"
                  />
                </div>

                <div className="mt-6">
                  <h3 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                    {item.value.toLocaleString("en-US")}
                    <span className="text-violet-600">+</span>
                  </h3>

                  <p className="mt-2 text-sm font-semibold text-slate-500">
                    {item.label}
                  </p>
                </div>

                <div className="mt-5 h-px w-full bg-slate-100" />

                <p className="mt-3 text-xs font-medium text-slate-400">
                  Growing with KajPabo
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
