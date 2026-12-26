"use client";

import { useEffect } from "react";

import { useProjectStore } from "@/modules/projects/project.store";
import ProposalCard from "./ProposalCard";

interface Props {
  projectId: string;
}

export default function ProposalList({ projectId }: Props) {
  const { projectProposals, loading, error, fetchProjectProposals } =
    useProjectStore();

  useEffect(() => {
    void fetchProjectProposals(projectId).catch(() => undefined);
  }, [projectId, fetchProjectProposals]);

  if (loading) {
    return (
      <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500">
        Loading proposals...
      </div>
    );
  }

  if (error) {
    return (
      <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>
    );
  }

  if (projectProposals.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
        No proposals have been submitted yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {projectProposals.map((proposal) => (
        <ProposalCard
          key={proposal.id}
          proposal={proposal}
          projectId={projectId}
        />
      ))}
    </div>
  );
}
