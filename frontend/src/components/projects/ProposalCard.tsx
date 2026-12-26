"use client";

import { useState } from "react";

import type { Proposal } from "@/modules/projects/project.types";
import { useProjectStore } from "@/modules/projects/project.store";

import ProposalStatusBadge from "./ProposalStatusBadge";

interface Props {
  proposal: Proposal;
  projectId: string;
}

export default function ProposalCard({ proposal, projectId }: Props) {
  const [busy, setBusy] = useState(false);
  const decideProposal = useProjectStore((state) => state.decideProposal);

  async function decide(status: "ACCEPTED" | "REJECTED") {
    const message =
      status === "ACCEPTED"
        ? "Accept this proposal? Other pending proposals will be rejected."
        : "Reject this proposal?";

    if (!window.confirm(message)) return;

    setBusy(true);

    try {
      await decideProposal(projectId, proposal.id, { status });
    } catch {
      // Error is stored in Zustand.
    } finally {
      setBusy(false);
    }
  }

  const employee = proposal.employee;

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            {employee?.name || "Employee"}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {employee?.profile?.headline || "Professional"}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {employee?.profile?.district || ""}
          </p>
        </div>

        <ProposalStatusBadge status={proposal.status} />
      </div>

      <div className="my-5 grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-gray-500">Proposed Budget</p>
          <p className="mt-1 font-bold text-gray-900">
            BDT {Number(proposal.proposedBudget).toLocaleString("en-BD")}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">Delivery Time</p>
          <p className="mt-1 font-bold text-gray-900">
            {proposal.deliveryDays} days
          </p>
        </div>
      </div>

      <h4 className="text-sm font-bold text-gray-900">Cover Letter</h4>

      <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-gray-600">
        {proposal.coverLetter}
      </p>

      {employee?.profile?.skills && employee.profile.skills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {employee.profile.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-md bg-blue-50 px-2.5 py-1 text-xs text-blue-700"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      {proposal.status === "PENDING" && (
        <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => decide("REJECTED")}
            className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            Reject
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => decide("ACCEPTED")}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? "Processing..." : "Accept Proposal"}
          </button>
        </div>
      )}
    </article>
  );
}
