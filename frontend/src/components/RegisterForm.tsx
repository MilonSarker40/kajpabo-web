"use client";

import { useState } from "react";
import Link from "next/link";

import { useRouter, useSearchParams } from "next/navigation";

import {
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  UserRound,
  Building2,
} from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { z } from "zod";
import { toast } from "sonner";

import { useAuthStore } from "@/modules/auth/auth.store";

import {
  getSafeApplyRedirect,
  buildAuthUrl,
  normalizePhoneNumber,
  isValidPhoneNumber,
} from "@/modules/auth/auth.utils";

// ==========================================
// VALIDATION SCHEMA
// ==========================================

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(254, "Email address is too long"),

  phone: z
    .string()
    .trim()
    .refine(isValidPhoneNumber, "Enter a valid Bangladesh phone number")
    .transform(normalizePhoneNumber),

  role: z.enum(["EMPLOYEE", "CLIENT"]),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password cannot exceed 72 characters"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

// ==========================================
// INPUT STYLE
// ==========================================

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const labelClassName = "mb-2 block text-sm font-semibold text-slate-700";

// ==========================================
// REGISTER FORM
// ==========================================

export default function RegisterForm() {
  const router = useRouter();

  const searchParams = useSearchParams();

  // ========================================
  // SAFE REDIRECT
  // ========================================

  const redirectTo = getSafeApplyRedirect(searchParams.get("redirect"));

  // ========================================
  // AUTH STORE
  // ========================================

  const registerUser = useAuthStore((state) => state.register);

  const isLoading = useAuthStore((state) => state.isLoading);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [showPassword, setShowPassword] = useState(false);

  // ========================================
  // FORM
  // ========================================

  const {
    register,
    handleSubmit,
    watch,

    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),

    defaultValues: {
      name: "",
      email: "",
      phone: "",
      role: "EMPLOYEE",
      password: "",
    },
  });

  const selectedRole = watch("role");

  const busy = isLoading || isSubmitting;

  // ========================================
  // SUBMIT REGISTRATION
  // ========================================

  const onSubmit = async (values: RegisterFormValues) => {
    if (redirectTo && values.role !== "EMPLOYEE") {
      toast.error("Only Employee accounts can apply for jobs.");

      return;
    }

    try {
      await registerUser({
        ...values,

        phone: normalizePhoneNumber(values.phone),
      });

      toast.success("Registration successful! Verify your phone number.");

      // ====================================
      // BUILD OTP PAGE URL
      // ====================================

      const params = new URLSearchParams({
        phone: normalizePhoneNumber(values.phone),
      });

      if (redirectTo) {
        params.set("redirect", redirectTo);
      }

      router.push(`/verify-otp?${params.toString()}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again.",
      );
    }
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {/* JOB APPLICATION INFORMATION */}

      {redirectTo && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
          <p className="text-sm font-medium text-indigo-700">
            Create an Employee account to continue your job application.
          </p>
        </div>
      )}

      {/* FULL NAME */}

      <div>
        <label htmlFor="name" className={labelClassName}>
          Full Name
        </label>

        <input
          id="name"
          type="text"
          placeholder="Enter your full name"
          autoComplete="name"
          maxLength={100}
          disabled={busy}
          {...register("name")}
          className={inputClassName}
        />

        <FieldError message={errors.name?.message} />
      </div>

      {/* EMAIL */}

      <div>
        <label htmlFor="email" className={labelClassName}>
          Email Address
        </label>

        <input
          id="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          disabled={busy}
          {...register("email")}
          className={inputClassName}
        />

        <FieldError message={errors.email?.message} />
      </div>

      {/* PHONE NUMBER */}

      <div>
        <label htmlFor="phone" className={labelClassName}>
          Phone Number
        </label>

        <input
          id="phone"
          type="tel"
          inputMode="tel"
          placeholder="01XXXXXXXXX"
          autoComplete="tel"
          disabled={busy}
          {...register("phone")}
          className={inputClassName}
        />

        <FieldError message={errors.phone?.message} />
      </div>

      {/* ACCOUNT ROLE */}

      <fieldset disabled={busy}>
        <legend className={labelClassName}>I want to join as</legend>

        <div className="grid gap-3 sm:grid-cols-2">
          {/* EMPLOYEE */}

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
              selectedRole === "EMPLOYEE"
                ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/10"
                : "border-slate-200 hover:border-indigo-200"
            }`}
          >
            <input
              type="radio"
              value="EMPLOYEE"
              {...register("role")}
              className="mt-1 accent-indigo-600"
            />

            <UserRound size={21} className="shrink-0 text-indigo-600" />

            <div>
              <p className="text-sm font-semibold text-slate-800">Employee</p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Find jobs and build your career.
              </p>
            </div>
          </label>

          {/* CLIENT */}

          <label
            className={`flex items-start gap-3 rounded-xl border p-4 transition ${
              redirectTo
                ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-50"
                : selectedRole === "CLIENT"
                  ? "cursor-pointer border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/10"
                  : "cursor-pointer border-slate-200 hover:border-indigo-200"
            }`}
          >
            <input
              type="radio"
              value="CLIENT"
              disabled={Boolean(redirectTo)}
              {...register("role")}
              className="mt-1 accent-indigo-600"
            />

            <Building2 size={21} className="shrink-0 text-indigo-600" />

            <div>
              <p className="text-sm font-semibold text-slate-800">Client</p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Post jobs and hire talented people.
              </p>
            </div>
          </label>
        </div>

        <FieldError message={errors.role?.message} />
      </fieldset>

      {/* PASSWORD */}

      <div>
        <label htmlFor="password" className={labelClassName}>
          Password
        </label>

        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            maxLength={72}
            disabled={busy}
            {...register("password")}
            className={`${inputClassName} pr-12`}
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => setShowPassword((previous) => !previous)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        <FieldError message={errors.password?.message} />
      </div>

      {/* CREATE ACCOUNT BUTTON */}

      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Creating account...
          </>
        ) : (
          <>
            Create Account
            <ArrowRight size={18} />
          </>
        )}
      </button>

      {/* LOGIN LINK */}

      <p className="text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          href={buildAuthUrl("/login", redirectTo)}
          className="font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

// ==========================================
// FIELD ERROR
// ==========================================

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="mt-1.5 text-xs text-red-600">
      {message}
    </p>
  );
}
