"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ClipboardEvent,
} from "react";

import Link from "next/link";

import { useRouter, useSearchParams } from "next/navigation";

import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";

import { toast } from "sonner";

import AuthShell from "./auth-shell";

import { useAuthStore } from "@/modules/auth/auth.store";

import {
  getSafeApplyRedirect,
  getPostAuthRedirect,
  buildAuthUrl,
  normalizePhoneNumber,
  isValidPhoneNumber,
} from "@/modules/auth/auth.utils";

// ==========================================
// CONSTANTS
// ==========================================

const OTP_LENGTH = 6;

const RESEND_COOLDOWN = 30;

// ==========================================
// EMPTY OTP
// ==========================================

function createEmptyOtp(): string[] {
  return Array.from({ length: OTP_LENGTH }, () => "");
}

// ==========================================
// VERIFY OTP FORM
// ==========================================

export default function VerifyOtpForm() {
  const router = useRouter();

  const searchParams = useSearchParams();

  // ========================================
  // URL PARAMETERS
  // ========================================

  const phone = normalizePhoneNumber(searchParams.get("phone") ?? "");

  const redirectTo = getSafeApplyRedirect(searchParams.get("redirect"));

  const validPhone = isValidPhoneNumber(phone);

  // ========================================
  // AUTH STORE
  // ========================================

  const verifyOtp = useAuthStore((state) => state.verifyOtp);

  const requestOtp = useAuthStore((state) => state.requestOtp);

  const isLoading = useAuthStore((state) => state.isLoading);

  // ========================================
  // LOCAL STATE
  // ========================================

  const [otp, setOtp] = useState<string[]>(createEmptyOtp);

  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);

  const [verifying, setVerifying] = useState(false);

  const [resending, setResending] = useState(false);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const actionLock = useRef(false);

  const busy = isLoading || verifying || resending;

  const otpCode = otp.join("");

  const isOtpComplete =
    /^\d{6}$/.test(otpCode) && otp.every((value) => /^\d$/.test(value));

  // ========================================
  // COUNTDOWN
  // ========================================

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = window.setTimeout(() => {
      setCountdown((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [countdown]);

  // ========================================
  // FOCUS INPUT
  // ========================================

  function focusInput(index: number) {
    if (index < 0 || index >= OTP_LENGTH) {
      return;
    }

    otpRefs.current[index]?.focus();
  }

  // ========================================
  // INSERT OTP DIGITS
  // ========================================

  function insertDigits(index: number, value: string) {
    const digits = value.replace(/\D/g, "");

    if (!digits) {
      setOtp((previous) =>
        previous.map((digit, i) => (i === index ? "" : digit)),
      );

      return;
    }

    // A complete pasted code starts
    // from the first input.

    const startIndex = digits.length >= OTP_LENGTH ? 0 : index;

    const insertedDigits = digits.slice(0, OTP_LENGTH - startIndex);

    setOtp((previous) => {
      const updated = [...previous];

      insertedDigits.split("").forEach((digit, offset) => {
        updated[startIndex + offset] = digit;
      });

      return updated;
    });

    const nextIndex = Math.min(
      startIndex + insertedDigits.length,
      OTP_LENGTH - 1,
    );

    focusInput(nextIndex);
  }

  // ========================================
  // OTP INPUT CHANGE
  // ========================================

  function handleOtpChange(index: number, value: string) {
    if (busy) return;

    insertDigits(index, value);
  }

  // ========================================
  // OTP PASTE
  // ========================================

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();

    if (busy) return;

    const pastedValue = event.clipboardData.getData("text");

    const digits = pastedValue.replace(/\D/g, "");

    if (!digits) return;

    insertDigits(index, digits);
  }

  // ========================================
  // KEYBOARD NAVIGATION
  // ========================================

  function handleKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (busy) return;

    if (event.key === "Backspace") {
      event.preventDefault();

      if (otp[index]) {
        setOtp((previous) =>
          previous.map((digit, i) => (i === index ? "" : digit)),
        );
      } else if (index > 0) {
        setOtp((previous) =>
          previous.map((digit, i) => (i === index - 1 ? "" : digit)),
        );

        focusInput(index - 1);
      }

      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();

      focusInput(index - 1);
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();

      focusInput(index + 1);
    }

    if (event.key === "Delete") {
      event.preventDefault();

      setOtp((previous) =>
        previous.map((digit, i) => (i === index ? "" : digit)),
      );
    }
  }

  // ========================================
  // VERIFY OTP
  // ========================================

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || actionLock.current) {
      return;
    }

    if (!validPhone) {
      toast.error("Invalid phone number. Please register again.");

      return;
    }

    if (!isOtpComplete) {
      toast.error("Please enter the 6-digit verification code.");

      return;
    }

    actionLock.current = true;

    setVerifying(true);

    let verifiedSuccessfully = false;

    try {
      const user = await verifyOtp({
        phone,

        code: otpCode,
      });

      verifiedSuccessfully = true;

      toast.success("Phone number verified successfully!");

      if (redirectTo && user.role !== "EMPLOYEE") {
        toast.error("Only Employee accounts can apply for jobs.");
      }

      const destination = getPostAuthRedirect(user.role, redirectTo);

      router.replace(destination);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "OTP verification failed. Please try again.",
      );
    } finally {
      if (!verifiedSuccessfully) {
        actionLock.current = false;

        setVerifying(false);
      }
    }
  }

  // ========================================
  // RESEND OTP
  // ========================================

  async function handleResend() {
    if (!validPhone || countdown > 0 || busy || actionLock.current) {
      return;
    }

    actionLock.current = true;

    setResending(true);

    try {
      await requestOtp({ phone });

      setOtp(createEmptyOtp());

      setCountdown(RESEND_COOLDOWN);

      toast.success("A new OTP has been sent to your phone.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to resend OTP. Please try again.",
      );
    } finally {
      actionLock.current = false;

      setResending(false);
    }
  }

  // ========================================
  // INVALID OR MISSING PHONE
  // ========================================

  if (!validPhone) {
    return (
      <AuthShell
        eyebrow="VERIFICATION REQUIRED"
        title="Phone number not found"
        subtitle="Please complete the registration process before verifying your phone."
        footer={null}
      >
        <div className="text-center">
          <Link
            href={buildAuthUrl("/register", redirectTo)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <ArrowLeft size={16} />
            Back to Registration
          </Link>
        </div>
      </AuthShell>
    );
  }

  // ========================================
  // OTP PAGE
  // ========================================

  return (
    <AuthShell
      eyebrow="PHONE VERIFICATION"
      title="Verify your phone"
      subtitle="Enter the 6-digit verification code sent to your registered phone number."
      footer={
        <Link
          href={buildAuthUrl("/register", redirectTo)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={15} />
          Back to registration
        </Link>
      }
    >
      {/* ====================================
          PHONE INFORMATION
      ==================================== */}

      <div className="mb-7 flex flex-col items-center text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-600">
          <ShieldCheck size={32} />
        </div>

        <p className="text-sm text-slate-500">Verification code sent to</p>

        <p className="mt-1 font-bold tracking-wide text-slate-800">{phone}</p>
      </div>

      {/* ====================================
          OTP FORM
      ==================================== */}

      <form onSubmit={handleVerify} className="space-y-6">
        <fieldset disabled={busy}>
          <legend className="mb-4 w-full text-center text-sm font-semibold text-slate-700">
            Enter verification code
          </legend>

          {/* SIX OTP INPUTS */}

          <div className="mx-auto grid max-w-sm grid-cols-6 gap-2 sm:gap-3">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  otpRefs.current[index] = element;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={OTP_LENGTH}
                value={digit}
                disabled={busy}
                onChange={(event) => handleOtpChange(index, event.target.value)}
                onPaste={(event) => handlePaste(index, event)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onFocus={(event) => event.target.select()}
                placeholder="0"
                aria-label={`OTP digit ${index + 1}`}
                className={`aspect-square w-full min-w-0 rounded-xl border text-center text-lg font-bold text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:opacity-60 sm:text-2xl ${
                  digit
                    ? "border-indigo-300 bg-indigo-50"
                    : "border-slate-200 bg-slate-50"
                }`}
              />
            ))}
          </div>

          <p className="mt-3 text-center text-xs text-slate-400">
            You can also paste the verification code.
          </p>
        </fieldset>

        {/* VERIFY BUTTON */}

        <button
          type="submit"
          disabled={busy || !isOtpComplete}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {verifying ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              <CheckCircle2 size={18} />
              Verify & Continue
            </>
          )}
        </button>
      </form>

      {/* ====================================
          DIVIDER
      ==================================== */}

      <div className="my-7 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />

        <span className="text-xs font-medium text-slate-400">
          DIDN'T RECEIVE THE CODE?
        </span>

        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {/* ====================================
          RESEND OTP
      ==================================== */}

      <div className="text-center">
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={countdown > 0 || busy}
          className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 transition hover:text-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          {resending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <MessageSquareText size={16} />
          )}

          {resending ? "Sending..." : "Resend OTP"}
        </button>

        {countdown > 0 && (
          <p className="mt-2 text-xs text-slate-400">
            You can request a new code in{" "}
            <span className="font-bold tabular-nums text-indigo-600">
              {countdown}s
            </span>
          </p>
        )}
      </div>

      {/* ====================================
          SECURITY INFORMATION
      ==================================== */}

      <div className="mt-7 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-indigo-600" />

        <p className="text-xs leading-6 text-slate-600">
          Never share your verification code with anyone. Phone verification
          helps protect your KajPabo AI account.
        </p>
      </div>
    </AuthShell>
  );
}
