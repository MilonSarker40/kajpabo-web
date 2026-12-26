import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import AuthShell from "@/components/auth-shell";
import RegisterForm from "@/components/RegisterForm";

// ==========================================
// PAGE METADATA
// ==========================================

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your KajPabo account and discover career opportunities.",
};

// ==========================================
// REGISTER FORM LOADING
// ==========================================

function RegisterFormLoading() {
  return (
    <div
      role="status"
      className="flex min-h-64 flex-col items-center justify-center gap-3"
    >
      <Loader2 className="size-8 animate-spin text-indigo-600" />

      <p className="text-sm font-medium text-slate-500">
        Loading registration form...
      </p>
    </div>
  );
}

// ==========================================
// REGISTER PAGE
// ==========================================

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="JOIN KAJPABO"
      title="Create your account"
      subtitle="Find your next job, showcase your skills, or hire the right talent."
      footer={null}
    >
      <Suspense fallback={<RegisterFormLoading />}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
