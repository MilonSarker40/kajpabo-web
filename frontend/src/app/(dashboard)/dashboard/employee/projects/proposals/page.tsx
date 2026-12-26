"use client";

import { useEffect } from "react";
import Link from "next/link";

import { useProjectStore } from "@/modules/projects/project.store";
import ProposalStatusBadge from "@/components/projects/ProposalStatusBadge";

export default function EmployeeProposalsPage() {
  const { myProposals, loading, error, fetchMyProposals } = useProjectStore();

  useEffect(() => {
    void fetchMyProposals().catch(() => undefined);
  }, [fetchMyProposals]);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Proposals</h1>
            <p className="mt-2 text-sm text-gray-500">
              Track the proposals you submitted to projects.
            </p>
          </div>

          <Link
            href="/projects"
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Browse Projects
          </Link>
        </div>

        {error && (
          <p className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center text-sm text-gray-500">
            Loading proposals...
          </div>
        ) : myProposals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <h2 className="font-bold text-gray-900">
              No proposals submitted yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Browse open projects and submit your first proposal.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {myProposals.map((proposal) => (
              <article
                key={proposal.id}
                className="rounded-2xl border border-gray-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-gray-900">
                      {proposal.project?.title || "Project"}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Client:{" "}
                      {proposal.project?.client?.company?.name ||
                        proposal.project?.client?.name ||
                        "Client"}
                    </p>
                  </div>

                  <ProposalStatusBadge status={proposal.status} />
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-gray-500">Your Bid</p>
                    <p className="mt-1 font-bold text-gray-900">
                      BDT{" "}
                      {Number(proposal.proposedBudget).toLocaleString("en-BD")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Delivery</p>
                    <p className="mt-1 font-bold text-gray-900">
                      {proposal.deliveryDays} days
                    </p>
                  </div>
                </div>

                {proposal.project?.id && (
                  <Link
                    href={`/projects/${proposal.project.id}`}
                    className="mt-5 inline-block text-sm font-semibold text-blue-600 hover:underline"
                  >
                    View Project
                  </Link>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
