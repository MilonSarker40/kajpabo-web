"use client";

import { useRef, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { canDeleteSkill } from "@/modules/skills/skill.constants";
import { useSkillStore } from "@/modules/skills/skill.store";
import type { SkillStatus } from "@/modules/skills/skill.types";

// Existing <DeleteSkillButton id={skill.id} /> calls remain valid.
interface Props {
  id: string;
  title?: string;
  status?: SkillStatus;
  disabled?: boolean;
}

export default function DeleteSkillButton({
  id,
  title,
  status,
  disabled = false,
}: Props) {
  const deleteSkill = useSkillStore((state) => state.deleteSkill);
  const submitting = useSkillStore((state) => state.submitting);
  const storedStatus = useSkillStore(
    (state) => state.mySkills.find((item) => item.id === id)?.status,
  );

  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const currentStatus = storedStatus ?? status;

  // Match the My Skills workflow: pending services are under review.
  const canDelete =
    currentStatus === undefined || canDeleteSkill(currentStatus);
  const unavailable =
    disabled || busy || submitting || !id.trim() || !canDelete;

  async function handleDelete() {
    if (unavailable || busyRef.current) return;

    // Check the latest store state before opening the confirmation dialog.
    const state = useSkillStore.getState();
    const latestStatus =
      state.mySkills.find((item) => item.id === id)?.status ?? status;

    if (
      state.submitting ||
      (latestStatus !== undefined && !canDeleteSkill(latestStatus))
    ) {
      return;
    }

    const serviceName = title?.trim() ? `"${title.trim()}"` : "this service";

    if (!window.confirm(`Delete ${serviceName}? This action cannot be undone.`))
      return;

    busyRef.current = true;
    setBusy(true);

    try {
      await deleteSkill(id);

      // Zustand removes the record from the relevant lists on success.
      toast.success("Skill service deleted successfully.");
    } catch (error) {
      const message = useSkillStore.getState().error;
      toast.error(
        message ||
          (error instanceof Error
            ? error.message
            : "Unable to delete service."),
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleDelete()}
      disabled={unavailable}
      aria-busy={busy}
      aria-label={title ? `Delete ${title}` : "Delete service"}
      title={
        !canDelete ? "Services under review cannot be deleted here." : undefined
      }
      className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-500 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? (
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      ) : (
        <Trash2 size={16} aria-hidden="true" />
      )}
      {busy ? "Deleting..." : "Delete"}
    </button>
  );
}
