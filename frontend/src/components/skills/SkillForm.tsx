"use client";

import { useEffect, useRef, useState } from "react";

import type { FormEvent, ReactNode } from "react";

import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ClipboardCheck,
  ImageOff,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  GraduationCap,
  Languages,
  MapPin,
  Info,
  type LucideIcon,
  Wallet,
  X,
} from "lucide-react";

import { toast } from "sonner";

import skillApi, {
  validateSkillThumbnail,
  getSkillApiErrorMessage,
} from "@/modules/skills/skill.api";

import { useSkillStore } from "@/modules/skills/skill.store";

import { useJobCategoryStore } from "@/modules/job-categories/job-category.store";

import {
  DEFAULT_SKILL_CURRENCY,
  SKILL_LIMITS,
  SKILL_PRICING_TYPES,
  SKILL_WORK_MODES,
  canSubmitSkill,
  formatSkillPrice,
} from "@/modules/skills/skill.constants";

import type {
  CreateSkillDraftPayload,
  CreateSkillPayload,
  ServicePricingType,
  ServiceWorkMode,
  SkillService,
  WorkLocation,
} from "@/modules/skills/skill.types";

// ==========================================

// TYPES

// ==========================================

interface Props {
  initialData?: SkillService;

  onSuccess: (skill: SkillService) => void;
}

type Step = 1 | 2 | 3;

interface SkillFormState {
  title: string;

  category: string;

  description: string;

  skills: string[];

  experience: string[];

  education: string[];

  languages: string[];

  pricingType: ServicePricingType;

  hourlyRate: string;

  fixedPrice: string;

  currency: string;

  workMode: ServiceWorkMode;

  workLocations: WorkLocation[];

  coverImageUrl: string;

  requirements: string;

  deliverables: string;

  includedItems: string;

  deliveryDays: string;

  availability: string;
}

// ==========================================

// CONSTANTS

// ==========================================

const STEPS = [
  {
    id: 1,

    title: "Basic Information",

    icon: BriefcaseBusiness,
  },

  {
    id: 2,

    title: "Professional Details",

    icon: ClipboardCheck,
  },

  {
    id: 3,

    title: "Pricing & Delivery",

    icon: Wallet,
  },
] as const;

const MAX_PRICE = 9_999_999_999.99;

// ==========================================

// SHARED STYLES

// ==========================================

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100 disabled:opacity-70";

const sectionClass =
  "space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7";

const gridClass = "grid gap-5 sm:grid-cols-2";

const primaryClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

// ==========================================

// INITIAL FORM

// ==========================================

function createInitialForm(skill?: SkillService): SkillFormState {
  return {
    title: skill?.title ?? "",

    category: skill?.category ?? "",

    description: skill?.description ?? "",

    skills: [...(skill?.skills ?? [])],

    experience: [...(skill?.experience ?? [])],

    education: [...(skill?.education ?? [])],

    languages: [...(skill?.languages ?? [])],

    pricingType:
      skill?.pricingType ?? (skill?.isNegotiable ? "NEGOTIABLE" : "HOURLY"),

    hourlyRate: skill?.hourlyRate == null ? "" : String(skill.hourlyRate),

    fixedPrice: skill?.fixedPrice == null ? "" : String(skill.fixedPrice),

    currency: skill?.currency || DEFAULT_SKILL_CURRENCY,

    workMode: skill?.workMode ?? "REMOTE",

    workLocations: (skill?.workLocations ?? []).map((item) => ({ ...item })),

    coverImageUrl: skill?.coverImageUrl ?? "",

    requirements: (skill?.requirements ?? []).join("\n"),

    deliverables: (skill?.deliverables ?? []).join("\n"),

    includedItems: (skill?.includedItems ?? []).join("\n"),

    deliveryDays: skill?.deliveryDays == null ? "" : String(skill.deliveryDays),

    availability: skill?.availability ?? "",
  };
}

// ==========================================

// HELPERS

// ==========================================

function parseLines(value: string): string[] {
  return value

    .split(/\r?\n/)

    .map((line) => line.trim())

    .filter(Boolean);
}

function isValidPrice(value: string): boolean {
  const text = value.trim();

  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) {
    return false;
  }

  const amount = Number(text);

  return Number.isFinite(amount) && amount > 0 && amount <= MAX_PRICE;
}

// ==========================================

// STEP VALIDATION

// ==========================================

