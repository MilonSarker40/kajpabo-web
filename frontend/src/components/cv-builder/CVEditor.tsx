"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  Eye,
  FolderOpen,
  GraduationCap,
  Palette,
  UserRound,
  Wrench,
} from "lucide-react";
import type { CVContent, CVTemplate } from "@/modules/cv/cv.types";
import CVPersonalInfoForm from "./CVPersonalInfoForm";
import CVExperienceForm from "./CVExperienceForm";
import CVEducationForm from "./CVEducationForm";
import CVSkillsForm, {
  MAX_CV_SKILLS,
  MAX_CV_SKILL_LENGTH,
} from "./CVSkillsForm";
import CVAdditionalInformationForm, {
  isCVHttpUrl,
} from "./CVAdditionalInformationForm";
import CVTemplateSelector from "./CVTemplateSelector";
import CVPreview from "./CVPreview";
import {
  getCVDateError,
  getCVDateRangeError,
  MAX_CV_ENTRIES,
} from "./CVEntryFields";

interface CVEditorProps {
  initialContent: CVContent;
  template: CVTemplate;
  onChange: (content: CVContent) => void;
  onTemplateChange: (template: CVTemplate) => void;
}

const STEPS = [
  { title: "Personal information", icon: UserRound },
  { title: "Work experience", icon: BriefcaseBusiness },
  { title: "Education", icon: GraduationCap },
  { title: "Skills", icon: Wrench },
  { title: "Additional information", icon: FolderOpen },
  { title: "Choose template", icon: Palette },
  { title: "Final preview", icon: Eye },
] as const;

const FINAL_STEP = STEPS.length - 1;

function normalizeContent(content: CVContent): CVContent {
  return {
    personalInfo: {
      fullName: content.personalInfo?.fullName ?? "",
      email: content.personalInfo?.email ?? "",
      phone: content.personalInfo?.phone ?? "",
      address: content.personalInfo?.address ?? "",
      city: content.personalInfo?.city ?? "",
      country: content.personalInfo?.country ?? "",
      professionalTitle: content.personalInfo?.professionalTitle ?? "",
      summary: content.personalInfo?.summary ?? "",
      photoUrl: content.personalInfo?.photoUrl ?? "",
    },
    experience: Array.isArray(content.experience) ? content.experience : [],
    education: Array.isArray(content.education) ? content.education : [],
    skills: Array.isArray(content.skills) ? content.skills : [],
    projects: Array.isArray(content.projects) ? content.projects : [],
    certifications: Array.isArray(content.certifications)
      ? content.certifications
      : [],
    languages: Array.isArray(content.languages) ? content.languages : [],
    references: content.references ?? "",
  };
}

type ValidationIssue = { step: number; message: string };
type TextRule = [
  label: string,
  value: string | null | undefined,
  max: number,
  min?: number,
];

function checkText(rules: TextRule[]): string {
  for (const [label, value, max, min = 0] of rules) {
    const length = (value ?? "").trim().length;
    if (length < min)
      return `${label} must contain at least ${min} characters.`;
    if (length > max) return `${label} cannot exceed ${max} characters.`;
  }
  return "";
}

