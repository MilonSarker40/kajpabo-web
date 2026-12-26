import Link from "next/link";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  FolderKanban,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { container, section, card, SectionHeading } from "./HomeUI";
const paths = [
  {
    title: "Find a job",
    description: "Discover your next career opportunity.",
    href: "/jobs",
    icon: BriefcaseBusiness,
    color: "bg-violet-50 text-violet-700",
  },
  {
    title: "Find a project",
    description: "Work on freelance projects you enjoy.",
    href: "/projects",
    icon: FolderKanban,
    color: "bg-blue-50 text-blue-700",
  },
  {
    title: "Explore skills",
    description: "Connect with professional service providers.",
    href: "/skills",
    icon: Sparkles,
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Hire talent",
    description: "Find the right people for your business.",
    href: "/employees",
    icon: UsersRound,
    color: "bg-orange-50 text-orange-700",
  },
];
export default function OpportunitySection() {
  return (
    <section className={section + " bg-white"}>
      <div className={container}>
        <SectionHeading
          title="One platform, more possibilities."
          description="Choose the path that matches your ambition."
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {paths.map(({ title, description, href, icon: Icon, color }) => (
            <Link
              key={title}
              href={href}
              className={card + " group flex flex-col p-4 sm:p-6"}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={
                    "flex size-11 items-center justify-center rounded-xl " +
                    color
                  }
                >
                  <Icon size={23} />
                </span>
                <ArrowUpRight
                  size={18}
                  className="text-slate-400 group-hover:text-violet-700"
                />
              </div>
              <h3 className="mt-5 text-base font-bold text-slate-900 sm:text-lg">
                {title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
