"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  GraduationCap,
  Loader2,
  Plus,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import {
  profileApi,
  type ProfilePayload,
  type ProfileUser,
} from "@/modules/profile/profile.api";

type Mode = "create" | "edit";
type Education = {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  description: string;
};
type Experience = {
  company: string;
  position: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  description: string;
};
type Fields = {
  headline: string;
  summary: string;
  district: string;
  address: string;
  dateOfBirth: string;
  portfolioUrl: string;
  availability: string;
};

const PROFILE_URL = "/dashboard/employee/profile";
const STEPS = [
  {
    title: "Personal",
    description: "Personal details and photo",
    icon: UserRound,
  },
  {
    title: "Professional",
    description: "Career information",
    icon: BriefcaseBusiness,
  },
  {
    title: "Education & Experience",
    description: "Academic and work history",
    icon: GraduationCap,
  },
  {
    title: "Portfolio & Skills",
    description: "Expertise and online presence",
    icon: Globe,
  },
  {
    title: "Review & Submit",
    description: "Review and save your profile",
    icon: ClipboardCheck,
  },
] as const;
const AVAILABILITY = [
  { value: "AVAILABLE", label: "Available for Work" },
  { value: "BUSY", label: "Currently Busy" },
  { value: "UNAVAILABLE", label: "Unavailable" },
];
const EMPLOYMENT = [
  ["FULL_TIME", "Full-time"],
  ["PART_TIME", "Part-time"],
  ["CONTRACT", "Contract"],
  ["INTERNSHIP", "Internship"],
  ["FREELANCE", "Freelance"],
] as const;

const card =
  "rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900";
const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60 read-only:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:read-only:bg-slate-800";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";
const secondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";
const emptyEducation = (): Education => ({
  institution: "",
  degree: "",
  fieldOfStudy: "",
  startYear: "",
  endYear: "",
  description: "",
});
const emptyExperience = (): Experience => ({
  company: "",
  position: "",
  employmentType: "FULL_TIME",
  location: "",
  startDate: "",
  endDate: "",
  currentlyWorking: false,
  description: "",
});

function text(value: unknown) {
  return typeof value === "string"
    ? value
    : typeof value === "number"
      ? String(value)
      : "";
}

function records(value: unknown): Record<string, unknown>[] {
  let parsed = value;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  return (Array.isArray(parsed) ? parsed : [parsed]).filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
}

function dateInput(value: unknown) {
  return text(value).slice(0, 10);
}

function normalizeEducation(value: unknown): Education[] {
  return records(value).map((item) => ({
    institution: text(item.institution ?? item.school ?? item.university),
    degree: text(item.degree ?? item.title ?? item.qualification),
    fieldOfStudy: text(item.fieldOfStudy ?? item.department),
    startYear: text(item.startYear),
    endYear: text(item.endYear),
    description: text(item.description),
  }));
}

function normalizeExperience(value: unknown): Experience[] {
  return records(value).map((item) => ({
    company: text(item.company ?? item.companyName),
    position: text(item.position ?? item.jobTitle ?? item.title),
    employmentType: text(item.employmentType) || "FULL_TIME",
    location: text(item.location),
    startDate: dateInput(item.startDate),
    endDate: dateInput(item.endDate),
    currentlyWorking: item.currentlyWorking === true,
    description: text(item.description),
  }));
}

function initialFields(user: ProfileUser): Fields {
  const p = user.profile;
  return {
    headline: p?.headline ?? "",
    summary: p?.summary ?? "",
    dateOfBirth: dateInput(p?.dateOfBirth),
    district: p?.district ?? "",
    address: p?.address ?? "",
    portfolioUrl: p?.portfolioUrl ?? "",
    availability: p?.availability || "AVAILABLE",
  };
}

