import Link from "next/link";
import { ArrowRight, UserRound, CalendarDays } from "lucide-react";

interface Proposal {
  id: string;
  projectTitle: string;
  projectSlug: string;
  employeeName: string;
  bidAmount: string;
  deliveryTime: string;
}

interface RecentProposalsProps {
  proposals: Proposal[];
}

export default function RecentProposals({ proposals }: RecentProposalsProps) {
  return (
    <section className="container-main py-16">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h2 className="section-heading">Recent Marketplace Activity</h2>
          <p className="section-description mt-3">
            Discover projects receiving proposals from professionals.
          </p>
        </div>

        <Link
          href="/projects"
          className="flex items-center gap-2 text-sm font-semibold text-indigo"
        >
          Browse Projects <ArrowRight size={17} />
        </Link>
      </div>

      <div className="space-y-4">
        {proposals.map((proposal) => (
          <article
            key={proposal.id}
            className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <Link
                href={`/projects/${proposal.projectSlug}`}
                className="font-bold text-primary hover:text-indigo"
              >
                {proposal.projectTitle}
              </Link>

              <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                <UserRound size={16} />
                {proposal.employeeName}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <div>
                <p className="text-xs text-muted">Bid Amount</p>
                <p className="mt-1 font-bold text-indigo">
                  {proposal.bidAmount}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Delivery</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-primary">
                  <CalendarDays size={15} />
                  {proposal.deliveryTime}
                </p>
              </div>

              <Link
                href={`/projects/${proposal.projectSlug}`}
                className="text-sm font-semibold text-indigo"
              >
                View Project →
              </Link>
            </div>
          </article>
        ))}
      </div>

      {proposals.length === 0 && (
        <p className="card p-8 text-center text-sm text-muted">
          No recent proposals available.
        </p>
      )}
    </section>
  );
}
