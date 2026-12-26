"use client";

import { useState } from "react";

import Link from "next/link";

import { useRouter, useSearchParams } from "next/navigation";

import { Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { z } from "zod";
import { toast } from "sonner";

import { useAuthStore } from "@/modules/auth/auth.store";

import {
  getSafeApplyRedirect,
  getPostAuthRedirect,
  buildAuthUrl,
} from "@/modules/auth/auth.utils";

// ==========================================
// VALIDATION SCHEMA
// ==========================================

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(254, "Email address is too long"),

  password: z
    .string()
    .min(1, "Password is required")
    .max(72, "Password cannot exceed 72 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// ==========================================
// LOGIN FORM
// ==========================================

export default function LoginForm() {
  const router = useRouter();

  const searchParams = useSearchParams();

  // ========================================
  // SAFE REDIRECT
  // ========================================

  const redirectTo = getSafeApplyRedirect(searchParams.get("redirect"));

  // ========================================
  // AUTH STORE
  // ========================================

  const login = useAuthStore((state) => state.login);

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

    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),

    defaultValues: {
      email: "",
      password: "",
    },
  });

  const busy = isLoading || isSubmitting;

  // ========================================
  // LOGIN SUBMIT
  // ========================================

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const user = await login(values);

      toast.success("Login successful!");

      if (redirectTo && user.role !== "EMPLOYEE") {
        toast.error("Only Employee accounts can apply for jobs.");
      }

      const destination = getPostAuthRedirect(user.role, redirectTo);

      router.replace(destination);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Login failed. Please try again.",
      );
    }
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {/* APPLICATION REDIRECT INFORMATION */}

      {redirectTo && (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
          <p className="text-sm font-medium text-indigo-700">
            Sign in with your Employee account to continue your job application.
          </p>
        </div>
      )}

      {/* EMAIL ADDRESS */}

      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Email Address
        </label>

        <input
          id="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          disabled={busy}
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
        />

        {errors.email && (
          <p className="mt-1.5 text-xs text-red-600">{errors.email.message}</p>
        )}
      </div>

      {/* PASSWORD */}

      <div>
        <label
          htmlFor="password"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Password
        </label>

        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={busy}
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 pr-12 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => setShowPassword((previous) => !previous)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700 disabled:opacity-50"
          >
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>

        {errors.password && (
          <p className="mt-1.5 text-xs text-red-600">
            {errors.password.message}
          </p>
        )}
      </div>

      {/* SUBMIT BUTTON */}

      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Signing in...
          </>
        ) : (
          <>
            Sign In
            <ArrowRight size={18} />
          </>
        )}
      </button>

      {/* REGISTER LINK */}

      <p className="text-center text-sm text-slate-500">
        Don't have an account?{" "}
        <Link
          href={buildAuthUrl("/register", redirectTo)}
          className="font-semibold text-indigo-600 transition hover:text-indigo-700"
        >
          Create account
        </Link>
      </p>
    </form>
  );
}
