import { Building2, BriefcaseBusiness } from "lucide-react";

interface Company {
  id: string;
  slug: string;
  name: string;
  industry: string;
  jobsCount: number;
  logoUrl?: string | null;
}

interface TopCompaniesProps {
  companies: Company[];
}

export default function TopCompanies({ companies }: TopCompaniesProps) {
  return (
    <section className="container-main py-16">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h2 className="section-heading">Top Companies</h2>
          <p className="section-description mt-3">
            Explore companies hiring talented professionals.
          </p>
        </div>


      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {companies.map((company) => (
          <article
            key={company.id}
            className="card p-5"
          >
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-indigo-light text-indigo">
              {company.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt={`${company.name} logo`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Building2 size={25} />
              )}
            </div>

            <h3 className="mt-4 font-bold text-primary">{company.name}</h3>

            <p className="mt-1 text-sm text-muted">{company.industry}</p>

            <div className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-xs text-muted">
              <BriefcaseBusiness size={15} />
              {company.jobsCount} Active Jobs
            </div>
          </article>
        ))}
      </div>

      {companies.length === 0 && (
        <p className="card p-8 text-center text-sm text-muted">
          No companies available.
        </p>
      )}
    </section>
  );
}
