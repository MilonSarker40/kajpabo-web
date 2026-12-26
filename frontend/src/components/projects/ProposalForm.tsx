"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

import { useProjectStore } from "@/modules/projects/project.store";

interface Props {
  projectId: string;
}

export default function ProposalForm({ projectId }: Props) {
  const router = useRouter();

  const { createProposal, submitting, error } = useProjectStore();

  const [coverLetter, setCoverLetter] = useState("");
  const [bidAmount, setBidAmount] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("7");
  const [validationError, setValidationError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(bidAmount);
    const days = Number(deliveryDays);

    if (coverLetter.trim().length < 20) {
      setValidationError("Cover letter must contain at least 20 characters.");
      return;
    }

    if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000_000) {
      setValidationError("Enter a valid bid amount.");
      return;
    }

    if (!Number.isInteger(days) || days < 1 || days > 365) {
      setValidationError("Delivery time must be between 1 and 365 days.");
      return;
    }

    try {
      await createProposal(projectId, {
        coverLetter: coverLetter.trim(),
        bidAmount: amount,
        deliveryDays: days,
      });

      router.push("/dashboard/employee/projects/proposals");
      router.refresh();
    } catch {
      // API error is stored in Zustand.
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-semibold">
          Cover Letter *
        </label>

        <textarea
          required
          minLength={20}
          maxLength={5000}
          rows={7}
          value={coverLetter}
          onChange={(e) => {
            setCoverLetter(e.target.value);
            setValidationError("");
          }}
          className={inputClass}
          placeholder="Explain why you are suitable for this project..."
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold">
          Your Bid Amount (BDT) *
        </label>

        <input
          type="number"
          required
          min="0"
          max="1000000000"
          step="0.01"
          value={bidAmount}
          onChange={(e) => {
            setBidAmount(e.target.value);
            setValidationError("");
          }}
          className={inputClass}
          placeholder="Enter your total project bid"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold">
          Delivery Time (Days) *
        </label>

        <input
          type="number"
          required
          min="1"
          max="365"
          value={deliveryDays}
          onChange={(e) => {
            setDeliveryDays(e.target.value);
            setValidationError("");
          }}
          className={inputClass}
        />
      </div>

      {(validationError || error) && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {validationError || error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? "Submitting..." : "Submit Proposal"}
      </button>
    </form>
  );
}
