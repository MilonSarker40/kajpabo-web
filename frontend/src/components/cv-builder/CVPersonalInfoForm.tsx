"use client";

import { useEffect, useId, useState } from "react";
import {
  AlertCircle,
  Check,
  Image,
  Link2,
  Loader2,
  Trash2,
  UserRound,
} from "lucide-react";

import { profileApi } from "@/modules/profile/profile.api";
import { resolveCVPhotoUrl } from "@/modules/cv/cv-profile.mapper";
import type { CVPersonalInfo } from "@/modules/cv/cv.types";

interface CVPersonalInfoFormProps {
  value: CVPersonalInfo;
  onChange: (value: CVPersonalInfo) => void;
}

type FieldName = Exclude<keyof CVPersonalInfo, "summary" | "photoUrl">;

interface FieldConfig {
  name: FieldName;
  label: string;
  placeholder: string;
  maxLength: number;
  required?: boolean;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
}

const IDENTITY_FIELDS: FieldConfig[] = [
  {
    name: "fullName",
    label: "Full name",
    placeholder: "Your full name",
    maxLength: 100,
    required: true,
    autoComplete: "name",
  },
  {
    name: "professionalTitle",
    label: "Professional title",
    placeholder: "e.g. Frontend Developer",
    maxLength: 150,
    autoComplete: "organization-title",
  },
  {
    name: "email",
    label: "Email address",
    placeholder: "you@example.com",
    type: "email",
    maxLength: 254,
    required: true,
    autoComplete: "email",
  },
  {
    name: "phone",
    label: "Phone number",
    placeholder: "+8801XXXXXXXXX",
    type: "tel",
    maxLength: 30,
    autoComplete: "tel",
  },
];

