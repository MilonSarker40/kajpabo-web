"use client";

import { useParams } from "next/navigation";
import Link from "next/link";

import ProposalList from "@/components/projects/ProposalList";

export default function ClientProjectProposalsPage() {
  const params = useParams<{ id: string }>();

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/dashboard/client/projects"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to My Projects
        </Link>

        <h1 className="mt-5 text-2xl font-bold text-gray-900">
          Project Proposals
        </h1>

        <p className="mb-6 mt-2 text-sm text-gray-500">
          Review employee bids and choose the right professional.
        </p>

        <ProposalList projectId={params.id} />
      </div>
    </main>
  );
}