// Returns the first problem in steps 0 through throughStep (inclusive).
// Parent create/edit pages can also call this before saving or exporting.
export function getCVValidationIssue(
  input: CVContent,
  throughStep = FINAL_STEP,
): ValidationIssue | null {
  const content = normalizeContent(input);
  const p = content.personalInfo;
  const issue = (step: number, message: string) => ({ step, message });

  if (throughStep >= 0) {
    const error = checkText([
      ["Full name", p.fullName, 100, 2],
      ["Phone", p.phone, 30],
      ["Address", p.address, 255],
      ["City", p.city, 100],
      ["Country", p.country, 100],
      ["Professional title", p.professionalTitle, 150],
      ["Professional summary", p.summary, 2000],
    ]);
    if (error) return issue(0, error);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()))
      return issue(0, "Enter a valid email address.");
    if (!isCVHttpUrl(p.photoUrl))
      return issue(
        0,
        "Use a valid HTTP or HTTPS photo URL, or remove the photo.",
      );
  }

  if (throughStep >= 1) {
    if (content.experience.length > MAX_CV_ENTRIES)
      return issue(1, "A maximum of 20 experience entries is allowed.");
    for (const [index, item] of content.experience.entries()) {
      const end = item.currentlyWorking ? null : item.endDate;
      const error =
        checkText([
          ["Company", item.company, 200, 2],
          ["Job title", item.position, 150, 2],
          ["Employment type", item.employmentType, 100],
          ["Location", item.location, 150],
          ["Description", item.description, 2000],
          ["Start date", item.startDate, 30],
          ["End date", item.endDate, 30],
        ]) ||
        getCVDateError(item.startDate) ||
        getCVDateError(end) ||
        getCVDateRangeError(item.startDate, end);
      if (error) return issue(1, `Experience ${index + 1}: ${error}`);
    }
  }

  if (throughStep >= 2) {
    if (content.education.length > MAX_CV_ENTRIES)
      return issue(2, "A maximum of 20 education entries is allowed.");
    for (const [index, item] of content.education.entries()) {
      const error =
        checkText([
          ["Institution", item.institution, 200, 2],
          ["Degree", item.degree, 150, 2],
          ["Field of study", item.fieldOfStudy, 150],
          ["Description", item.description, 1000],
          ["Start date", item.startDate, 30],
          ["End date", item.endDate, 30],
        ]) ||
        getCVDateError(item.startDate) ||
        getCVDateError(item.endDate) ||
        getCVDateRangeError(item.startDate, item.endDate);
      if (error) return issue(2, `Education ${index + 1}: ${error}`);
    }
  }

  if (throughStep >= 3) {
    if (content.skills.length > MAX_CV_SKILLS)
      return issue(3, `Add no more than ${MAX_CV_SKILLS} skills.`);
    if (
      content.skills.some(
        (skill) => !skill.trim() || skill.trim().length > MAX_CV_SKILL_LENGTH,
      )
    )
      return issue(
        3,
        `Each skill must contain 1–${MAX_CV_SKILL_LENGTH} characters.`,
      );
  }

  if (throughStep >= 4) {
    if (
      [content.projects, content.certifications, content.languages].some(
        (list) => list.length > MAX_CV_ENTRIES,
      )
    )
      return issue(4, "Add no more than 20 entries per section.");

    for (const [index, item] of content.projects.entries()) {
      const error = checkText([
        ["Project name", item.name, 150, 2],
        ["Description", item.description, 1500],
      ]);
      if (error) return issue(4, `Project ${index + 1}: ${error}`);
      if (!isCVHttpUrl(item.projectUrl))
        return issue(
          4,
          `Project ${index + 1}: Enter a valid HTTP or HTTPS URL.`,
        );
      const technologies = item.technologies ?? [];
      if (
        technologies.length > 30 ||
        technologies.some((tag) => !tag.trim() || tag.trim().length > 50)
      )
        return issue(
          4,
          `Project ${index + 1}: Add up to 30 technologies, each 1–50 characters.`,
        );
    }
    for (const [index, item] of content.certifications.entries()) {
      const error =
        checkText([
          ["Certification name", item.name, 200, 2],
          ["Issuing organization", item.issuingOrganization, 200],
          ["Issue date", item.issueDate, 30],
        ]) || getCVDateError(item.issueDate);
      if (error) return issue(4, `Certification ${index + 1}: ${error}`);
      if (!isCVHttpUrl(item.credentialUrl))
        return issue(
          4,
          `Certification ${index + 1}: Enter a valid HTTP or HTTPS URL.`,
        );
    }
    for (const [index, item] of content.languages.entries()) {
      const error = checkText([
        ["Language", item.name, 100, 2],
        ["Proficiency", item.proficiency, 50],
      ]);
      if (error) return issue(4, `Language ${index + 1}: ${error}`);
    }
    const error = checkText([["References", content.references, 1000]]);
    if (error) return issue(4, error);
  }

  return null;
}

