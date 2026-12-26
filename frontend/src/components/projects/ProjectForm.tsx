"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import { useProjectStore } from "@/modules/projects/project.store";
import type {
  Project,
  CreateProjectPayload,
} from "@/modules/projects/project.types";

interface Props {
  initialData?: Project;
  onSuccess: (project: Project) => void;
}

function toLocalDateTime(value: string | null | undefined) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function ProjectForm({ initialData, onSuccess }: Props) {
  const { createProject, updateProject, submitting, error } = useProjectStore();

  const [form, setForm] = useState({
    title: initialData?.title ?? "",
    description: initialData?.description ?? "",
    category: initialData?.category ?? "",
    skills: initialData?.skills.join(", ") ?? "",
    budgetMin:
      initialData?.budgetMin != null ? String(initialData.budgetMin) : "",
    budgetMax:
      initialData?.budgetMax != null ? String(initialData.budgetMax) : "",
    deadline: toLocalDateTime(initialData?.deadline),
  });

  const [validationError, setValidationError] = useState("");

  function updateField(field: keyof typeof form, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setValidationError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (form.title.trim().length < 5) {
      setValidationError("Title must contain at least 5 characters.");
      return;
    }

    if (form.description.trim().length < 30) {
      setValidationError("Description must contain at least 30 characters.");
      return;
    }

    const skills = form.skills
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (skills.length > 30) {
      setValidationError("Maximum 30 skills are allowed.");
      return;
    }

    const budgetMin = form.budgetMin.trim() ? Number(form.budgetMin) : null;

    const budgetMax = form.budgetMax.trim() ? Number(form.budgetMax) : null;

    const maxBudget = 1_000_000_000;

    if (
      (budgetMin !== null &&
        (!Number.isFinite(budgetMin) ||
          budgetMin < 0 ||
          budgetMin > maxBudget)) ||
      (budgetMax !== null &&
        (!Number.isFinite(budgetMax) || budgetMax < 0 || budgetMax > maxBudget))
    ) {
      setValidationError("Enter valid project budgets.");
      return;
    }

    if (budgetMin !== null && budgetMax !== null && budgetMin > budgetMax) {
      setValidationError("Minimum budget cannot exceed maximum budget.");
      return;
    }

    const deadline = form.deadline ? new Date(form.deadline) : null;

    if (deadline && Number.isNaN(deadline.getTime())) {
      setValidationError("Enter a valid deadline.");
      return;
    }

    if (deadline && deadline <= new Date()) {
      setValidationError("Deadline must be in the future.");
      return;
    }

    const payload: CreateProjectPayload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim() || null,
      skills,
      budgetMin,
      budgetMax,
      deadline: deadline?.toISOString() ?? null,
    };

    try {
      const result = initialData
        ? await updateProject(initialData.id, payload)
        : await createProject(payload);

      onSuccess(result);
    } catch {
      // Error is stored in Zustand.
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-semibold">
          Project Title *
        </label>
        <input
          required
          minLength={5}
          maxLength={180}
          value={form.title}
          onChange={(e) => updateField("title", e.target.value)}
          className={inputClass}
          placeholder="e.g. Build an ecommerce website"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold">
          Project Description *
        </label>
        <textarea
          required
          minLength={30}
          maxLength={20000}
          rows={8}
          value={form.description}
          onChange={(e) => updateField("description", e.target.value)}
          className={inputClass}
          placeholder="Explain the project requirements, scope and expected result..."
        />
        <p className="mt-1 text-right text-xs text-gray-400">
          {form.description.length}/20000
        </p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold">Category</label>
        <input
          maxLength={100}
          value={form.category}
          onChange={(e) => updateField("category", e.target.value)}
          className={inputClass}
          placeholder="e.g. Web Development"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold">
          Required Skills (comma separated)
        </label>
        <input
          value={form.skills}
          onChange={(e) => updateField("skills", e.target.value)}
          className={inputClass}
          placeholder="React, Next.js, Node.js, PostgreSQL"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold">
            Minimum Budget (BDT)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.budgetMin}
            onChange={(e) => updateField("budgetMin", e.target.value)}
            className={inputClass}
            placeholder="Minimum budget"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold">
            Maximum Budget (BDT)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.budgetMax}
            onChange={(e) => updateField("budgetMax", e.target.value)}
            className={inputClass}
            placeholder="Maximum budget"
          />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold">
          Application Deadline
        </label>
        <input
          type="datetime-local"
          value={form.deadline}
          onChange={(e) => updateField("deadline", e.target.value)}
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
        className="w-full rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting
          ? "Saving..."
          : initialData
            ? "Update Project"
            : "Save Project as Draft"}
      </button>
    </form>
  );
}
