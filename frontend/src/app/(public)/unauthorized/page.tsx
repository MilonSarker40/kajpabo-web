import Link from "next/link";
import { ShieldAlert, ArrowLeft, LayoutDashboard } from "lucide-react";

export const metadata = {
  title: "Access Denied | KajPabo AI",
};

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/50">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldAlert size={42} />
        </div>

        <p className="text-sm font-bold uppercase tracking-widest text-red-500">
          Error 403
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
          Access Denied
        </h1>

        <p className="mt-4 text-sm leading-7 text-slate-500">
          You do not have permission to access this page. Please contact your
          administrator if you believe this is a mistake.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
          >
            <LayoutDashboard size={18} />
            Go to Dashboard
          </Link>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            <ArrowLeft size={17} />
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