function validateStep(step: Step, form: SkillFormState): string | null {
  const limits = SKILL_LIMITS;

  // STEP 1

  if (step === 1) {
    const title = form.title.trim();

    const category = form.category.trim();

    const description = form.description.trim();

    if (title.length < limits.titleMin || title.length > limits.titleMax) {
      return `Service title must contain ${limits.titleMin}–${limits.titleMax} characters.`;
    }

    if (
      category.length < limits.categoryMin ||
      category.length > limits.categoryMax
    ) {
      return "Please select a valid category.";
    }

    if (
      description.length < limits.descriptionMin ||
      description.length > limits.descriptionMax
    ) {
      return `Description must contain ${limits.descriptionMin}–${limits.descriptionMax} characters.`;
    }

    if (
      form.skills.length < limits.skillsMin ||
      form.skills.length > limits.skillsMax ||
      form.skills.some(
        (skill) => !skill.trim() || skill.trim().length > limits.skillLengthMax,
      )
    ) {
      return `Add ${limits.skillsMin}–${limits.skillsMax} skills, each up to ${limits.skillLengthMax} characters.`;
    }
  }

  // STEP 2

  if (step === 2) {
    for (const [label, items, max, length] of [
      [
        "Experience",
        form.experience,
        limits.experienceItemsMax,
        limits.experienceLengthMax,
      ],
      [
        "Education",
        form.education,
        limits.educationItemsMax,
        limits.educationLengthMax,
      ],
      [
        "Languages",
        form.languages,
        limits.languagesMax,
        limits.languageLengthMax,
      ],
    ] as const) {
      if (
        cleanEntries(items).length > max ||
        items.some((item) => item.trim().length > length)
      ) {
        return `${label}: up to ${max} entries, each up to ${length} characters.`;
      }
    }
    if (!SKILL_WORK_MODES.some((option) => option.value === form.workMode))
      return "Select a valid work mode.";
    if (cleanLocations(form.workLocations).length > limits.workLocationsMax)
      return "Too many work locations.";
    if (
      form.workLocations.some(
        (item) =>
          item.district.trim().length > limits.districtMax ||
          item.location.trim().length > limits.locationMax,
      )
    )
      return "Work location exceeds the allowed length.";
  }

  // STEP 3

  if (step === 3) {
    if (
      !SKILL_PRICING_TYPES.some((option) => option.value === form.pricingType)
    ) {
      return "Select a valid pricing type.";
    }

    if (!/^[A-Za-z]{3}$/.test(form.currency.trim())) {
      return "Enter a valid currency code, such as BDT or USD.";
    }

    if (form.pricingType === "HOURLY" && !isValidPrice(form.hourlyRate)) {
      return "Enter a positive hourly rate with up to two decimal places.";
    }

    if (form.pricingType === "FIXED" && !isValidPrice(form.fixedPrice)) {
      return "Enter a positive fixed price with up to two decimal places.";
    }

    if (form.deliveryDays.trim()) {
      const days = Number(form.deliveryDays);

      if (
        !Number.isInteger(days) ||
        days < limits.deliveryDaysMin ||
        days > limits.deliveryDaysMax
      ) {
        return `Delivery days must be ${limits.deliveryDaysMin}–${limits.deliveryDaysMax}.`;
      }
    }

    if (form.availability.trim().length > limits.availabilityMax) {
      return `Availability must not exceed ${limits.availabilityMax} characters.`;
    }

    const listFields = [
      {
        name: "Requirements",

        value: form.requirements,
      },

      {
        name: "Deliverables",

        value: form.deliverables,
      },

      {
        name: "Included items",

        value: form.includedItems,
      },
    ];

    for (const field of listFields) {
      const items = parseLines(field.value);

      if (
        items.length > limits.listItemsMax ||
        items.some((item) => item.length > limits.listItemLengthMax)
      ) {
        return `${field.name}: up to ${limits.listItemsMax} items, each up to ${limits.listItemLengthMax} characters.`;
      }
    }
  }

  return null;
}

// ==========================================

// BUILD PAYLOADS

// ==========================================

function basicPayload(form: SkillFormState) {
  return {
    title: form.title.trim(),

    category: form.category.trim(),

    description: form.description.trim(),

    skills: form.skills.map((item) => item.trim()).filter(Boolean),

    coverImageUrl: form.coverImageUrl.trim() || null,
  };
}

function professionalPayload(form: SkillFormState) {
  return {
    experience: cleanEntries(form.experience),

    education: cleanEntries(form.education),

    languages: cleanEntries(form.languages),

    workMode: form.workMode,

    workLocations: cleanLocations(form.workLocations),
  };
}

function pricingPayload(form: SkillFormState) {
  return {
    pricingType: form.pricingType,

    currency: form.currency.trim().toUpperCase(),

    isNegotiable: form.pricingType === "NEGOTIABLE",

    hourlyRate: form.pricingType === "HOURLY" ? Number(form.hourlyRate) : null,

    fixedPrice: form.pricingType === "FIXED" ? Number(form.fixedPrice) : null,

    requirements: parseLines(form.requirements),

    deliverables: parseLines(form.deliverables),

    includedItems: parseLines(form.includedItems),

    deliveryDays: form.deliveryDays.trim() ? Number(form.deliveryDays) : null,

    availability: form.availability.trim(),
  };
}

function buildDraftPayload(
  form: SkillFormState,

  step: Step,
): CreateSkillDraftPayload {
  return {
    ...basicPayload(form),

    ...(step >= 2 ? professionalPayload(form) : {}),

    ...(step === 3 ? pricingPayload(form) : {}),
  };
}

function buildCompletePayload(form: SkillFormState): CreateSkillPayload {
  return {
    ...basicPayload(form),

    ...professionalPayload(form),

    ...pricingPayload(form),
  };
}

// ==========================================

// REUSABLE FIELD

// ==========================================

