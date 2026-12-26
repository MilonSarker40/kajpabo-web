import Link from "next/link";
import {
  FolderKanban,
  ArrowRight,
  ArrowUpRight,
  Users,
  Wallet,
  Sparkles,
  BriefcaseBusiness,
} from "lucide-react";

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
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#f4efff] via-[#faf8ff] to-[#eeeaff] py-16 sm:py-20 lg:py-24">
      {/* Background Decorations */}
      <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-purple-300/20 blur-[110px]" />

      <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-indigo-300/20 blur-[110px]" />

      {/* Background Pattern */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.035]">
        <div
          className="h-full w-full"
          style={{
            backgroundImage:
              "radial-gradient(circle, #6d28d9 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="container-main relative z-10">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end lg:mb-12">
          <div className="max-w-2xl">
            {/* Badge */}
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-wider text-purple-700 shadow-sm">
              <Sparkles size={15} />
              Explore Opportunities
            </span>

            {/* Heading */}
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#17143b] sm:text-4xl lg:text-5xl">
              Featured
              <span className="block bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Projects
              </span>
            </h2>

            {/* Description */}
            <p className="mt-4 max-w-xl text-sm leading-7 text-gray-600 sm:text-base">
              Discover exciting freelance projects, showcase your skills, and
              work with clients to build your professional future.
            </p>
          </div>

          {/* View All */}
          <Link
            href="/projects"
            className="group inline-flex w-fit items-center gap-2 rounded-full border border-purple-200 bg-white px-6 py-3 text-sm font-bold text-purple-700 shadow-sm transition-all duration-300 hover:border-purple-600 hover:bg-purple-600 hover:text-white hover:shadow-lg hover:shadow-purple-200"
          >
            Explore All Projects
            <ArrowRight
              size={18}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          /* Empty State */
          <div className="rounded-3xl border border-purple-100 bg-white/80 px-6 py-16 text-center shadow-sm backdrop-blur-md">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
              <FolderKanban size={30} />
            </div>

            <h3 className="mt-5 text-xl font-bold text-[#17143b]">
              No Featured Projects Yet
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              Exciting freelance opportunities will appear here. Check back soon
              to discover new projects.
            </p>

            <Link
              href="/projects"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-purple-700"
            >
              Explore Projects
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {projects.map((project) => (
              <article
                key={project.id}
                className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white bg-white/90 p-5 shadow-sm backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 hover:border-purple-200 hover:shadow-xl hover:shadow-purple-200/50 sm:p-6"
              >
                {/* Card Decoration */}
                <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-purple-100/50 transition-transform duration-500 group-hover:scale-150" />

                {/* Card Top */}
                <div className="relative flex items-center justify-between">
                  {/* Project Icon */}
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-100 to-indigo-100 text-purple-700 transition-all duration-300 group-hover:scale-110 group-hover:from-purple-600 group-hover:to-indigo-600 group-hover:text-white">
                    <FolderKanban size={27} strokeWidth={1.8} />
                  </div>

                  {/* Featured Badge */}
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700">
                    <Sparkles size={13} />
                    Featured
                  </span>
                </div>

                {/* Project Title */}
                <Link
                  href={`/projects/${project.slug}`}
                  className="relative mt-6 block text-lg font-bold leading-snug text-[#17143b] transition-colors hover:text-purple-700"
                >
                  {project.title}
                </Link>

                {/* Description */}
                <p className="mt-3 line-clamp-3 min-h-[66px] text-sm leading-6 text-gray-500">
                  {project.description}
                </p>

                {/* Skills */}
                <div className="mt-5 flex flex-wrap gap-2">
                  {project.skills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-purple-100 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 transition-colors hover:bg-purple-100"
                    >
                      {skill}
                    </span>
                  ))}

                  {project.skills.length > 4 && (
                    <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600">
                      +{project.skills.length - 4}
                    </span>
                  )}
                </div>

                {/* Divider */}
                <div className="my-6 border-t border-dashed border-gray-200" />

                {/* Budget & Proposals */}
                <div className="mt-auto flex items-center justify-between gap-3">
                  {/* Budget */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Wallet size={15} className="text-purple-600" />
                      Project Budget
                    </div>

                    <p className="mt-2 truncate text-lg font-extrabold text-[#17143b]">
                      {project.budget}
                    </p>
                  </div>

                  {/* Proposals */}
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1.5 text-xs text-gray-500">
                      <Users size={15} className="text-purple-600" />
                      Proposals
                    </div>

                    <p className="mt-2 text-lg font-bold text-[#17143b]">
                      {project.proposalsCount.toLocaleString("en-US")}
                    </p>
                  </div>
                </div>

                {/* View Project Button */}
                <Link
                  href={`/projects/${project.slug}`}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-700 py-3.5 text-sm font-bold text-white shadow-md shadow-purple-200 transition-all duration-300 hover:from-purple-700 hover:to-indigo-700 hover:shadow-lg"
                >
                  View Project
                  <ArrowUpRight size={18} />
                </Link>
              </article>
            ))}
          </div>
        )}

        {/* Bottom Information */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-gray-500 sm:mt-12 sm:text-sm">
          <BriefcaseBusiness size={16} className="text-purple-600" />
          Find the right project and turn your skills into opportunities.
        </div>
      </div>
    </section>
  );
}