const LOCATION_FIELDS: FieldConfig[] = [
  {
    name: "city",
    label: "City / district",
    placeholder: "Dhaka",
    maxLength: 100,
    autoComplete: "address-level2",
  },
  {
    name: "country",
    label: "Country",
    placeholder: "Bangladesh",
    maxLength: 100,
    autoComplete: "country-name",
  },
  {
    name: "address",
    label: "Address",
    placeholder: "Street or area (optional)",
    maxLength: 255,
    autoComplete: "street-address",
  },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50";

const actionClass =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

function PersonalField({
  field,
  value,
  onChange,
}: {
  field: FieldConfig;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();

  return (
    <div className={field.name === "address" ? "sm:col-span-2" : undefined}>
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {field.label}
        {field.required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <input
        id={id}
        type={field.type ?? "text"}
        value={value}
        autoComplete={field.autoComplete}
        required={field.required}
        minLength={field.name === "fullName" ? 2 : undefined}
        maxLength={field.maxLength}
        placeholder={field.placeholder}
        className={inputClass}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function PhotoPreview({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex size-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-indigo-100 text-indigo-700 shadow-sm">
        {src && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={name ? `${name}'s CV photo` : "CV profile photo"}
            crossOrigin="anonymous"
            width={112}
            height={112}
            className="size-full object-cover object-center"
            onError={() => setFailed(true)}
          />
        ) : initials ? (
          <span aria-hidden="true" className="text-3xl font-semibold">
            {initials}
          </span>
        ) : (
          <UserRound className="size-12" aria-hidden="true" />
        )}
      </div>
      {src && failed && (
        <p
          role="status"
          className="max-w-40 text-center text-xs leading-5 text-amber-700"
        >
          Image unavailable or not permitted by its server.
        </p>
      )}
    </div>
  );
}

export default function CVPersonalInfoForm({
  value,
  onChange,
}: CVPersonalInfoFormProps) {
  const urlId = useId();
  const summaryId = useId();
  const [draftUrl, setDraftUrl] = useState(
    () => resolveCVPhotoUrl(value.photoUrl) || value.photoUrl || "",
  );
  const [photoError, setPhotoError] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [profileRequest, setProfileRequest] = useState(0);

  const photoUrl = resolveCVPhotoUrl(value.photoUrl);

  useEffect(() => {
    let active = true;
    setLoadingProfile(true);
    setProfileError(false);

    profileApi
      .getMyProfile()
      .then((user) => {
        if (active) setProfilePhoto(resolveCVPhotoUrl(user.avatarUrl));
      })
      .catch(() => {
        if (active) {
          setProfilePhoto("");
          setProfileError(true);
        }
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [profileRequest]);

  useEffect(() => {
    setDraftUrl(resolveCVPhotoUrl(value.photoUrl) || value.photoUrl || "");
    setPhotoError("");
  }, [value.photoUrl]);

  // Normalize legacy local-avatar paths so the existing backend URL validation accepts them.
  useEffect(() => {
    const stored = value.photoUrl?.trim();
    if (
      stored?.startsWith("/uploads/profile-avatars/") &&
      photoUrl &&
      stored !== photoUrl
    ) {
      onChange({ ...value, photoUrl });
    }
  }, [value, onChange, photoUrl]);

  function updateField(field: keyof CVPersonalInfo, fieldValue: string) {
    onChange({ ...value, [field]: fieldValue });
  }

  function applyPhotoUrl() {
    const resolved = resolveCVPhotoUrl(draftUrl);
    if (!resolved) {
      setPhotoError(
        "Enter a valid HTTP or HTTPS image URL (maximum 500 characters).",
      );
      return;
    }

    setPhotoError("");
    setDraftUrl(resolved);
    updateField("photoUrl", resolved);
  }

  function useProfilePhoto() {
    if (!profilePhoto) return;
    setDraftUrl(profilePhoto);
    setPhotoError("");
    updateField("photoUrl", profilePhoto);
  }

  function removePhoto() {
    setDraftUrl("");
    setPhotoError("");
    updateField("photoUrl", "");
  }

  return (
    <section className="min-w-0 space-y-6">
      <header>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Personal information
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Add your professional identity and contact details.
        </p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <Image size={19} className="text-indigo-600" aria-hidden="true" />
          <h3 className="font-semibold text-slate-900">CV profile photo</h3>
          <span className="ml-auto text-xs text-slate-500">Optional</span>
        </div>

        <div className="flex flex-col items-start gap-5 p-5 sm:flex-row">
          <div className="flex w-full shrink-0 items-center justify-center rounded-xl bg-slate-50 py-5 sm:w-40">
            <PhotoPreview key={photoUrl} src={photoUrl} name={value.fullName} />
          </div>

          <div className="min-w-0 flex-1 space-y-4">
            <p className="text-sm leading-6 text-slate-600">
              Use your existing profile picture or a direct image URL. Removing
              this photo only changes the CV, not your account.
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={useProfilePhoto}
                disabled={
                  loadingProfile || !profilePhoto || profilePhoto === photoUrl
                }
                className={`${actionClass} border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}
              >
                {loadingProfile ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : profilePhoto && profilePhoto === photoUrl ? (
                  <Check size={16} />
                ) : (
                  <UserRound size={16} />
                )}
                {loadingProfile
                  ? "Loading profile..."
                  : profilePhoto && profilePhoto === photoUrl
                    ? "Profile photo selected"
                    : "Use profile photo"}
              </button>

              {(value.photoUrl || draftUrl) && (
                <button
                  type="button"
                  onClick={removePhoto}
                  className={`${actionClass} border border-red-200 text-red-600 hover:bg-red-50`}
                >
                  <Trash2 size={16} /> Remove photo
                </button>
              )}
            </div>

            {!loadingProfile && !profilePhoto && (
              <div className="text-xs text-slate-500">
                {profileError ? (
                  <>
                    <span>Unable to load your profile photo. </span>
                    <button
                      type="button"
                      className="font-semibold text-indigo-600 underline"
                      onClick={() => setProfileRequest((n) => n + 1)}
                    >
                      Try again
                    </button>
                  </>
                ) : (
                  "No profile photo found in your account."
                )}
              </div>
            )}

            <div>
              <label
                htmlFor={urlId}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Image URL
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id={urlId}
                  type="url"
                  value={draftUrl}
                  maxLength={500}
                  onChange={(event) => {
                    setDraftUrl(event.target.value);
                    setPhotoError("");
                  }}
                  placeholder="https://example.com/photo.jpg"
                  className={`${inputClass} min-w-0 flex-1`}
                  aria-invalid={Boolean(photoError)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      applyPhotoUrl();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={applyPhotoUrl}
                  disabled={!draftUrl.trim() || draftUrl.trim() === photoUrl}
                  className={`${actionClass} shrink-0 bg-indigo-600 text-white hover:bg-indigo-700`}
                >
                  <Link2 size={16} /> Apply URL
                </button>
              </div>
              {photoError && (
                <p
                  role="alert"
                  className="mt-2 flex items-start gap-1.5 text-xs text-red-600"
                >
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />{" "}
                  {photoError}
                </p>
              )}
              <p className="mt-2 text-xs leading-5 text-slate-500">
                For PDF export, the image URL must allow cross-origin loading.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-4 font-semibold text-slate-900">
          Personal and contact details
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {IDENTITY_FIELDS.map((field) => (
            <PersonalField
              key={field.name}
              field={field}
              value={value[field.name] ?? ""}
              onChange={(next) => updateField(field.name, next)}
            />
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-4 font-semibold text-slate-900">Location</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {LOCATION_FIELDS.map((field) => (
            <PersonalField
              key={field.name}
              field={field}
              value={value[field.name] ?? ""}
              onChange={(next) => updateField(field.name, next)}
            />
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <label htmlFor={summaryId} className="font-semibold text-slate-900">
            Professional summary
          </label>
          <span className="text-xs tabular-nums text-slate-500">
            {(value.summary ?? "").length}/2000
          </span>
        </div>
        <textarea
          id={summaryId}
          rows={5}
          maxLength={2000}
          value={value.summary ?? ""}
          onChange={(event) => updateField("summary", event.target.value)}
          placeholder="Introduce yourself, highlight your key strengths and describe the value you bring to employers."
          className={`${inputClass} resize-y leading-6`}
        />
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Keep it focused on your skills, achievements and career goals.
        </p>
      </div>
    </section>
  );
}
