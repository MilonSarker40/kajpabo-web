"use client";

import { Loader2, MessageCircle } from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import ConversationList from "@/components/messaging/ConversationList";

export default function MessagesPage() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // AUTHENTICATION LOADING
  if (!isInitialized) {
    return (
      <div
        role="status"
        className="flex min-h-80 items-center justify-center gap-3"
      >
        <Loader2 size={24} className="animate-spin text-indigo-600" />
        <p className="text-sm text-slate-500">Loading messages...</p>
      </div>
    );
  }

  // AUTHENTICATION REQUIRED
  if (!isAuthenticated || !user?.id) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <MessageCircle size={36} className="mx-auto text-slate-300" />
        <h1 className="mt-4 text-lg font-bold text-slate-900">Messages</h1>
        <p className="mt-2 text-sm text-slate-500">
          Please log in to access your conversations.
        </p>
      </section>
    );
  }

  // MESSAGES PAGE

  return (
    <section className="mx-auto w-full space-y-6 pb-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Messages
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Connect with clients and professionals, discuss project requirements
          and manage your conversations.
        </p>
      </header>

      <ConversationList key={user.id} currentUserId={user.id} />
    </section>
  );
}
