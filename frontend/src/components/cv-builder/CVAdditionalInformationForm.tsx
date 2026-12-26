"use client";

import { useId, type ReactNode } from "react";
import { Award, FolderOpen, Languages, Plus, Quote } from "lucide-react";
import type {
  CVCertification,
  CVContent,
  CVLanguage,
  CVProject,
} from "@/modules/cv/cv.types";
import {
  CVDateField,
  CVDescriptionField,
  CVEntryCard,
  CVEntryError,
  CVTextField,
  CV_INPUT_CLASS,
  MAX_CV_ENTRIES,
} from "./CVEntryFields";
import CVTagInput from "./CVTagInput";

interface CVAdditionalInformationFormProps {
  content: CVContent;
  onChange: (content: CVContent) => void;
}

export function isCVHttpUrl(value?: string | null): boolean {
  const input = value?.trim() ?? "";
  if (!input) return true;
  if (input.length > 500) return false;
  try {
    const url = new URL(input);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function URLField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string | null;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const invalid = !isCVHttpUrl(value);

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>
      <input
        id={id}
        type="url"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        maxLength={500}
        placeholder="https://example.com"
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className={CV_INPUT_CLASS}
      />
      {invalid && (
        <div id={`${id}-error`} className="mt-1.5">
          <CVEntryError>Enter a valid HTTP or HTTPS URL.</CVEntryError>
        </div>
      )}
    </div>
  );
}

function EntryGroup({
  title,
  description,
  count,
  icon,
  addLabel,
  onAdd,
  children,
}: {
  title: string;
  description: string;
  count: number;
  icon: ReactNode;
  addLabel: string;
  onAdd: () => void;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm leading-5 text-slate-500">
              {description}
            </p>
            <p className="mt-1.5 text-xs tabular-nums text-slate-500">
              {count}/{MAX_CV_ENTRIES} entries
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={count >= MAX_CV_ENTRIES}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={15} aria-hidden="true" /> {addLabel}
        </button>
      </div>
      {count ? (
        <div className="space-y-3">{children}</div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-sm text-slate-500">
          No entries added yet.
        </p>
      )}
    </section>
  );
}

