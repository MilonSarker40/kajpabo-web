import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import AuthShell from "@/components/auth-shell";
import VerifyOtpForm from "@/components/VerifyOtpForm";

// ==========================================
// PAGE METADATA
// ==========================================

export const metadata: Metadata = {
  title: "Verify OTP",
  description: "Verify your phone number to activate your KajPabo AI account.",
};

// ==========================================
// OTP FORM LOADING
// ==========================================

function VerifyOtpLoading() {
  return (
    <AuthShell
      eyebrow="PHONE VERIFICATION"
      title="Verify your phone"
      subtitle="Please wait while we prepare your verification page."
      footer={null}
    >
      <div
        role="status"
        className="flex min-h-48 flex-col items-center justify-center gap-3"
      >
        <Loader2 className="size-8 animate-spin text-indigo-600" />

        <p className="text-sm font-medium text-slate-500">
          Loading verification...
        </p>
      </div>
    </AuthShell>
  );
}

// ==========================================
// VERIFY OTP PAGE
// ==========================================

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<VerifyOtpLoading />}>
      <VerifyOtpForm />
    </Suspense>
  );
}
