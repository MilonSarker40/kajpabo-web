"use client";

import { Wrench } from "lucide-react";
import CVTagInput from "./CVTagInput";

interface CVSkillsFormProps {
  value: string[];
  onChange: (value: string[]) => void;
}

export const MAX_CV_SKILLS = 50;
export const MAX_CV_SKILL_LENGTH = 100;

export default function CVSkillsForm({ value, onChange }: CVSkillsFormProps) {
  return (
    <section className="min-w-0 space-y-5">
      <header className="flex gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
          <Wrench size={22} aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Professional skills
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Add relevant technical, practical and interpersonal skills.
          </p>
        </div>
      </header>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <CVTagInput
          value={value}
          onChange={onChange}
          label="Your skills"
          placeholder="e.g. React, Communication, Microsoft Excel"
          maxItems={MAX_CV_SKILLS}
          maxLength={MAX_CV_SKILL_LENGTH}
        />
      </div>
    </section>
  );
}