export default function CVAdditionalInformationForm({
  content,
  onChange,
}: CVAdditionalInformationFormProps) {
  const projects = content.projects ?? [];
  const certifications = content.certifications ?? [];
  const languages = content.languages ?? [];

  function updateProject(index: number, patch: Partial<CVProject>) {
    onChange({
      ...content,
      projects: projects.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });
  }

  function updateCertification(index: number, patch: Partial<CVCertification>) {
    onChange({
      ...content,
      certifications: certifications.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });
  }

  function updateLanguage(index: number, patch: Partial<CVLanguage>) {
    onChange({
      ...content,
      languages: languages.map((item, i) =>
        i === index ? { ...item, ...patch } : item,
      ),
    });
  }

  return (
    <section className="min-w-0 space-y-5">
      <header>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Additional information
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          Add optional projects, credentials, languages and professional
          references.
        </p>
      </header>

      <EntryGroup
        title="Projects"
        description="Showcase work that demonstrates your abilities."
        count={projects.length}
        icon={<FolderOpen size={19} aria-hidden="true" />}
        addLabel="Add project"
        onAdd={() => {
          if (projects.length >= MAX_CV_ENTRIES) return;
          onChange({
            ...content,
            projects: [
              ...projects,
              { name: "", description: "", technologies: [], projectUrl: "" },
            ],
          });
        }}
      >
        {projects.map((item, index) => (
          <CVEntryCard
            key={index}
            title={item.name.trim() || "New project"}
            subtitle="Project details"
            icon={<FolderOpen size={18} />}
            removeLabel={`Remove project ${index + 1}`}
            onRemove={() =>
              onChange({
                ...content,
                projects: projects.filter((_, i) => i !== index),
              })
            }
          >
            <CVTextField
              label="Project name"
              value={item.name}
              onChange={(name) => updateProject(index, { name })}
              placeholder="e.g. E-commerce platform"
              maxLength={150}
              required
            />
            <CVDescriptionField
              label="Project description"
              value={item.description}
              onChange={(description) => updateProject(index, { description })}
              maxLength={1500}
              rows={3}
              placeholder="Describe the project and your contribution..."
            />
            <CVTagInput
              label="Technologies"
              value={item.technologies ?? []}
              onChange={(technologies) =>
                updateProject(index, { technologies })
              }
              maxItems={30}
              maxLength={50}
              placeholder="e.g. Next.js, PostgreSQL, Figma"
            />
            <URLField
              label="Project URL"
              value={item.projectUrl}
              onChange={(projectUrl) => updateProject(index, { projectUrl })}
            />
          </CVEntryCard>
        ))}
      </EntryGroup>

      <EntryGroup
        title="Certifications"
        description="Include relevant courses and qualifications."
        count={certifications.length}
        icon={<Award size={19} aria-hidden="true" />}
        addLabel="Add certification"
        onAdd={() => {
          if (certifications.length >= MAX_CV_ENTRIES) return;
          onChange({
            ...content,
            certifications: [
              ...certifications,
              {
                name: "",
                issuingOrganization: "",
                issueDate: "",
                credentialUrl: "",
              },
            ],
          });
        }}
      >
        {certifications.map((item, index) => (
          <CVEntryCard
            key={index}
            title={item.name.trim() || "New certification"}
            subtitle={item.issuingOrganization?.trim() || "Credential details"}
            icon={<Award size={18} />}
            removeLabel={`Remove certification ${index + 1}`}
            onRemove={() =>
              onChange({
                ...content,
                certifications: certifications.filter((_, i) => i !== index),
              })
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <CVTextField
                label="Certification name"
                value={item.name}
                onChange={(name) => updateCertification(index, { name })}
                maxLength={200}
                placeholder="e.g. Web Development Certificate"
                required
              />
              <CVTextField
                label="Issuing organization"
                value={item.issuingOrganization}
                onChange={(issuingOrganization) =>
                  updateCertification(index, { issuingOrganization })
                }
                maxLength={200}
                placeholder="Institution or provider"
              />
              <CVDateField
                label="Issue date"
                value={item.issueDate}
                onChange={(issueDate) =>
                  updateCertification(index, { issueDate })
                }
              />
              <URLField
                label="Credential URL"
                value={item.credentialUrl}
                onChange={(credentialUrl) =>
                  updateCertification(index, { credentialUrl })
                }
              />
            </div>
          </CVEntryCard>
        ))}
      </EntryGroup>

      <EntryGroup
        title="Languages"
        description="Mention languages you can use and your proficiency."
        count={languages.length}
        icon={<Languages size={19} aria-hidden="true" />}
        addLabel="Add language"
        onAdd={() => {
          if (languages.length >= MAX_CV_ENTRIES) return;
          onChange({
            ...content,
            languages: [...languages, { name: "", proficiency: "" }],
          });
        }}
      >
        {languages.map((item, index) => (
          <CVEntryCard
            key={index}
            title={item.name.trim() || "New language"}
            subtitle={item.proficiency?.trim() || "Language details"}
            icon={<Languages size={18} />}
            removeLabel={`Remove language ${index + 1}`}
            onRemove={() =>
              onChange({
                ...content,
                languages: languages.filter((_, i) => i !== index),
              })
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <CVTextField
                label="Language"
                value={item.name}
                onChange={(name) => updateLanguage(index, { name })}
                maxLength={100}
                placeholder="e.g. Bangla"
                required
              />
              <CVTextField
                label="Proficiency"
                value={item.proficiency}
                onChange={(proficiency) =>
                  updateLanguage(index, { proficiency })
                }
                maxLength={50}
                placeholder="e.g. Native, Fluent, Intermediate"
              />
            </div>
          </CVEntryCard>
        ))}
      </EntryGroup>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
            <Quote size={19} aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">References</h3>
            <p className="mt-1 text-sm text-slate-500">
              Optional — include contact information only with their permission.
            </p>
          </div>
        </div>
        <CVDescriptionField
          label="Professional references"
          value={content.references}
          onChange={(references) => onChange({ ...content, references })}
          maxLength={1000}
          rows={4}
          placeholder="Reference name, designation, organization and contact details..."
        />
      </section>
    </section>
  );
}
