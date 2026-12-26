import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import AuthShell from "@/components/auth-shell";
import LoginForm from "@/components/LoginForm";

// ==========================================
// PAGE METADATA
// ==========================================

export const metadata: Metadata = {
  title: "Login",
  description: "Login to your KajPabo account.",
};

// ==========================================
// LOGIN FORM LOADING
// ==========================================

function LoginFormLoading() {
  return (
    <div
      role="status"
      className="flex min-h-48 flex-col items-center justify-center gap-3"
    >
      <Loader2 className="size-8 animate-spin text-indigo-600" />

      <p className="text-sm font-medium text-slate-500">
        Loading sign in form...
      </p>
    </div>
  );
}

// ==========================================
// LOGIN PAGE
// ==========================================

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="WELCOME BACK"
      title="Welcome back!"
      subtitle="Sign in to find jobs, hire talent, and manage your career."
      footer={null}
    >
      <Suspense fallback={<LoginFormLoading />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
