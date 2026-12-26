import Image from "next/image";
import Link from "next/link";
import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Clock3,
  MapPin,
} from "lucide-react";
import {
  assetUrl,
  card,
  container,
  section,
  SectionHeading,
  EmptyState,
  Meta,
  Tags,
  outline,
} from "./HomeUI.tsx";

interface Company {
  id: string;
  name: string;
  logoUrl?: string | null;
  website?: string | null;
  industry?: string | null;
  size?: string | null;
  district?: string | null;
  verified?: boolean;
}
interface Job {
  id: string;
  slug: string;
  title: string;
  description: string;
  companyId?: string | null;
  company?: Company | null;
  companyName?: string;
  categoryName?: string | null;
  location: string;
  jobType: string;
  salary: string;
  createdAt: string;
  skills?: string[];
}
interface FeaturedJobsProps {
  jobs: Job[];
}
function CompanyLogo({
  name,
  logoUrl,
}: {
  name: string;
  logoUrl?: string | null;
}) {
  const logo = assetUrl(logoUrl);
  return (
    <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-violet-700">
      {logo ? (
        <Image
          src={logo}
          alt={name + " logo"}
          fill
          sizes="48px"
          unoptimized
          className="object-contain p-1.5"
        />
      ) : (
        <Building2 size={23} />
      )}
    </div>
  );
}
export default function FeaturedJobs({ jobs }: FeaturedJobsProps) {
  return (
    <section id="featured-jobs" className={section + " bg-white"}>
      <div className={container}>
        <SectionHeading
          title="Featured jobs"
          description="Discover roles that match your experience and ambitions."
          href="/jobs"
          action="Explore all jobs"
        />
        {jobs.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:gap-5">
            {jobs.map((job) => {
              const name = job.company?.name || job.companyName || "Employer";
              return (
                <article
                  key={job.id}
                  className={card + " flex min-w-0 flex-col p-5 sm:p-6"}
                >
                  <div className="flex items-start gap-3">
                    <CompanyLogo name={name} logoUrl={job.company?.logoUrl} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-700">
                          {name}
                        </p>
                        {job.company?.verified && (
                          <CheckCircle2
                            size={15}
                            aria-label="Verified company"
                            className="shrink-0 text-blue-600"
                          />
                        )}
                      </div>
                      <Link
                        href={`/jobs/${job.slug}`}
                        className="mt-1 block text-lg font-bold leading-snug text-slate-950 hover:text-violet-700 sm:text-xl"
                      >
                        {job.title}
                      </Link>
                    </div>
                    {job.jobType && (
                      <span className="max-w-[40%] shrink-0 rounded-md bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold capitalize text-emerald-700">
                        {job.jobType.toLowerCase().replaceAll("_", " ")}
                      </span>
                    )}
                  </div>
                  <div className="mt-4">
                    <Meta>
                      <span className="flex items-center gap-1.5">
                        <MapPin size={15} />
                        {job.location}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock3 size={15} />
                        {job.createdAt || "Recently posted"}
                      </span>
                      {job.categoryName && <span>{job.categoryName}</span>}
                    </Meta>
                  </div>
                  <p className="my-4 line-clamp-2 text-sm leading-6 text-slate-600">
                    {job.description}
                  </p>
                  <Tags items={job.skills} limit={4} />
                  <div className="mt-auto">
                    <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">
                          Salary offered
                        </p>
                        <p className="mt-1 break-words text-base font-bold text-slate-950 sm:text-lg">
                          {job.salary || "Negotiable"}
                        </p>
                      </div>
                      <Link href={`/jobs/${job.slug}`} className={outline}>
                        View details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={BriefcaseBusiness}
            title="No featured jobs yet"
            description="New job opportunities will appear here when published."
            href="/jobs"
            action="Browse jobs"
          />
        )}
      </div>
    </section>
  );
}
