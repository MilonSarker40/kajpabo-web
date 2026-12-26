"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useProjectStore } from "@/modules/projects/project.store";

interface Props {
  projectId: string;
}

export default function ProjectSubmitButton({ projectId }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const submitProject = useProjectStore((state) => state.submitProject);

  async function handleSubmit() {
    if (!window.confirm("Submit this project for admin approval?")) {
      return;
    }

    setBusy(true);

    try {
      await submitProject(projectId);
      router.refresh();
    } catch {
      // Error is stored in Zustand.
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleSubmit}
      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
    >
      {busy ? "Submitting..." : "Submit for Approval"}
    </button>
  );
}
