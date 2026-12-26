"use client";

import { GraduationCap } from "lucide-react";
import type { CVEducation } from "@/modules/cv/cv.types";
import {
  CVDateField,
  CVDescriptionField,
  CVEntryCard,
  CVEntryEmpty,
  CVEntryError,
  CVEntryHeader,
  CVTextField,
  getCVDateRangeError,
  MAX_CV_ENTRIES,
} from "./CVEntryFields";

interface CVEducationFormProps {
  value: CVEducation[];
  onChange: (value: CVEducation[]) => void;
}

function createEmptyEducation(): CVEducation {
  return {
    institution: "",
    degree: "",
    fieldOfStudy: "",
    startDate: "",
    endDate: "",
    description: "",
  };
}

export default function CVEducationForm({
  value,
  onChange,
}: CVEducationFormProps) {
  function addEducation() {
    if (value.length >= MAX_CV_ENTRIES) return;
    onChange([...value, createEmptyEducation()]);
  }

  function updateEducation(index: number, patch: Partial<CVEducation>) {
    onChange(
      value.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  }

  function removeEducation(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <section className="min-w-0 space-y-5">
      <CVEntryHeader
        title="Education"
        description="List your academic qualifications, institutions and notable achievements."
        icon={<GraduationCap size={21} aria-hidden="true" />}
        count={value.length}
        addLabel="Add education"
        onAdd={addEducation}
      />

      {value.length === 0 ? (
        <CVEntryEmpty
          icon={<GraduationCap size={28} aria-hidden="true" />}
          title="No education added yet"
          description="Add your academic background so employers can understand your qualifications."
          addLabel="Add education"
          onAdd={addEducation}
        />
      ) : (
        <div className="space-y-4">
          {value.map((item, index) => {
            const dateError = getCVDateRangeError(item.startDate, item.endDate);

            return (
              // The key must not depend on an editable institution or degree.
              <CVEntryCard
                key={index}
                title={item.degree.trim() || "New education"}
                subtitle={item.institution.trim() || "Education entry"}
                icon={<GraduationCap size={19} aria-hidden="true" />}
                removeLabel={`Remove education ${index + 1}`}
                onRemove={() => removeEducation(index)}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <CVTextField
                    label="Degree / qualification"
                    value={item.degree}
                    onChange={(degree) => updateEducation(index, { degree })}
                    placeholder="e.g. Bachelor of Science"
                    maxLength={150}
                    required
                  />
                  <CVTextField
                    label="Institution"
                    value={item.institution}
                    onChange={(institution) =>
                      updateEducation(index, { institution })
                    }
                    placeholder="University, college or school"
                    maxLength={200}
                    required
                  />
                  <div className="sm:col-span-2">
                    <CVTextField
                      label="Field of study"
                      value={item.fieldOfStudy}
                      onChange={(fieldOfStudy) =>
                        updateEducation(index, { fieldOfStudy })
                      }
                      placeholder="e.g. Computer Science and Engineering"
                      maxLength={150}
                    />
                  </div>
                  <CVDateField
                    label="Start date"
                    value={item.startDate}
                    onChange={(startDate) =>
                      updateEducation(index, { startDate })
                    }
                  />
                  <CVDateField
                    label="End date"
                    value={item.endDate}
                    onChange={(endDate) => updateEducation(index, { endDate })}
                  />
                </div>

                {dateError && <CVEntryError>{dateError}</CVEntryError>}

                <CVDescriptionField
                  label="Academic achievements / description"
                  value={item.description}
                  onChange={(description) =>
                    updateEducation(index, { description })
                  }
                  placeholder="Relevant coursework, academic achievements, grades or activities..."
                  maxLength={1000}
                  rows={3}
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
          You have reached the maximum of {MAX_CV_ENTRIES} education entries.
        </p>
      )}
    </section>
  );
}
