import Image from "next/image";
import { Building2, BriefcaseBusiness } from "lucide-react";
import { assetUrl, container, section, SectionHeading, card } from "./HomeUI";
interface Company {
  id: string;
  slug: string;
  name: string;
  industry: string;
  jobsCount: number;
  logoUrl?: string | null;
}
export default function TopCompanies({ companies }: { companies: Company[] }) {
  if (!companies.length) return null;
  return (
    <section className={section + " bg-white"}>
      <div className={container}>
        <SectionHeading
          title="Top companies"
          description="Explore companies hiring talented professionals."
          href="/companies"
          action="Browse companies"
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {companies.map((c) => (
            <article key={c.id} className={card + " p-5"}>
              <div className="relative flex size-14 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 text-violet-700">
                {assetUrl(c.logoUrl) ? (
                  <Image
                    src={assetUrl(c.logoUrl)!}
                    alt={c.name + " logo"}
                    fill
                    sizes="56px"
                    unoptimized
                    className="object-contain p-1"
                  />
                ) : (
                  <Building2 size={25} />
                )}
              </div>
              <h3 className="mt-4 font-bold text-slate-950">{c.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{c.industry}</p>
              <p className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-sm font-medium text-slate-600">
                <BriefcaseBusiness size={15} />
                {c.jobsCount} active jobs
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
