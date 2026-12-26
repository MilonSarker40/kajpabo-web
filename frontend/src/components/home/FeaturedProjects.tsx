import Link from "next/link";
import { FolderKanban, UsersRound, ArrowUpRight } from "lucide-react";
import {
  card,
  container,
  section,
  SectionHeading,
  EmptyState,
  Tags,
  outline,
} from "./HomeUI.tsx";
interface Project {
  id: string;
  slug: string;
  title: string;
  description: string;
  budget: string;
  proposalsCount: number;
  skills: string[];
}
interface FeaturedProjectsProps {
  projects: Project[];
}
export default function FeaturedProjects({ projects }: FeaturedProjectsProps) {
  return (
    <section className={section + " border-y border-slate-100 bg-slate-50/70"}>
      <div className={container}>
        <SectionHeading
          title="Featured freelance projects"
          description="Put your expertise to work on projects from businesses and clients."
          href="/projects"
          action="Explore all projects"
        />
        {projects.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-5">
            {projects.map((project) => (
              <article
                key={project.id}
                className={card + " flex min-w-0 flex-col p-5 sm:p-6"}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                    <FolderKanban size={23} />
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <UsersRound size={15} />
                    {project.proposalsCount.toLocaleString("en-BD")} proposals
                  </span>
                </div>
                <Link
                  href={`/projects/${project.slug}`}
                  className="mt-4 block text-xl font-bold leading-snug text-slate-950 hover:text-violet-700"
                >
                  {project.title}
                </Link>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                  {project.description}
                </p>
                <div className="my-4">
                  <Tags items={project.skills} limit={4} />
                </div>
                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Project budget
                    </p>
                    <p className="mt-1 font-bold text-emerald-700">
                      {project.budget || "Negotiable"}
                    </p>
                  </div>
                  <Link href={`/projects/${project.slug}`} className={outline}>
                    View project <ArrowUpRight size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FolderKanban}
            title="No featured projects yet"
            description="Published freelance projects will appear here."
            href="/projects"
            action="Explore projects"
          />
        )}
      </div>
    </section>
  );
}