function today() {
  return new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function validUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function avatarSrc(value?: string | null): string | null {
  const input = value?.trim();
  if (!input) return null;
  if (/^https?:\/\//i.test(input)) return validUrl(input) ? input : null;
  const pathname = input.startsWith("/") ? input : "/" + input;
  if (
    !pathname.startsWith("/uploads/profile-avatars/") ||
    pathname.includes("\\")
  )
    return null;
  try {
    const base =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
    const origin = new URL(base, window.location.origin).origin;
    return new URL(pathname, origin).href;
  } catch {
    return null;
  }
}

function currentEmployee(userId: string) {
  const auth = useAuthStore.getState();
  return (
    auth.isInitialized &&
    auth.isAuthenticated &&
    auth.user?.id === userId &&
    auth.user.role === "EMPLOYEE"
  );
}

// Update the signed-in account's avatar without replacing the rest of its data.
function syncAuthAvatar(userId: string, avatarUrl: string | null) {
  useAuthStore.setState((state) => {
    if (
      !state.isInitialized ||
      !state.isAuthenticated ||
      !state.user ||
      state.user.id !== userId ||
      state.user.role !== "EMPLOYEE"
    ) {
      return state;
    }

    return { user: { ...state.user, avatarUrl } };
  });
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block min-w-0 space-y-2">
      <span className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
        {required && (
          <span className="ml-1 text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </span>
      {children}
      {hint && (
        <span className="block text-xs leading-5 text-slate-500 dark:text-slate-400">
          {hint}
        </span>
      )}
    </label>
  );
}

function Input({
  label,
  hint,
  required,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <Field label={label} hint={hint} required={required}>
      <input {...rest} required={required} className={inputClass} />
    </Field>
  );
}

function Textarea({
  label,
  hint,
  required,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint} required={required}>
      <textarea
        {...rest}
        required={required}
        className={inputClass + " resize-y"}
      />
    </Field>
  );
}

function Loading() {
  return (
    <div
      role="status"
      className="flex min-h-72 flex-col items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400"
    >
      <Loader2 className="size-7 animate-spin text-indigo-600" /> Loading your
      profile...
    </div>
  );
}

function Avatar({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U";
  return (
    <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-indigo-100 text-2xl font-bold text-indigo-700 shadow-sm dark:border-slate-900 dark:bg-indigo-950 dark:text-indigo-200">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name + " profile picture"}
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        initials
      )}
    </div>
  );
}

function ReviewSection({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-700">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Edit
        </button>
      </header>
      <dl className="grid gap-4 p-4 sm:grid-cols-2">{children}</dl>
    </section>
  );
}
function ReviewValue({
  label,
  value,
  wide = false,
}: {
  label: string;
  value?: string | null;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-slate-800 dark:text-slate-200">
        {value?.trim() || "Not provided"}
      </dd>
    </div>
  );
}

export default function EmployeeProfileWizard({ mode }: { mode: Mode }) {
  const initialized = useAuthStore((state) => state.isInitialized);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  if (!initialized) return <Loading />;
  if (!authenticated || !user?.id || user.role !== "EMPLOYEE") {
    return (
      <div
        role="alert"
        className={card + " p-6 text-sm text-slate-600 dark:text-slate-300"}
      >
        Sign in as an employee to manage your profile.
      </div>
    );
  }
  return (
    <ProfileLoader key={`${user.id}:${mode}`} userId={user.id} mode={mode} />
  );
}

type Result = {
  attempt: number;
  user: ProfileUser | null;
  error: string | null;
};
function ProfileLoader({ userId, mode }: { userId: string; mode: Mode }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  // Both create and edit fetch account details and any existing profile.
  useEffect(() => {
    let active = true;
    void profileApi.getMyProfile().then(
      (user) => {
        if (!active) return;
        if (user.id !== userId || user.role !== "EMPLOYEE") {
          setResult({
            attempt,
            user: null,
            error: "Your account has changed. Please sign in again.",
          });
          return;
        }
        setResult({ attempt, user, error: null });
      },
      (error: unknown) => {
        if (active)
          setResult({
            attempt,
            user: null,
            error:
              error instanceof Error
                ? error.message
                : "Unable to load your profile.",
          });
      },
    );
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  if (!result || result.attempt !== attempt) return <Loading />;
  if (!result.user || result.error)
    return (
      <div role="alert" className={card + " p-8 text-center"}>
        <AlertCircle className="mx-auto size-8 text-red-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
          Unable to load profile
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {result.error || "Please try again."}
        </p>
        <button
          type="button"
          className={primary + " mt-4"}
          onClick={() => setAttempt((value) => value + 1)}
        >
          Try again
        </button>
        <Link
          href={PROFILE_URL}
          className="mx-auto mt-4 block w-fit text-sm text-indigo-600 hover:underline"
        >
          Back to Profile
        </Link>
      </div>
    );
  return <ProfileEditor user={result.user} mode={mode} />;
}

function ProfileEditor({ user, mode }: { user: ProfileUser; mode: Mode }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => initialFields(user));
  const [education, setEducation] = useState(() =>
    normalizeEducation(user.profile?.education),
  );
  const [experience, setExperience] = useState(() =>
    normalizeExperience(user.profile?.experience),
  );
  const [skills, setSkills] = useState(() =>
    [
      ...new Map<string, string>(
        (user.profile?.skills ?? []).map((skill): [string, string] => [
          skill.trim().toLowerCase(),
          skill.trim(),
        ]),
      ).values(),
    ].filter(Boolean),
  );
  const [skillInput, setSkillInput] = useState("");
  const [avatar, setAvatar] = useState(user.avatarUrl ?? null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const operation = useRef(false);
  const mounted = useRef(true);
  const formTop = useRef<HTMLHeadingElement | null>(null);
  const isEdit = mode === "edit" || Boolean(user.profile);
  const busy = saving || uploading || removingAvatar;
  const progress = Math.round((step / (STEPS.length - 1)) * 100);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setForm((old) => ({ ...old, [key]: value }));
    setError("");
  }
  function editEducation(index: number, key: keyof Education, value: string) {
    setEducation((old) =>
      old.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    );
    setError("");
  }
  function editExperience(
    index: number,
    key: keyof Experience,
    value: string | boolean,
  ) {
    setExperience((old) =>
      old.map((item, i) =>
        i === index
          ? {
              ...item,
              [key]: value,
              ...(key === "currentlyWorking" && value === true
                ? { endDate: "" }
                : {}),
            }
          : item,
      ),
    );
    setError("");
  }
  function addSkill() {
    const value = skillInput.trim();
    if (!value) return;
    if (value.length > 60) {
      setError("Each skill must be at most 60 characters.");
      return;
    }
    if (skills.some((skill) => skill.toLowerCase() === value.toLowerCase())) {
      setError("This skill has already been added.");
      return;
    }
    if (skills.length >= 50) {
      setError("You can add up to 50 skills.");
      return;
    }
    setSkills((old) => [...old, value]);
    setSkillInput("");
    setError("");
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || operation.current || !currentEmployee(user.id)) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size === 0 || file.size > 2 * 1024 * 1024) {
      setError("Choose an image between 1 byte and 2 MB.");
      return;
    }
    operation.current = true;
    setUploading(true);
    setError("");
    let objectUrl: string | null = null;

    try {
      objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);

      const response = await profileApi.uploadAvatar(file);
      if (response.id !== user.id)
        throw new Error("Your account has changed. Please refresh.");

      if (!currentEmployee(user.id)) return;
      syncAuthAvatar(user.id, response.avatarUrl);

      if (!mounted.current) return;
      setAvatar(response.avatarUrl);
      toast.success("Profile picture updated.");
    } catch (err) {
      if (mounted.current && currentEmployee(user.id))
        setError(
          err instanceof Error ? err.message : "Unable to upload your picture.",
        );
    } finally {
      operation.current = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (mounted.current) {
        setPreview(null);
        setUploading(false);
      }
    }
  }

  // DELETE /profiles/me/avatar
  async function removeAvatar() {
    if (!avatar || operation.current || !currentEmployee(user.id)) return;

    if (!window.confirm("Remove your profile picture?")) return;

    operation.current = true;
    setRemovingAvatar(true);
    setError("");

    try {
      const response = await profileApi.removeAvatar();

      if (response.id !== user.id) {
        throw new Error("Your account has changed. Please refresh.");
      }

      if (!currentEmployee(user.id)) return;
      syncAuthAvatar(user.id, response.avatarUrl);

      if (!mounted.current) return;

      setAvatar(response.avatarUrl);
      setPreview(null);
      toast.success("Profile picture removed successfully.");
    } catch (err) {
      if (mounted.current && currentEmployee(user.id)) {
        setError(
          err instanceof Error ? err.message : "Unable to remove your picture.",
        );
      }
    } finally {
      operation.current = false;
      if (mounted.current) setRemovingAvatar(false);
    }
  }

  function validation(index: number): string {
    const todayDate = today();
    if (index === 0) {
      if (!form.district.trim() || form.district.trim().length > 100)
        return "Enter your district (1–100 characters).";
      if (form.address.trim().length > 500)
        return "Address must be at most 500 characters.";
      if (
        form.dateOfBirth &&
        (!validDate(form.dateOfBirth) || form.dateOfBirth > todayDate)
      )
        return "Enter a valid date of birth that is not in the future.";
    }
    if (index === 1) {
      if (!form.headline.trim() || form.headline.trim().length > 150)
        return "Enter a professional headline (1–150 characters).";
      if (!form.summary.trim() || form.summary.trim().length > 5000)
        return "Enter a professional summary (1–5,000 characters).";
      if (!form.availability.trim() || form.availability.length > 100)
        return "Select your availability.";
    }
    if (index === 2) {
      if (!education.length && !experience.length)
        return "Add at least one education or work experience record.";
      if (education.length > 30 || experience.length > 30)
        return "You can add up to 30 records in each section.";
      for (const [i, item] of education.entries()) {
        if (!item.institution.trim() || !item.degree.trim())
          return `Education ${i + 1}: institution and degree are required. Remove empty records.`;
        if (
          item.institution.length > 200 ||
          item.degree.length > 150 ||
          item.fieldOfStudy.length > 150 ||
          item.description.length > 1000
        )
          return `Education ${i + 1}: one or more fields exceed their character limit.`;
        const year = (v: string) =>
          /^\d{4}$/.test(v) &&
          Number(v) >= 1900 &&
          Number(v) <= Number(todayDate.slice(0, 4)) + 10;
        if (
          (item.startYear && !year(item.startYear)) ||
          (item.endYear && !year(item.endYear))
        )
          return `Education ${i + 1}: enter valid four-digit years.`;
        if (
          item.startYear &&
          item.endYear &&
          Number(item.endYear) < Number(item.startYear)
        )
          return `Education ${i + 1}: end year cannot precede start year.`;
      }
      for (const [i, item] of experience.entries()) {
        if (!item.company.trim() || !item.position.trim())
          return `Experience ${i + 1}: company and position are required. Remove empty records.`;
        if (
          item.company.length > 200 ||
          item.position.length > 150 ||
          item.location.length > 200 ||
          item.description.length > 2000 ||
          item.employmentType.length > 100
        )
          return `Experience ${i + 1}: one or more fields exceed their character limit.`;
        const end = item.currentlyWorking ? "" : item.endDate;
        if (
          [item.startDate, end].some(
            (value) => value && (!validDate(value) || value > todayDate),
          )
        )
          return `Experience ${i + 1}: enter valid dates that are not in the future.`;
        if (item.startDate && end && end < item.startDate)
          return `Experience ${i + 1}: end date cannot precede start date.`;
      }
    }
    if (index === 3) {
      if (skillInput.trim())
        return "Add the skill you typed, or clear the input before continuing.";
      if (
        skills.length < 1 ||
        skills.length > 50 ||
        skills.some((skill) => !skill.trim() || skill.length > 60)
      )
        return "Add between 1 and 50 skills, each at most 60 characters.";
      if (
        form.portfolioUrl.trim() &&
        (!validUrl(form.portfolioUrl.trim()) ||
          form.portfolioUrl.trim().length > 2048)
      )
        return "Enter a valid HTTP or HTTPS portfolio link (up to 2,048 characters).";
    }
    return "";
  }

  function goTo(index: number) {
    if (operation.current) return;
    setError("");
    setStep(index);
    window.requestAnimationFrame(() => {
      formTop.current?.focus({ preventScroll: true });
      formTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  async function saveProfile() {
    if (operation.current || !currentEmployee(user.id)) return;
    for (let i = 0; i < STEPS.length - 1; i++) {
      const issue = validation(i);
      if (issue) {
        goTo(i);
        setError(issue);
        return;
      }
    }
    const payload: ProfilePayload = {
      headline: form.headline.trim(),
      summary: form.summary.trim(),
      district: form.district.trim(),
      address: form.address.trim() || null,
      dateOfBirth: form.dateOfBirth
        ? form.dateOfBirth + "T00:00:00.000Z"
        : null,
      portfolioUrl: form.portfolioUrl.trim() || null,
      availability: form.availability.trim(),
      skills: skills.map((skill) => skill.trim()),
      education: education.map((item) => ({
        institution: item.institution.trim(),
        degree: item.degree.trim(),
        fieldOfStudy: item.fieldOfStudy.trim(),
        startYear: item.startYear.trim(),
        endYear: item.endYear.trim(),
        description: item.description.trim(),
      })),
      experience: experience.map((item) => ({
        company: item.company.trim(),
        position: item.position.trim(),
        employmentType: item.employmentType,
        location: item.location.trim(),
        startDate: item.startDate,
        endDate: item.currentlyWorking ? "" : item.endDate,
        currentlyWorking: item.currentlyWorking,
        description: item.description.trim(),
      })),
      completedSteps: STEPS.length,
    };
    operation.current = true;
    setSaving(true);
    setError("");
    try {
      if (isEdit) await profileApi.updateProfile(payload);
      else await profileApi.createProfile(payload);
      if (!mounted.current || !currentEmployee(user.id)) return;
      toast.success(
        isEdit
          ? "Profile updated successfully."
          : "Profile created successfully.",
      );
      router.replace(PROFILE_URL);
    } catch (err) {
      if (mounted.current && currentEmployee(user.id))
        setError(
          err instanceof Error ? err.message : "Unable to save your profile.",
        );
    } finally {
      operation.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (operation.current) return;
    if (step === STEPS.length - 1) {
      void saveProfile();
      return;
    }
    const issue = validation(step);
    if (issue) {
      setError(issue);
      return;
    }
    goTo(step + 1);
  }

  const selectedAvatar = preview || avatarSrc(avatar);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 pb-10">
      <header>
        <Link
          href={PROFILE_URL}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="size-4" /> Back to Profile
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          {isEdit ? "Edit Employee Profile" : "Create Employee Profile"}
        </h1>
        <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
          Add your career information and showcase your skills to employers.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
        <aside className={card + " overflow-hidden"}>
          <div className="border-b border-slate-100 bg-slate-950 p-5 text-white dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">Profile setup</p>
              <span className="text-xs text-indigo-200">
                Step {step + 1} of {STEPS.length}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Wizard position"
              aria-valuemin={0}
              aria-valuemax={4}
              aria-valuenow={step}
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20"
            >
              <div
                className="h-full rounded-full bg-indigo-400 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <nav
            aria-label="Profile steps"
            className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:gap-2 lg:overflow-visible lg:p-4"
          >
            {STEPS.map(({ title, description, icon: Icon }, i) => (
              <button
                key={title}
                type="button"
                aria-current={step === i ? "step" : undefined}
                disabled={busy || i > step}
                onClick={() => goTo(i)}
                className={`flex min-w-[106px] shrink-0 flex-col items-center gap-2 rounded-xl p-3 text-center transition disabled:cursor-default lg:w-full lg:flex-row lg:items-start lg:text-left ${step === i ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : i < step ? "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800" : "text-slate-400 dark:text-slate-500"}`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${i === step ? "bg-indigo-600 text-white" : i < step ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400" : "bg-slate-100 dark:bg-slate-800"}`}
                >
                  {i < step ? (
                    <Check className="size-5" />
                  ) : (
                    <Icon className="size-5" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold leading-5 lg:text-sm">
                    {title}
                  </span>
                  <span className="hidden text-xs leading-5 opacity-75 lg:block">
                    {description}
                  </span>
                </span>
              </button>
            ))}
          </nav>
          <div className="hidden border-t border-slate-100 p-4 text-xs leading-5 text-slate-500 dark:border-slate-800 lg:block">
            Your profile information is saved when you submit the final step.
            Your profile photo is updated immediately.
          </div>
        </aside>

        <form
          noValidate
          onSubmit={submit}
          className={card + " min-w-0 overflow-hidden"}
        >
          <header className="border-b border-slate-100 px-5 py-5 dark:border-slate-800 sm:px-8">
            <h2
              ref={formTop}
              tabIndex={-1}
              className="scroll-mt-24 text-xl font-bold text-slate-900 outline-none dark:text-white"
            >
              {STEPS[step].title}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {STEPS[step].description}
            </p>
          </header>

          <fieldset disabled={busy} className="min-w-0 space-y-6 p-5 sm:p-8">
            {step === 0 && (
              <>
                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
                  <Avatar
                    key={selectedAvatar || "empty"}
                    src={selectedAvatar}
                    name={user.name}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Profile Picture
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      JPG, PNG or WEBP. Maximum 2 MB. Changes are saved
                      immediately.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label
                        className={
                          secondary +
                          " relative cursor-pointer focus-within:ring-2 focus-within:ring-indigo-500 " +
                          (busy ? "cursor-not-allowed opacity-50" : "")
                        }
                      >
                        {uploading ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Camera className="size-4" />
                        )}
                        {uploading
                          ? "Uploading..."
                          : avatar
                            ? "Change Photo"
                            : "Upload Photo"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={uploadAvatar}
                          disabled={busy}
                          className="sr-only"
                          aria-label="Upload profile picture"
                        />
                      </label>

                      {avatar && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void removeAvatar()}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950"
                        >
                          {removingAvatar ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Trash2 className="size-4" />
                          )}
                          {removingAvatar ? "Removing..." : "Remove Photo"}
                        </button>
                      )}
                    </div>
                    <p role="status" className="sr-only">
                      {uploading
                        ? "Uploading profile picture..."
                        : removingAvatar
                          ? "Removing profile picture..."
                          : ""}
                    </p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Full Name" value={user.name} readOnly />
                  <Input label="Email Address" value={user.email} readOnly />
                  <Input
                    label="Phone Number"
                    value={user.phone || ""}
                    readOnly
                    placeholder="Not provided"
                  />
                  <Input
                    label="Date of Birth"
                    type="date"
                    max={today()}
                    value={form.dateOfBirth}
                    onChange={(e) => update("dateOfBirth", e.target.value)}
                  />
                  <Input
                    label="District"
                    required
                    maxLength={100}
                    value={form.district}
                    placeholder="e.g. Dhaka"
                    onChange={(e) => update("district", e.target.value)}
                  />
                  <Input
                    label="Address"
                    maxLength={500}
                    value={form.address}
                    placeholder="Your address"
                    onChange={(e) => update("address", e.target.value)}
                  />
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <Input
                  label="Professional Headline"
                  required
                  maxLength={150}
                  value={form.headline}
                  placeholder="e.g. Frontend Developer"
                  onChange={(e) => update("headline", e.target.value)}
                  hint={`${form.headline.length}/150 characters`}
                />
                <Textarea
                  label="Professional Summary"
                  required
                  rows={7}
                  maxLength={5000}
                  value={form.summary}
                  onChange={(e) => update("summary", e.target.value)}
                  placeholder="Describe your expertise, achievements and career goals."
                  hint={`${form.summary.length}/5,000 characters`}
                />
                <Field label="Availability" required>
                  <select
                    className={inputClass}
                    value={form.availability}
                    onChange={(e) => update("availability", e.target.value)}
                  >
                    {!AVAILABILITY.some(
                      (item) => item.value === form.availability,
                    ) && (
                      <option value={form.availability}>
                        {form.availability}
                      </option>
                    )}
                    {AVAILABILITY.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            )}

            {step === 2 && (
              <>
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      <GraduationCap className="size-5 text-indigo-600" />{" "}
                      Education
                    </h3>
                    <button
                      type="button"
                      disabled={education.length >= 30}
                      className={secondary}
                      onClick={() => {
                        setEducation((old) => [...old, emptyEducation()]);
                        setError("");
                      }}
                    >
                      <Plus className="size-4" /> Add Education
                    </button>
                  </div>
                  {!education.length && (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-700">
                      No education records added.
                    </p>
                  )}
                  {education.map((item, i) => (
                    <div
                      key={i}
                      className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                          Education {i + 1}
                        </p>
                        <button
                          type="button"
                          aria-label={`Remove education ${i + 1}`}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                          onClick={() => {
                            setEducation((old) =>
                              old.filter((_, index) => index !== i),
                            );
                            setError("");
                          }}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                          label="Institution"
                          required
                          maxLength={200}
                          value={item.institution}
                          onChange={(e) =>
                            editEducation(i, "institution", e.target.value)
                          }
                          placeholder="University or school"
                        />
                        <Input
                          label="Degree"
                          required
                          maxLength={150}
                          value={item.degree}
                          onChange={(e) =>
                            editEducation(i, "degree", e.target.value)
                          }
                          placeholder="e.g. BSc"
                        />
                        <Input
                          label="Field of Study"
                          maxLength={150}
                          value={item.fieldOfStudy}
                          onChange={(e) =>
                            editEducation(i, "fieldOfStudy", e.target.value)
                          }
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            label="Start Year"
                            inputMode="numeric"
                            maxLength={4}
                            value={item.startYear}
                            onChange={(e) =>
                              editEducation(i, "startYear", e.target.value)
                            }
                            placeholder="2020"
                          />
                          <Input
                            label="End Year"
                            inputMode="numeric"
                            maxLength={4}
                            value={item.endYear}
                            onChange={(e) =>
                              editEducation(i, "endYear", e.target.value)
                            }
                            placeholder="2024"
                          />
                        </div>
                      </div>
                      <Textarea
                        label="Description"
                        rows={3}
                        maxLength={1000}
                        value={item.description}
                        onChange={(e) =>
                          editEducation(i, "description", e.target.value)
                        }
                      />
                    </div>
                  ))}
                </section>
                <section className="space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      <BriefcaseBusiness className="size-5 text-indigo-600" />{" "}
                      Experience
                    </h3>
                    <button
                      type="button"
                      disabled={experience.length >= 30}
                      className={secondary}
                      onClick={() => {
                        setExperience((old) => [...old, emptyExperience()]);
                        setError("");
                      }}
                    >
                      <Plus className="size-4" /> Add Experience
                    </button>
                  </div>
                  {!experience.length && (
                    <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-700">
                      No work experience added.
                    </p>
                  )}
                  {experience.map((item, i) => (
                    <div
                      key={i}
                      className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                          Experience {i + 1}
                        </p>
                        <button
                          type="button"
                          aria-label={`Remove experience ${i + 1}`}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                          onClick={() => {
                            setExperience((old) =>
                              old.filter((_, index) => index !== i),
                            );
                            setError("");
                          }}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                          label="Company"
                          required
                          maxLength={200}
                          value={item.company}
                          onChange={(e) =>
                            editExperience(i, "company", e.target.value)
                          }
                        />
                        <Input
                          label="Position"
                          required
                          maxLength={150}
                          value={item.position}
                          onChange={(e) =>
                            editExperience(i, "position", e.target.value)
                          }
                        />
                        <Field label="Employment Type">
                          <select
                            className={inputClass}
                            value={item.employmentType}
                            onChange={(e) =>
                              editExperience(
                                i,
                                "employmentType",
                                e.target.value,
                              )
                            }
                          >
                            {!EMPLOYMENT.some(
                              ([value]) => value === item.employmentType,
                            ) && (
                              <option value={item.employmentType}>
                                {item.employmentType}
                              </option>
                            )}
                            {EMPLOYMENT.map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Input
                          label="Location"
                          maxLength={200}
                          value={item.location}
                          onChange={(e) =>
                            editExperience(i, "location", e.target.value)
                          }
                        />
                        <Input
                          label="Start Date"
                          type="date"
                          max={today()}
                          value={item.startDate}
                          onChange={(e) =>
                            editExperience(i, "startDate", e.target.value)
                          }
                        />
                        <Input
                          label="End Date"
                          type="date"
                          min={item.startDate || undefined}
                          max={today()}
                          disabled={item.currentlyWorking}
                          value={item.currentlyWorking ? "" : item.endDate}
                          onChange={(e) =>
                            editExperience(i, "endDate", e.target.value)
                          }
                        />
                      </div>
                      <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={item.currentlyWorking}
                          onChange={(e) =>
                            editExperience(
                              i,
                              "currentlyWorking",
                              e.target.checked,
                            )
                          }
                          className="size-4 accent-indigo-600"
                        />{" "}
                        I currently work here
                      </label>
                      <Textarea
                        label="Description"
                        rows={4}
                        maxLength={2000}
                        value={item.description}
                        onChange={(e) =>
                          editExperience(i, "description", e.target.value)
                        }
                        placeholder="Describe your responsibilities and achievements."
                      />
                    </div>
                  ))}
                </section>
              </>
            )}

            {step === 3 && (
              <>
                <Input
                  label="Portfolio or Website URL"
                  type="url"
                  maxLength={2048}
                  placeholder="https://yourportfolio.com"
                  value={form.portfolioUrl}
                  onChange={(e) => update("portfolioUrl", e.target.value)}
                />
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Skills <span className="text-red-500">*</span>
                  </h3>
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <input
                      aria-label="Add a skill"
                      className={inputClass}
                      maxLength={60}
                      value={skillInput}
                      placeholder="e.g. React, UI Design"
                      onChange={(e) => {
                        setSkillInput(e.target.value);
                        setError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className={primary + " shrink-0"}
                      disabled={!skillInput.trim() || skills.length >= 50}
                      onClick={addSkill}
                    >
                      <Plus className="size-4" /> Add Skill
                    </button>
                  </div>
                  <div className="min-h-20 rounded-xl border border-dashed border-slate-200 p-3 dark:border-slate-700">
                    {skills.length ? (
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill) => (
                          <span
                            key={skill}
                            className="inline-flex max-w-full items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-sm text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-300"
                          >
                            <span className="break-all">{skill}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${skill}`}
                              onClick={() => {
                                setSkills((old) =>
                                  old.filter((item) => item !== skill),
                                );
                                setError("");
                              }}
                              className="shrink-0 rounded hover:text-red-600"
                            >
                              <X className="size-4" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="p-2 text-sm text-slate-500">
                        No skills added yet.
                      </p>
                    )}
                  </div>
                  <p className="text-right text-xs text-slate-500">
                    {skills.length}/50 skills
                  </p>
                </section>
              </>
            )}

            {step === 4 && (
              <>
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="size-5 shrink-0" /> Review your
                  information below, then save your profile.
                </div>
                <ReviewSection
                  title="Personal Information"
                  onEdit={() => goTo(0)}
                >
                  <ReviewValue label="Name" value={user.name} />
                  <ReviewValue label="Email" value={user.email} />
                  <ReviewValue label="Phone" value={user.phone} />
                  <ReviewValue label="Date of Birth" value={form.dateOfBirth} />
                  <ReviewValue label="District" value={form.district} />
                  <ReviewValue label="Address" value={form.address} />
                </ReviewSection>
                <ReviewSection
                  title="Professional Information"
                  onEdit={() => goTo(1)}
                >
                  <ReviewValue label="Headline" value={form.headline} />
                  <ReviewValue
                    label="Availability"
                    value={
                      AVAILABILITY.find(
                        (item) => item.value === form.availability,
                      )?.label ?? form.availability
                    }
                  />
                  <ReviewValue label="Summary" wide value={form.summary} />
                </ReviewSection>
                <ReviewSection
                  title="Education & Experience"
                  onEdit={() => goTo(2)}
                >
                  <ReviewValue
                    label="Education"
                    wide
                    value={
                      education
                        .map((item) =>
                          [
                            item.degree,
                            item.institution,
                            item.fieldOfStudy,
                            [item.startYear, item.endYear]
                              .filter(Boolean)
                              .join(" – "),
                            item.description,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        )
                        .join("\n\n") || "No education added"
                    }
                  />
                  <ReviewValue
                    label="Experience"
                    wide
                    value={
                      experience
                        .map((item) =>
                          [
                            item.position,
                            item.company,
                            item.employmentType.replace(/_/g, " "),
                            item.location,
                            [
                              item.startDate,
                              item.currentlyWorking ? "Present" : item.endDate,
                            ]
                              .filter(Boolean)
                              .join(" – "),
                            item.description,
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        )
                        .join("\n\n") || "No experience added"
                    }
                  />
                </ReviewSection>
                <ReviewSection
                  title="Portfolio & Skills"
                  onEdit={() => goTo(3)}
                >
                  <ReviewValue
                    label="Portfolio"
                    wide
                    value={form.portfolioUrl}
                  />
                  <ReviewValue label="Skills" wide value={skills.join(", ")} />
                </ReviewSection>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 size-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </fieldset>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-950 sm:px-8">
            <button
              type="button"
              disabled={step === 0 || busy}
              className={secondary}
              onClick={() => goTo(step - 1)}
            >
              <ArrowLeft className="size-4" /> Back
            </button>
            <button type="submit" disabled={busy} className={primary}>
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Saving...
                </>
              ) : uploading ? (
                "Uploading photo..."
              ) : removingAvatar ? (
                "Removing photo..."
              ) : step === STEPS.length - 1 ? (
                <>
                  <CheckCircle2 className="size-4" />
                  {isEdit ? "Save Changes" : "Create Profile"}
                </>
              ) : (
                <>
                  Continue <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </footer>
        </form>
      </div>
    </main>
  );
}
