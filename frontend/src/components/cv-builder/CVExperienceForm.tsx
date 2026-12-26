"use client";

import { useId } from "react";
import { BriefcaseBusiness, CalendarDays } from "lucide-react";
import type { CVEmploymentType, CVExperience } from "@/modules/cv/cv.types";
import {
  CVDateField,
  CVDescriptionField,
  CVEntryCard,
  CVEntryEmpty,
  CVEntryError,
  CVEntryHeader,
  CVTextField,
  CV_INPUT_CLASS,
  getCVDateRangeError,
  MAX_CV_ENTRIES,
} from "./CVEntryFields";

interface CVExperienceFormProps {
  value: CVExperience[];
  onChange: (value: CVExperience[]) => void;
}

const EMPLOYMENT_TYPES: { value: CVEmploymentType; label: string }[] = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "FREELANCE", label: "Freelance" },
];

function createEmptyExperience(): CVExperience {
  return {
    company: "",
    position: "",
    employmentType: "FULL_TIME",
    location: "",
    startDate: "",
    endDate: "",
    currentlyWorking: false,
    description: "",
  };
}

function EmploymentTypeField({
  value,
  onChange,
}: {
  value?: CVEmploymentType | null;
  onChange: (value: CVEmploymentType | null) => void;
}) {
  const id = useId();

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        Employment type
      </label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(event) => {
          const selected = EMPLOYMENT_TYPES.find(
            (item) => item.value === event.target.value,
          );
          onChange(selected?.value ?? null);
        }}
        className={CV_INPUT_CLASS}
      >
        <option value="">Select employment type</option>
        {EMPLOYMENT_TYPES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function CVExperienceForm({
  value,
  onChange,
}: CVExperienceFormProps) {
  function addExperience() {
    if (value.length >= MAX_CV_ENTRIES) return;
    onChange([...value, createEmptyExperience()]);
  }

  function updateExperience(index: number, patch: Partial<CVExperience>) {
    onChange(
      value.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }

  function removeExperience(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <section className="min-w-0 space-y-5">
      <CVEntryHeader
        title="Work experience"
        description="Highlight your employment history, responsibilities and meaningful achievements."
        icon={<BriefcaseBusiness size={21} aria-hidden="true" />}
        count={value.length}
        addLabel="Add experience"
        onAdd={addExperience}
      />

      {value.length === 0 ? (
        <CVEntryEmpty
          icon={<BriefcaseBusiness size={28} aria-hidden="true" />}
          title="No work experience added"
          description="Include past jobs, internships or freelance work. If you are a fresh graduate, you can skip this section."
          addLabel="Add experience"
          onAdd={addExperience}
        />
      ) : (
        <div className="space-y-4">
          {value.map((item, index) => {
            const currentlyWorking = Boolean(item.currentlyWorking);
            const dateError = currentlyWorking
              ? ""
              : getCVDateRangeError(item.startDate, item.endDate);

            return (
              <CVEntryCard
                key={index}
                title={item.position.trim() || "New experience"}
                subtitle={item.company.trim() || "Work experience"}
                icon={<BriefcaseBusiness size={19} aria-hidden="true" />}
                removeLabel={`Remove experience ${index + 1}`}
                onRemove={() => removeExperience(index)}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <CVTextField
                    label="Job title"
                    value={item.position}
                    onChange={(position) =>
                      updateExperience(index, { position })
                    }
                    placeholder="e.g. Frontend Developer"
                    maxLength={150}
                    required
                  />
                  <CVTextField
                    label="Company / organization"
                    value={item.company}
                    onChange={(company) => updateExperience(index, { company })}
                    placeholder="Company name"
                    maxLength={200}
                    required
                  />
                  <EmploymentTypeField
                    value={item.employmentType}
                    onChange={(employmentType) =>
                      updateExperience(index, { employmentType })
                    }
                  />
                  <CVTextField
                    label="Location"
                    value={item.location}
                    onChange={(location) =>
                      updateExperience(index, { location })
                    }
                    placeholder="e.g. Dhaka, Bangladesh"
                    maxLength={150}
                  />
                </div>

                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <CalendarDays
                      size={16}
                      className="text-indigo-600"
                      aria-hidden="true"
                    />{" "}
                    Employment period
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <CVDateField
                      label="Start date"
                      value={item.startDate}
                      onChange={(startDate) =>
                        updateExperience(index, { startDate })
                      }
                    />
                    {currentlyWorking ? (
                      <div>
                        <span className="mb-2 block text-sm font-medium text-slate-700">
                          End date
                        </span>
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                          Present
                        </div>
                      </div>
                    ) : (
                      <CVDateField
                        label="End date"
                        value={item.endDate}
                        onChange={(endDate) =>
                          updateExperience(index, { endDate })
                        }
                      />
                    )}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={currentlyWorking}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        updateExperience(index, {
                          currentlyWorking: checked,
                          endDate: checked ? "" : item.endDate,
                        });
                      }}
                      className="size-4 rounded accent-indigo-600"
                    />
                    I currently work here
                  </label>
                  {dateError && <CVEntryError>{dateError}</CVEntryError>}
                </div>

                <CVDescriptionField
                  label="Responsibilities and achievements"
                  value={item.description}
                  onChange={(description) =>
                    updateExperience(index, { description })
                  }
                  placeholder="Describe the responsibilities, projects and results that demonstrate your impact..."
                  maxLength={2000}
                />
              </CVEntryCard>
            );
          })}
        </div>
      )}

      {value.length >= MAX_CV_ENTRIES && (
        <p
          role="status"
          className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          You have reached the maximum of {MAX_CV_ENTRIES} experience entries.
        </p>
      )}
    </section>
  );
}