function Field({
  id,

  label,

  hint,

  fullWidth,

  children,
}: {
  id: string;

  label: string;

  hint?: string;

  fullWidth?: boolean;

  children: ReactNode;
}) {
  return (
    <div className={fullWidth ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700"
      >
        {label}
      </label>

      {children}

      {hint && (
        <p className="mt-1.5 text-xs leading-5 text-slate-500">{hint}</p>
      )}
    </div>
  );
}

// ==========================================

// SECTION HEADING

// ==========================================

function SectionHeading({
  title,

  description,
}: {
  title: string;

  description?: string;
}) {
  return (
    <div>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>

      {description && (
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      )}
    </div>
  );
}

// ==========================================

// SKILL FORM

// ==========================================

export default function SkillForm({ initialData, onSuccess }: Props) {
  // ========================================

  // SKILL STORE

  // ========================================

  const createSkillDraft = useSkillStore((state) => state.createSkillDraft);

  const updateSkill = useSkillStore((state) => state.updateSkill);

  const submitSkill = useSkillStore((state) => state.submitSkill);

  const submitting = useSkillStore((state) => state.submitting);

  const clearMessages = useSkillStore((state) => state.clearMessages);

  // ========================================

  // ADMIN ACTIVE CATEGORY STORE

  // ========================================

  const activeCategories = useJobCategoryStore(
    (state) => state.activeCategories,
  );

  const activeLoading = useJobCategoryStore((state) => state.activeLoading);

  const activeLoaded = useJobCategoryStore((state) => state.activeLoaded);

  const activeError = useJobCategoryStore((state) => state.activeError);

  const fetchActiveCategories = useJobCategoryStore(
    (state) => state.fetchActiveCategories,
  );

  // ========================================

  // LOCAL STATE

  // ========================================

  const [form, setForm] = useState(() => createInitialForm(initialData));

  const [currentStep, setCurrentStep] = useState<Step>(1);

  const [savedSkillId, setSavedSkillId] = useState(initialData?.id ?? null);

  const [skillInput, setSkillInput] = useState("");

  const [error, setError] = useState<string | null>(null);

  const [action, setAction] = useState<"save" | "submit" | null>(null);

  const [uploading, setUploading] = useState(false);

  const [localPreview, setLocalPreview] = useState("");

  const [failedImage, setFailedImage] = useState("");

  // ========================================

  // REFS

  // ========================================

  const savedIdRef = useRef<string | null>(initialData?.id ?? null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const topRef = useRef<HTMLDivElement>(null);

  const busyRef = useRef(false);

  const mountedRef = useRef(true);

  const previewUrlRef = useRef<string | null>(null);

  // ========================================

  // ACTIVE CATEGORIES

  // ========================================

  const categories = activeCategories.filter((item) => item.isActive);

  const categoriesLoading = activeLoading || (!activeLoaded && !activeError);

  const categoriesReady = activeLoaded && !activeLoading && !activeError;

  const selectedCategory = categories.find(
    (item) => item.name.toLowerCase() === form.category.trim().toLowerCase(),
  );

  // ========================================

  // FETCH ACTIVE CATEGORIES

  // ========================================

  useEffect(() => {
    void fetchActiveCategories().catch(() => undefined);
  }, [fetchActiveCategories]);

  // ========================================

  // DERIVED STATE

  // ========================================

  const isApprovedEdit = initialData?.status === "APPROVED";

  const editOnlyAtFinal = isApprovedEdit || initialData?.status === "PENDING";

  const paused = initialData?.status === "PAUSED";

  const disabled = submitting || action !== null || uploading || paused;

  const thumbnailSrc =
    localPreview || skillApi.resolveAssetUrl(form.coverImageUrl);

  const thumbnailVisible =
    Boolean(thumbnailSrc) && failedImage !== thumbnailSrc;

  // ========================================

  // CLEANUP

  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      previewUrlRef.current = null;
    };
  }, []);

  // ========================================

  // UPDATE FIELD

  // ========================================

  function updateField<K extends keyof SkillFormState>(
    key: K,

    value: SkillFormState[K],
  ) {
    setForm((previous) => ({
      ...previous,

      [key]: value,
    }));

    setError(null);
  }

  // ========================================

  // ERROR HELPER

  // ========================================

  function getFailure(failure: unknown): string {
    const storeError = useSkillStore.getState().error;

    if (storeError) {
      return storeError;
    }

    return failure instanceof Error
      ? failure.message
      : "Unable to save your service.";
  }

  // ========================================

  // ADD SKILL

  // ========================================

  function appendSkill(value: SkillFormState, entry: string): SkillFormState {
    const skill = entry.trim();

    if (!skill) {
      return value;
    }

    const exists = value.skills.some(
      (item) => item.trim().toLowerCase() === skill.toLowerCase(),
    );

    if (exists) {
      return value;
    }

    if (
      skill.length > SKILL_LIMITS.skillLengthMax ||
      value.skills.length >= SKILL_LIMITS.skillsMax
    ) {
      throw new Error(
        `Add up to ${SKILL_LIMITS.skillsMax} skills, each up to ${SKILL_LIMITS.skillLengthMax} characters.`,
      );
    }

    return {
      ...value,

      skills: [...value.skills, skill],
    };
  }

  function addSkill() {
    if (disabled || !skillInput.trim()) {
      return;
    }

    try {
      setForm(appendSkill(form, skillInput));

      setSkillInput("");

      setError(null);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Unable to add skill.",
      );
    }
  }

  // ========================================

  // PREPARE FORM

  // ========================================

  function prepareForm(): SkillFormState {
    const prepared = appendSkill(form, skillInput);

    const value =
      selectedCategory && prepared.category !== selectedCategory.name
        ? {
            ...prepared,

            category: selectedCategory.name,
          }
        : prepared;

    if (value !== form) {
      setForm(value);
    }

    setSkillInput("");

    return value;
  }

  // ========================================

  // VALIDATE ACTIVE CATEGORY AND FORM

  // ========================================

  function validateThrough(step: Step, value: SkillFormState): boolean {
    if (
      !categoriesReady ||
      !categories.some((item) => item.name === value.category)
    ) {
      setCurrentStep(1);

      setError(
        !categoriesReady
          ? "Please load the available categories before continuing."
          : "Please select an active category.",
      );

      return false;
    }

    for (const item of STEPS) {
      if (item.id > step) {
        break;
      }

      const message = validateStep(item.id, value);

      if (message) {
        setCurrentStep(item.id);

        setError(message);

        return false;
      }
    }

    return true;
  }

  // ========================================

  // SCROLL TO FORM

  // ========================================

  function scrollToForm() {
    topRef.current?.scrollIntoView({
      behavior: "smooth",

      block: "start",
    });
  }

  // ========================================

  // UPLOAD THUMBNAIL

  // ========================================

  async function uploadThumbnail(file?: File) {
    if (!file || disabled || busyRef.current) {
      return;
    }

    try {
      validateSkillThumbnail(file);
    } catch (failure) {
      const message = getSkillApiErrorMessage(failure);
      setError(message);
      toast.error(message);
      return;
    }

    busyRef.current = true;

    setUploading(true);

    setError(null);

    clearMessages();

    try {
      setFailedImage("");

      previewUrlRef.current = URL.createObjectURL(file);

      setLocalPreview(previewUrlRef.current);

      const path = await skillApi.uploadSkillThumbnail(file);

      if (!mountedRef.current) {
        return;
      }

      setForm((previous) => ({
        ...previous,

        coverImageUrl: path,
      }));

      toast.success("Thumbnail uploaded.");
    } catch (failure) {
      if (mountedRef.current) {
        const message = getSkillApiErrorMessage(failure);
        setError(message);
        toast.error(message);
      }
    } finally {
      busyRef.current = false;

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      previewUrlRef.current = null;

      if (mountedRef.current) {
        setLocalPreview("");

        setUploading(false);
      }
    }
  }

  // ========================================

  // REMOVE THUMBNAIL

  // ========================================

  function removeThumbnail() {
    if (disabled || busyRef.current) {
      return;
    }

    updateField("coverImageUrl", "");

    setLocalPreview("");

    setFailedImage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // ========================================

  // SAVE DRAFT

  // ========================================

  async function saveDraft(
    payload: CreateSkillDraftPayload,
  ): Promise<SkillService> {
    const id = savedIdRef.current;

    const saved = id
      ? await updateSkill(id, payload)
      : await createSkillDraft(payload);

    savedIdRef.current = saved.id;

    if (mountedRef.current) {
      setSavedSkillId(saved.id);
    }

    return saved;
  }

  // ========================================

  // NEXT STEP

  // ========================================

  async function handleNext() {
    if (disabled || busyRef.current || currentStep === 3) {
      return;
    }

    setError(null);

    let value: SkillFormState;

    try {
      value = prepareForm();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Invalid skill.");

      return;
    }

    if (!validateThrough(currentStep, value)) {
      return;
    }

    busyRef.current = true;

    setAction("save");

    clearMessages();

    try {
      if (!editOnlyAtFinal) {
        await saveDraft(buildDraftPayload(value, currentStep));
      }

      if (!mountedRef.current) {
        return;
      }

      if (!editOnlyAtFinal) {
        toast.success("Draft saved.");
      }

      setCurrentStep(currentStep === 1 ? 2 : 3);

      scrollToForm();
    } catch (failure) {
      if (mountedRef.current) {
        setError(getFailure(failure));
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setAction(null);
      }
    }
  }

  // ========================================

  // PREVIOUS STEP

  // ========================================

  function handlePrevious() {
    if (disabled || busyRef.current || currentStep === 1) {
      return;
    }

    setError(null);

    setCurrentStep(currentStep === 3 ? 2 : 1);

    scrollToForm();
  }

  // ========================================

  // FINAL SUBMISSION

  // ========================================

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (disabled || busyRef.current) {
      return;
    }

    if (currentStep !== 3) {
      await handleNext();

      return;
    }

    setError(null);

    let value: SkillFormState;

    try {
      value = prepareForm();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Invalid skill.");

      return;
    }

    if (!validateThrough(3, value)) {
      return;
    }

    busyRef.current = true;

    setAction("submit");

    clearMessages();

    try {
      const saved = await saveDraft(buildCompletePayload(value));

      let result = saved;

      if (isApprovedEdit) {
        if (saved.status !== "APPROVED") {
          throw new Error(
            "The service status has changed. Return to My Skills and refresh.",
          );
        }
      } else if (canSubmitSkill(saved.status)) {
        result = await submitSkill(saved.id);
      }

      if (result.status !== "PENDING" && result.status !== "APPROVED") {
        throw new Error(
          "The service has not been submitted. Please try again.",
        );
      }

      if (!mountedRef.current) {
        return;
      }

      toast.success(
        result.status === "PENDING"
          ? "Service submitted for admin review."
          : "Changes saved. Your service remains published.",
      );

      onSuccess(result);
    } catch (failure) {
      if (mountedRef.current) {
        setError(getFailure(failure));
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setAction(null);
      }
    }
  }

  // ========================================

  // PRICE PREVIEW

  // ========================================

  const priceLabel = formatSkillPrice({
    pricingType: form.pricingType,

    currency: form.currency,

    isNegotiable: form.pricingType === "NEGOTIABLE",

    hourlyRate: form.hourlyRate,

    fixedPrice: form.fixedPrice,
  });

  // ========================================

  // RENDER

  // ========================================

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* STEP NAVIGATION */}

      <div
        ref={topRef}
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {initialData ? "Update your service" : "Set up your service"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Step {currentStep} of 3
            </p>
          </div>

          {!editOnlyAtFinal && savedSkillId && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Service saved
            </span>
          )}
        </div>

        {/* PROGRESS BAR */}

        <div
          className="mb-5 h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label="Current form step"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={currentStep}
        >
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{
              width: `${(currentStep / 3) * 100}%`,
            }}
          />
        </div>

        {/* STEPS */}

        <ol className="grid grid-cols-3 gap-2 sm:gap-4">
          {STEPS.map((step) => {
            const Icon = step.icon;

            const active = currentStep === step.id;

            const completed = currentStep > step.id;

            return (
              <li
                key={step.id}
                aria-current={active ? "step" : undefined}
                className={`flex min-w-0 flex-col items-center gap-2 rounded-xl border px-2 py-3 text-center sm:flex-row sm:text-left ${
                  active
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                    : completed
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-100 bg-slate-50 text-slate-500"
                }`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm">
                  {completed ? <Check size={18} /> : <Icon size={18} />}
                </span>

                <span className="text-xs font-semibold leading-5 sm:text-sm">
                  {step.title}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* PAUSED NOTICE */}

      {paused && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          This service is paused. Resume it before editing.
        </div>
      )}

      {/* EDIT NOTICE */}

      {editOnlyAtFinal && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm leading-6 text-indigo-800">
          {isApprovedEdit
            ? "Your service stays published. Complete all three steps and save your changes."
            : "Changes are saved only after completing all three steps."}
        </div>
      )}

      <fieldset disabled={disabled} className="min-w-0 space-y-6">
        {/* ==================================

            STEP 1: BASIC INFORMATION

        ================================== */}

        {currentStep === 1 && (
          <>
            {/* SERVICE THUMBNAIL */}

            <section className={sectionClass}>
              <SectionHeading
                title="Service thumbnail"
                description="Choose an image that represents the service."
              />

              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
                <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  {thumbnailVisible ? (
                    // eslint-disable-next-line @next/next/no-img-element

                    <img
                      key={thumbnailSrc}
                      src={thumbnailSrc}
                      alt="Service thumbnail preview"
                      className="h-full w-full object-cover"
                      onError={() => setFailedImage(thumbnailSrc)}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      {failedImage && thumbnailSrc ? (
                        <ImageOff size={38} />
                      ) : (
                        <ImagePlus size={38} />
                      )}

                      <span className="text-xs font-medium">
                        No preview available
                      </span>
                    </div>
                  )}

                  {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/40">
                      <Loader2 className="animate-spin text-white" size={28} />
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];

                      event.currentTarget.value = "";

                      void uploadThumbnail(file);
                    }}
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={primaryClass}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImagePlus size={16} />

                      {form.coverImageUrl
                        ? "Change thumbnail"
                        : "Upload thumbnail"}
                    </button>

                    {form.coverImageUrl && (
                      <button
                        type="button"
                        className={secondaryClass}
                        onClick={removeThumbnail}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <p className="text-xs leading-5 text-slate-500">
                    Optional. JPG, PNG or WebP, up to 2 MB.
                  </p>
                </div>
              </div>
            </section>

            {/* BASIC INFORMATION */}

            <section className={sectionClass}>
              <SectionHeading title="Basic information" />

              <div className={gridClass}>
                <Field id="skill-title" label="Service title *">
                  <input
                    id="skill-title"
                    value={form.title}
                    onChange={(event) =>
                      updateField("title", event.target.value)
                    }
                    className={inputClass}
                    maxLength={SKILL_LIMITS.titleMax}
                    placeholder="e.g. Next.js website development"
                    required
                  />
                </Field>

                {/* ADMIN CATEGORY DROPDOWN */}

                <Field id="skill-category" label="Category *">
                  <select
                    id="skill-category"
                    value={selectedCategory?.name ?? form.category}
                    onChange={(event) =>
                      updateField("category", event.target.value)
                    }
                    className={inputClass}
                    disabled={
                      disabled || !categoriesReady || categories.length === 0
                    }
                    aria-describedby="skill-category-help"
                    required
                  >
                    <option value="">
                      {categoriesLoading
                        ? "Loading categories..."
                        : activeError
                          ? "Unable to load categories"
                          : categories.length === 0
                            ? "No categories available"
                            : "Select a category"}
                    </option>

                    {/* EXISTING INACTIVE CATEGORY */}

                    {form.category && !selectedCategory && (
                      <option value={form.category} disabled>
                        {form.category}{" "}
                        {categoriesReady
                          ? "(Unavailable)"
                          : "(Current category)"}
                      </option>
                    )}

                    {/* ACTIVE CATEGORIES FROM DATABASE */}

                    {categories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>

                  {/* CATEGORY STATUS */}

                  <div
                    id="skill-category-help"
                    className="mt-1.5 text-xs text-slate-500"
                  >
                    {activeError ? (
                      <div
                        role="alert"
                        className="flex flex-wrap items-center gap-2 text-red-600"
                      >
                        <span>Could not load categories.</span>

                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() =>
                            void fetchActiveCategories().catch(() => undefined)
                          }
                          className="font-semibold text-indigo-600 underline disabled:opacity-50"
                        >
                          Retry
                        </button>
                      </div>
                    ) : categoriesLoading ? (
                      <span role="status">Loading available categories...</span>
                    ) : categories.length === 0 ? (
                      <span>
                        No active categories yet. Please contact support.
                      </span>
                    ) : form.category && !selectedCategory ? (
                      <span className="text-amber-700">
                        Your previous category is unavailable. Choose an active
                        category.
                      </span>
                    ) : (
                      <span>
                        Choose the category that best matches your service.
                      </span>
                    )}
                  </div>
                </Field>

                {/* DESCRIPTION */}

                <Field
                  id="skill-description"
                  label="Service description *"
                  fullWidth
                  hint={`${form.description.length}/${SKILL_LIMITS.descriptionMax} characters`}
                >
                  <textarea
                    id="skill-description"
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    rows={7}
                    maxLength={SKILL_LIMITS.descriptionMax}
                    className={inputClass}
                    placeholder="Explain the service, work process and expected deliverables."
                    required
                  />
                </Field>
              </div>
            </section>

            {/* PROFESSIONAL SKILLS */}

            <section className={sectionClass}>
              <SectionHeading
                title="Professional skills"
                description="Add relevant skills to help clients find your service."
              />

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  aria-label="Add professional skill"
                  value={skillInput}
                  onChange={(event) => setSkillInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();

                      addSkill();
                    }
                  }}
                  className={inputClass}
                  maxLength={SKILL_LIMITS.skillLengthMax}
                  placeholder="e.g. React, TypeScript"
                />

                <button
                  type="button"
                  disabled={!skillInput.trim()}
                  onClick={addSkill}
                  className={primaryClass}
                >
                  <Plus size={16} />
                  Add skill
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {form.skills.map((skill, index) => (
                  <span
                    key={`${skill}-${index}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700"
                  >
                    {skill}

                    <button
                      type="button"
                      aria-label={`Remove ${skill}`}
                      onClick={() =>
                        updateField(
                          "skills",

                          form.skills.filter(
                            (_, itemIndex) => index !== itemIndex,
                          ),
                        )
                      }
                      className="rounded p-0.5 hover:bg-indigo-100"
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>

              <p className="text-xs text-slate-500">
                {form.skills.length}/{SKILL_LIMITS.skillsMax} skills added
              </p>
            </section>
          </>
        )}

        {/* ==================================

            STEP 2: PROFESSIONAL DETAILS

        ================================== */}

        {currentStep === 2 && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-indigo-900">
              <Info size={19} className="shrink-0" />
              Describe your professional background, languages and preferred
              work locations. Empty optional fields are not saved.
            </div>
            <SkillEntries
              icon={BriefcaseBusiness}
              title="Work Experience"
              label="Experience"
              placeholder="e.g. 3 years of frontend development"
              items={form.experience}
              onChange={(items) => updateField("experience", items)}
              max={SKILL_LIMITS.experienceItemsMax}
              length={SKILL_LIMITS.experienceLengthMax}
              disabled={disabled}
            />
            <SkillEntries
              icon={GraduationCap}
              title="Educational Qualifications"
              label="Education"
              placeholder="e.g. BSc in Computer Science"
              items={form.education}
              onChange={(items) => updateField("education", items)}
              max={SKILL_LIMITS.educationItemsMax}
              length={SKILL_LIMITS.educationLengthMax}
              disabled={disabled}
            />
            <SkillEntries
              icon={Languages}
              title="Languages"
              label="Language"
              placeholder="e.g. Bangla"
              items={form.languages}
              onChange={(items) => updateField("languages", items)}
              max={SKILL_LIMITS.languagesMax}
              length={SKILL_LIMITS.languageLengthMax}
              disabled={disabled}
            />
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <SectionHeading title="Work mode" />
              <div className="grid gap-3 sm:grid-cols-3">
                {SKILL_WORK_MODES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    disabled={disabled}
                    aria-pressed={form.workMode === item.value}
                    onClick={() => updateField("workMode", item.value)}
                    className={`rounded-xl border p-4 text-sm font-semibold ${form.workMode === item.value ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>
            <SkillLocations
              items={form.workLocations}
              onChange={(items) => updateField("workLocations", items)}
              disabled={disabled}
            />
          </div>
        )}

        {/* ==================================

            STEP 3: PRICING & DELIVERY

        ================================== */}

        {currentStep === 3 && (
          <>
            {/* SERVICE PRICING */}

            <section className={sectionClass}>
              <SectionHeading title="Service pricing" />

              <div className={gridClass}>
                <Field id="skill-pricing-type" label="Pricing type *">
                  <select
                    id="skill-pricing-type"
                    className={inputClass}
                    value={form.pricingType}
                    onChange={(event) =>
                      updateField(
                        "pricingType",

                        event.target.value as ServicePricingType,
                      )
                    }
                  >
                    {SKILL_PRICING_TYPES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  id="skill-currency"
                  label="Currency *"
                  hint="Three-letter code, e.g. BDT or USD."
                >
                  <input
                    id="skill-currency"
                    className={inputClass}
                    maxLength={3}
                    value={form.currency}
                    onChange={(event) =>
                      updateField("currency", event.target.value.toUpperCase())
                    }
                    placeholder="BDT"
                  />
                </Field>

                {form.pricingType === "HOURLY" && (
                  <Field id="skill-hourly-rate" label="Hourly rate *">
                    <input
                      id="skill-hourly-rate"
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      max={MAX_PRICE}
                      step="0.01"
                      className={inputClass}
                      value={form.hourlyRate}
                      onChange={(event) =>
                        updateField("hourlyRate", event.target.value)
                      }
                      placeholder="e.g. 1500"
                    />
                  </Field>
                )}

                {form.pricingType === "FIXED" && (
                  <Field id="skill-fixed-price" label="Fixed price *">
                    <input
                      id="skill-fixed-price"
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      max={MAX_PRICE}
                      step="0.01"
                      className={inputClass}
                      value={form.fixedPrice}
                      onChange={(event) =>
                        updateField("fixedPrice", event.target.value)
                      }
                      placeholder="e.g. 10000"
                    />
                  </Field>
                )}

                <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4 sm:col-span-2">
                  <p className="text-xs font-medium text-indigo-700">
                    Public price preview
                  </p>

                  <p className="mt-1 text-xl font-bold text-indigo-900">
                    {priceLabel}
                  </p>
                </div>
              </div>
            </section>

            {/* REQUIREMENTS AND DELIVERABLES */}

            <section className={sectionClass}>
              <SectionHeading
                title="Requirements & deliverables"
                description="Enter one item per line for each list."
              />

              <div className={gridClass}>
                {(
                  [
                    {
                      key: "requirements",
                      label: "Requirements",
                      placeholder: "Information you need from clients",
                    },

                    {
                      key: "deliverables",
                      label: "Deliverables",
                      placeholder: "What clients will receive",
                    },

                    {
                      key: "includedItems",
                      label: "Included items",
                      placeholder: "What is included in your service",
                    },
                  ] as const
                ).map((item) => (
                  <Field
                    key={item.key}
                    id={`skill-${item.key}`}
                    label={item.label}
                    fullWidth={item.key === "includedItems"}
                    hint={`${parseLines(form[item.key]).length}/${SKILL_LIMITS.listItemsMax} items`}
                  >
                    <textarea
                      id={`skill-${item.key}`}
                      rows={5}
                      value={form[item.key]}
                      className={inputClass}
                      onChange={(event) =>
                        updateField(item.key, event.target.value)
                      }
                      placeholder={item.placeholder}
                    />
                  </Field>
                ))}
              </div>
            </section>

            {/* DELIVERY AND AVAILABILITY */}

            <section className={sectionClass}>
              <SectionHeading title="Delivery & availability" />

              <div className={gridClass}>
                <Field
                  id="skill-delivery-days"
                  label="Delivery days"
                  hint="Optional, 1–365 days."
                >
                  <input
                    id="skill-delivery-days"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={365}
                    step={1}
                    value={form.deliveryDays}
                    onChange={(event) =>
                      updateField("deliveryDays", event.target.value)
                    }
                    className={inputClass}
                    placeholder="e.g. 7"
                  />
                </Field>

                <Field id="skill-availability" label="Availability">
                  <input
                    id="skill-availability"
                    value={form.availability}
                    maxLength={SKILL_LIMITS.availabilityMax}
                    onChange={(event) =>
                      updateField("availability", event.target.value)
                    }
                    className={inputClass}
                    placeholder="e.g. 20 hours per week"
                  />
                </Field>
              </div>
            </section>
          </>
        )}
      </fieldset>

      {/* ==================================

          VALIDATION ERROR

      ================================== */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700"
        >
          {error}
        </div>
      )}

      {/* ==================================

          FORM ACTIONS

      ================================== */}

      <div className="flex flex-col-reverse gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          {currentStep > 1 && (
            <button
              type="button"
              disabled={disabled}
              className={secondaryClass}
              onClick={handlePrevious}
            >
              <ArrowLeft size={16} />
              Previous
            </button>
          )}
        </div>

        {currentStep < 3 ? (
          <button
            type="button"
            disabled={disabled}
            className={primaryClass}
            onClick={() => void handleNext()}
          >
            {action === "save" ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                {editOnlyAtFinal ? "Continue" : "Save & Continue"}

                <ArrowRight size={16} />
              </>
            )}
          </button>
        ) : (
          <button type="submit" disabled={disabled} className={primaryClass}>
            {action === "submit" ? (
              <>
                <Loader2 size={16} className="animate-spin" />

                {isApprovedEdit ? "Saving..." : "Submitting..."}
              </>
            ) : (
              <>
                <Check size={16} />

                {isApprovedEdit ? "Save Changes" : "Submit for admin review"}
              </>
            )}
          </button>
        )}
      </div>

      {/* SAVE INFORMATION */}

      <p className="text-right text-xs leading-5 text-slate-500">
        {isApprovedEdit
          ? "Changes are published when you select Save Changes."
          : editOnlyAtFinal
            ? "Finish all three steps to save your changes."
            : "Draft information is saved as you continue through each step."}
      </p>
    </form>
  );
}