export default function CVEditor({
  initialContent,
  template,
  onChange,
  onTemplateChange,
}: CVEditorProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLDivElement>(null);
  const content = normalizeContent(initialContent);
  const progress = Math.round(((currentStep + 1) / STEPS.length) * 100);

  function updateContent(next: CVContent) {
    setError("");
    onChange(normalizeContent(next));
  }

  function goToStep(target: number) {
    if (target < 0 || target > FINAL_STEP || target === currentStep) return;
    if (target > currentStep) {
      const invalid = getCVValidationIssue(content, target - 1);
      if (invalid) {
        setCurrentStep(invalid.step);
        setError(invalid.message);
        headingRef.current?.scrollIntoView({ block: "start" });
        return;
      }
    }
    setError("");
    setCurrentStep(target);
    headingRef.current?.scrollIntoView({ block: "start" });
  }

  function renderStep() {
    switch (currentStep) {
      case 0:
        return (
          <CVPersonalInfoForm
            value={content.personalInfo}
            onChange={(personalInfo) =>
              updateContent({ ...content, personalInfo })
            }
          />
        );
      case 1:
        return (
          <CVExperienceForm
            value={content.experience}
            onChange={(experience) => updateContent({ ...content, experience })}
          />
        );
      case 2:
        return (
          <CVEducationForm
            value={content.education}
            onChange={(education) => updateContent({ ...content, education })}
          />
        );
      case 3:
        return (
          <CVSkillsForm
            value={content.skills}
            onChange={(skills) => updateContent({ ...content, skills })}
          />
        );
      case 4:
        return (
          <CVAdditionalInformationForm
            content={content}
            onChange={updateContent}
          />
        );
      case 5:
        return (
          <CVTemplateSelector
            value={template}
            onChange={onTemplateChange}
            content={content}
          />
        );
      case FINAL_STEP:
        return (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
            <Check size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Your CV is ready for review</h2>
              <p className="mt-1 text-sm leading-6">
                Check the details and layout before saving or exporting your CV.
              </p>
            </div>
          </div>
        );
      default:
        return null;
    }
  }

  return (
    <section ref={headingRef} className="min-w-0 scroll-mt-24 space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-slate-900">
            Step {currentStep + 1} of {STEPS.length}
          </span>
          <span className="text-sm font-semibold tabular-nums text-indigo-600">
            {progress}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="CV editor step progress"
          aria-valuemin={0}
          aria-valuemax={STEPS.length}
          aria-valuenow={currentStep + 1}
          className="h-1.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            style={{ width: `${progress}%` }}
            className="h-full rounded-full bg-indigo-600 transition-all duration-300 motion-reduce:transition-none"
          />
        </div>
        <nav aria-label="CV editor steps" className="mt-5">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            {STEPS.map(({ title, icon: Icon }, index) => {
              const active = index === currentStep;
              const complete =
                index < currentStep && !getCVValidationIssue(content, index);
              return (
                <li key={title} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => goToStep(index)}
                    aria-current={active ? "step" : undefined}
                    className={`flex h-full w-full items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 xl:flex-col xl:items-start ${active ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50"}`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg ${active ? "bg-indigo-600 text-white" : complete ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
                    >
                      {complete ? (
                        <Check size={16} aria-hidden="true" />
                      ) : (
                        <Icon size={16} aria-hidden="true" />
                      )}
                    </span>
                    <span className="leading-4">{title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <div className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="p-4 sm:p-6">
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-700"
            >
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}
          {renderStep()}

          {/* Keep a single full-size document mounted for PDF export. */}
          <div
            aria-hidden={currentStep !== FINAL_STEP}
            className={
              currentStep === FINAL_STEP
                ? "mt-5 overflow-x-auto rounded-xl bg-slate-100 p-3 sm:p-6"
                : "pointer-events-none fixed left-[-10000px] top-0 z-[-1] w-[794px]"
            }
          >
            <CVPreview
              content={content}
              template={template}
              previewId="cv-preview"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-slate-200 bg-slate-50/70 p-4 sm:p-5">
          <button
            type="button"
            onClick={() => goToStep(currentStep - 1)}
            disabled={currentStep === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Previous
          </button>
          {currentStep < FINAL_STEP ? (
            <button
              type="button"
              onClick={() => goToStep(currentStep + 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              {currentStep === FINAL_STEP - 1 ? "Review CV" : "Continue"}{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => goToStep(5)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Palette size={16} aria-hidden="true" /> Change template
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
