"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  BriefcaseBusiness,
  LayoutDashboard,
  ChevronDown,
  LogOut,
  Loader2,
  MessageSquare,
} from "lucide-react";

import { toast } from "sonner";

import MainNavigation from "./MainNavigation";
import MobileMenu from "./MobileMenu";

import NotificationBell from "@/components/notifications/NotificationBell";

import { useAuthStore } from "@/modules/auth/auth.store";

import {
  ROLE_LABELS,
  ROLE_BADGE_STYLES,
  getAccountMenu,
  getInitials,
} from "./header.config";

// ==========================================
// PUBLIC WEBSITE HEADER
// ==========================================

export default function HomeHeader() {
  const router = useRouter();
  const pathname = usePathname();

  // ========================================
  // AUTH STORE
  // ========================================

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  const logout = useAuthStore((state) => state.logout);

  // ========================================
  // DERIVED VALUES
  // ========================================

  const authenticatedUser =
    isInitialized && isAuthenticated && user ? user : null;

  const accountMenu = authenticatedUser
    ? getAccountMenu(authenticatedUser.role)
    : [];

  // ========================================
  // LOCAL STATE
  // ========================================

  const [profileOpen, setProfileOpen] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  // ========================================
  // REFS
  // ========================================

  const profileRef = useRef<HTMLDivElement>(null);

  const profileButtonRef = useRef<HTMLButtonElement>(null);

  const logoutLock = useRef(false);

  // ========================================
  // CLOSE PROFILE ON ROUTE CHANGE
  // ========================================

  useEffect(() => {
    setProfileOpen(false);
  }, [pathname, authenticatedUser?.id]);

  // ========================================
  // OUTSIDE CLICK AND ESCAPE
  // ========================================

  useEffect(() => {
    if (!profileOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !profileRef.current?.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      setProfileOpen(false);

      profileButtonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen]);

  // ========================================
  // CLOSE PROFILE
  // ========================================

  function closeProfile() {
    setProfileOpen(false);
  }

  // ========================================
  // LOGOUT
  // ========================================

  async function handleLogout(): Promise<void> {
    if (logoutLock.current) return;

    logoutLock.current = true;

    setLoggingOut(true);

    try {
      await logout();

      closeProfile();

      router.replace("/login");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to logout. Please try again.",
      );
    } finally {
      logoutLock.current = false;

      setLoggingOut(false);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 shadow-[0_2px_15px_rgba(15,23,42,0.025)] backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8">
        {/* =====================================
            LOGO
        ===================================== */}

        <Link
          href="/"
          aria-label="KajPabo homepage"
          className="group flex shrink-0 items-center gap-2.5"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-violet-700 text-white shadow-md shadow-violet-500/20 transition group-hover:shadow-lg">
            <BriefcaseBusiness size={22} strokeWidth={2} />
          </span>

          <span className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Kaj<span className="text-violet-700">Pabo</span>
          </span>
        </Link>

        {/* =====================================
            DESKTOP NAVIGATION
        ===================================== */}

        <MainNavigation key={pathname} />

        {/* =====================================
            DESKTOP ACTIONS
        ===================================== */}

        <div className="hidden shrink-0 items-center gap-2 xl:flex">
          {/* ===================================
              AUTH LOADING
          =================================== */}

          {!isInitialized ? (
            <div
              role="status"
              aria-label="Checking authentication"
              className="flex items-center gap-3"
            >
              <div className="h-10 w-24 animate-pulse rounded-xl bg-slate-100" />

              <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
            </div>
          ) : authenticatedUser ? (
            <>
              {/* ===============================
                  MESSAGES
              =============================== */}

              <Link
                href="/dashboard/messages"
                title="Messages"
                aria-label="Messages"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
              >
                <MessageSquare size={20} />
              </Link>

              {/* ===============================
                  NOTIFICATIONS
              =============================== */}

              <NotificationBell
                iconSize={21}
                className="hover:bg-violet-50 hover:text-violet-700"
              />

              {/* ===============================
                  DASHBOARD BUTTON
              =============================== */}

              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-purple-600 to-violet-700 px-4 text-sm font-semibold text-white shadow-sm shadow-violet-500/20 transition hover:from-purple-700 hover:to-violet-800"
              >
                <LayoutDashboard size={17} />
                Dashboard
              </Link>

              {/* DIVIDER */}

              <div className="mx-1 h-8 w-px bg-slate-200" />

              {/* ===============================
                  PROFILE DROPDOWN
              =============================== */}

              <div ref={profileRef} className="relative">
                {/* PROFILE BUTTON */}

                <button
                  ref={profileButtonRef}
                  type="button"
                  onClick={() => setProfileOpen((previous) => !previous)}
                  aria-label="Open account menu"
                  aria-expanded={profileOpen}
                  aria-controls={
                    profileOpen ? "public-profile-menu" : undefined
                  }
                  className="flex items-center gap-1.5 rounded-full border border-violet-100 bg-violet-50/60 p-1 transition hover:bg-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 text-xs font-bold text-white">
                    {getInitials(authenticatedUser.name)}
                  </span>

                  <ChevronDown
                    size={15}
                    className={`mr-1 text-slate-500 transition-transform duration-200 ${
                      profileOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* PROFILE CONTENT */}

                {profileOpen && (
                  <section
                    id="public-profile-menu"
                    aria-label="Account options"
                    className="absolute right-0 top-[calc(100%+14px)] z-50 w-[285px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.15)]"
                  >
                    {/* USER DETAILS */}

                    <div className="border-b border-slate-100 bg-gradient-to-br from-violet-50 to-white p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-sm font-bold text-white">
                          {getInitials(authenticatedUser.name)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold text-slate-900">
                            {authenticatedUser.name}
                          </h3>

                          <p className="mt-1 truncate text-xs text-slate-500">
                            {authenticatedUser.email}
                          </p>

                          <span
                            className={`mt-2 inline-flex rounded-md px-2 py-1 text-[10px] font-semibold ${
                              ROLE_BADGE_STYLES[authenticatedUser.role]
                            }`}
                          >
                            {ROLE_LABELS[authenticatedUser.role]}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* ACCOUNT NAVIGATION */}

                    <nav
                      aria-label="Account navigation"
                      className="space-y-1 p-2"
                    >
                      {accountMenu.map((item) => {
                        const Icon = item.icon;

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={closeProfile}
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                          >
                            <Icon size={17} className="shrink-0" />

                            {item.label}
                          </Link>
                        );
                      })}
                    </nav>

                    {/* LOGOUT */}

                    <div className="border-t border-slate-100 p-2">
                      <button
                        type="button"
                        onClick={() => void handleLogout()}
                        disabled={loggingOut}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {loggingOut ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <LogOut size={17} />
                        )}

                        {loggingOut ? "Logging out..." : "Logout"}
                      </button>
                    </div>
                  </section>
                )}
              </div>
            </>
          ) : (
            <>
              {/* ===============================
                  GUEST LOGIN
              =============================== */}

              <Link
                href="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-violet-50 hover:text-violet-700"
              >
                Login
              </Link>

              {/* ===============================
                  GUEST REGISTRATION
              =============================== */}

              <Link
                href="/register"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-xl bg-gradient-to-r from-purple-600 to-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-violet-500/20 transition hover:from-purple-700 hover:to-violet-800"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* =====================================
            MOBILE AND TABLET ACTIONS
        ===================================== */}

        <div className="flex shrink-0 items-center gap-2 xl:hidden">
          {authenticatedUser && (
            <NotificationBell
              iconSize={21}
              className="hover:bg-violet-50 hover:text-violet-700"
            />
          )}

          <MobileMenu
            key={`${pathname}-${authenticatedUser?.id ?? "guest"}`}
            isInitialized={isInitialized}
            user={authenticatedUser}
            loggingOut={loggingOut}
            onLogout={handleLogout}
          />
        </div>
      </div>
    </header>
  );
}