function cleanEntries(items: readonly string[]): string[] {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}
function cleanLocations(items: WorkLocation[]): WorkLocation[] {
  return items
    .map(({ district, location }) => ({
      district: district.trim(),
      location: location.trim(),
    }))
    .filter((item) => item.district || item.location);
}
const addButtonClass =
  "inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 disabled:opacity-50";
const removeButtonClass =
  "flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40";
const entryClass =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50";
function SkillEntries({
  icon: Icon,
  title,
  label,
  placeholder,
  items,
  onChange,
  max,
  length,
  disabled,
}: {
  icon: LucideIcon;
  title: string;
  label: string;
  placeholder: string;
  items: string[];
  onChange: (items: string[]) => void;
  max: number;
  length: number;
  disabled: boolean;
}) {
  const rows = items.length ? items : [""];
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Icon size={21} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">
              Optional · {cleanEntries(items).length} added
            </p>
          </div>
        </div>
        <button
          type="button"
          className={addButtonClass}
          disabled={disabled || rows.length >= max}
          onClick={() => onChange([...rows, ""])}
        >
          <Plus size={16} />
          Add {label}
        </button>
      </header>
      <div className="space-y-4 p-5">
        {rows.map((item, index) => (
          <div key={index} className="space-y-2">
            <label
              htmlFor={`skill-${label}-${index}`}
              className="text-sm font-medium text-slate-700"
            >
              {label} {rows.length > 1 ? index + 1 : ""}
            </label>
            <div className="flex items-start gap-2">
              <textarea
                id={`skill-${label}-${index}`}
                rows={label === "Language" ? 1 : 2}
                className={entryClass}
                value={item}
                placeholder={placeholder}
                maxLength={length}
                disabled={disabled}
                onChange={(event) =>
                  onChange(
                    rows.map((old, i) =>
                      i === index ? event.target.value : old,
                    ),
                  )
                }
              />
              <button
                type="button"
                aria-label={`Remove ${label} ${index + 1}`}
                className={removeButtonClass}
                disabled={disabled || (rows.length === 1 && !item)}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>
        ))}
        <p className="text-xs text-slate-500">
          Up to {max} entries. Empty fields are not saved.
        </p>
      </div>
    </section>
  );
}
function SkillLocations({
  items,
  onChange,
  disabled,
}: {
  items: WorkLocation[];
  onChange: (items: WorkLocation[]) => void;
  disabled: boolean;
}) {
  const rows = items.length ? items : [{ district: "", location: "" }];
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <MapPin size={21} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">Work Locations</h2>
            <p className="text-xs text-slate-500">
              Optional · {cleanLocations(items).length} added
            </p>
          </div>
        </div>
        <button
          type="button"
          className={addButtonClass}
          disabled={disabled || rows.length >= SKILL_LIMITS.workLocationsMax}
          onClick={() => onChange([...rows, { district: "", location: "" }])}
        >
          <Plus size={16} />
          Add Location
        </button>
      </header>
      <div className="space-y-4 p-5">
        {rows.map((item, index) => (
          <div key={index} className="flex items-end gap-2">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              {(["district", "location"] as const).map((field) => (
                <label
                  key={field}
                  className="space-y-2 text-sm font-medium text-slate-700"
                >
                  <span>
                    {field === "district" ? "District" : "Area / Location"}
                  </span>
                  <input
                    className={entryClass}
                    value={item[field]}
                    disabled={disabled}
                    maxLength={
                      field === "district"
                        ? SKILL_LIMITS.districtMax
                        : SKILL_LIMITS.locationMax
                    }
                    placeholder={
                      field === "district" ? "e.g. Dhaka" : "e.g. Mirpur"
                    }
                    onChange={(event) =>
                      onChange(
                        rows.map((old, i) =>
                          i === index
                            ? { ...old, [field]: event.target.value }
                            : old,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              className={removeButtonClass}
              aria-label={`Remove location ${index + 1}`}
              disabled={
                disabled ||
                (rows.length === 1 && !item.district && !item.location)
              }
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
