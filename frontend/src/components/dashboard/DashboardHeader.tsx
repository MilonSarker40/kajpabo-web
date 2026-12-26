"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Menu,
  LogOut,
  UserRound,
  ChevronDown,
  MessageSquare,
  ExternalLink,
  CheckCheck,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Building2,
  BriefcaseBusiness,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/modules/auth/auth.store";
import type { UserRole } from "@/modules/auth/auth.types";
import { useNotificationStore } from "@/modules/notifications/notification.store";
import { notificationApi } from "@/modules/notifications/notification.api";
import type { Notification } from "@/modules/notifications/notification.types";
import NotificationItem from "@/components/notifications/NotificationItem";

interface DashboardHeaderProps {
  name: string;
  email: string;
  profileHref: string;
  onMenuClick: () => void;
}
type DropdownType = "notifications" | "profile" | null;

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",

  "/dashboard/admin/analytics": "Analytics",
  "/dashboard/admin/users": "All Users",
  "/dashboard/admin/employees": "Employees",
  "/dashboard/admin/clients": "Clients",
  "/dashboard/admin/jobs": "Job Management",
  "/dashboard/admin/projects": "Project Management",
  "/dashboard/admin/job-categories": "Job Categories",
  "/dashboard/admin/skill-services": "Skill Services",
  "/dashboard/admin/reports": "Reports",
  "/dashboard/admin/audit-logs": "Audit Logs",

  "/dashboard/client/company-profile": "Company Profile",
  "/dashboard/client/company-profile/list": "My Companies",
  "/dashboard/client/company-profile/create": "Create Company",
  "/dashboard/client/jobs": "Manage Jobs",
  "/dashboard/client/jobs/create": "Post a New Job",
  "/dashboard/client/applications": "Job Applications",
  "/dashboard/client/projects": "My Projects",
  "/dashboard/client/projects/create": "Create Project",
  "/dashboard/client/projects/proposals": "Project Proposals",
  "/dashboard/client/hire-requests": "Hire Requests",
  "/dashboard/client/reviews": "Employee Reviews",

  "/dashboard/employee/profile": "My Profile",
  "/dashboard/employee/profile/create": "Create Profile",
  "/dashboard/employee/profile/edit": "Edit Profile",
  "/dashboard/employee/my-skills": "My Skill Services",
  "/dashboard/employee/my-skills/create": "Create Skill Service",
  "/dashboard/employee/resumes": "My Resumes",
  "/dashboard/employee/cv-builder": "CV Builder",
  "/dashboard/employee/applications": "My Applications",
  "/dashboard/employee/projects/proposals": "My Proposals",
  "/dashboard/employee/hire-requests": "Hire Requests",
  "/dashboard/employee/reviews": "My Reviews",

  "/dashboard/messages": "Messages",
  "/dashboard/notifications": "Notifications",
};

const ROLE_CONFIG = {
  ADMIN: {
    label: "Administrator",
    icon: ShieldCheck,
    badgeStyle: "bg-violet-50 text-violet-700",
    avatarStyle: "from-violet-600 to-indigo-700",
  },
  CLIENT: {
    label: "Client",
    icon: Building2,
    badgeStyle: "bg-blue-50 text-blue-700",
    avatarStyle: "from-blue-500 to-indigo-600",
  },
  EMPLOYEE: {
    label: "Employee",
    icon: BriefcaseBusiness,
    badgeStyle: "bg-emerald-50 text-emerald-700",
    avatarStyle: "from-emerald-500 to-teal-600",
  },
} satisfies Record<
  UserRole,
  {
    label: string;
    icon: typeof ShieldCheck;
    badgeStyle: string;
    avatarStyle: string;
  }
>;

function getPageTitle(pathname: string): string {
  const normalizedPath = pathname.replace(/\/+$/, "") || "/";
  if (pageTitles[normalizedPath]) {
    return pageTitles[normalizedPath];
  }
  if (/^\/dashboard\/messages\/[^/]+$/.test(normalizedPath)) {
    return "Conversation";
  }
  if (/^\/dashboard\/client\/jobs\/[^/]+\/edit$/.test(normalizedPath)) {
    return "Edit Job";
  }
  if (/^\/dashboard\/client\/jobs\/[^/]+\/applications$/.test(normalizedPath)) {
    return "Job Applicants";
  }
  if (/^\/dashboard\/client\/projects\/[^/]+\/edit$/.test(normalizedPath)) {
    return "Edit Project";
  }
  if (
    /^\/dashboard\/client\/projects\/[^/]+\/proposals$/.test(normalizedPath)
  ) {
    return "Project Proposals";
  }
  if (/^\/dashboard\/employee\/my-skills\/[^/]+\/edit$/.test(normalizedPath)) {
    return "Edit Skill Service";
  }
  if (normalizedPath.startsWith("/dashboard/employee/cv-builder/")) {
    return "CV Builder";
  }
  const segments = normalizedPath.split("/").filter(Boolean);
  const lastSegment = segments[segments.length - 1];
  if (!lastSegment) {
    return "Dashboard";
  }
  // UUID or database-generated ID
  if (
    /^[a-f0-9-]{20,}$/i.test(lastSegment) ||
    /^[a-z0-9]{24,}$/i.test(lastSegment)
  ) {
    return "Details";
  }
  return lastSegment
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("") || "U"
  );
}

export default function DashboardHeader({
  name,
  email,
  profileHref,
  onMenuClick,
}: DashboardHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  if (!user) return null;
  return (
    <DashboardHeaderContent
      key={user.id}
      name={name}
      email={email}
      profileHref={profileHref}
      onMenuClick={onMenuClick}
      pathname={pathname}
      router={router}
      userId={user.id}
      role={user.role}
    />
  );
}

interface HeaderContentProps extends DashboardHeaderProps {
  pathname: string;
  router: ReturnType<typeof useRouter>;
  userId: string;
  role: UserRole;
}

function DashboardHeaderContent({
  name,
  email,
  profileHref,
  onMenuClick,
  pathname,
  router,
  userId,
  role,
}: HeaderContentProps) {
  const logout = useAuthStore((state) => state.logout);

  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  const [openDropdown, setOpenDropdown] = useState<DropdownType>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [previewNotifications, setPreviewNotifications] = useState<
    Notification[]
  >([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState(0);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationButtonRef = useRef<HTMLButtonElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const logoutLock = useRef(false);
  const markAllLock = useRef(false);

  const pageTitle = getPageTitle(pathname);
  const roleConfig = ROLE_CONFIG[role];
  const RoleIcon = roleConfig.icon;
  const notificationOpen = openDropdown === "notifications";
  const profileOpen = openDropdown === "profile";
  const profileLabel =
    role === "ADMIN"
      ? "Manage Users"
      : role === "CLIENT"
        ? "Company Profile"
        : "My Profile";

  useEffect(() => {
    setOpenDropdown(null);
  }, [pathname]);

  useEffect(() => {
    if (!openDropdown) return;
    function handleOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !dropdownRef.current?.contains(event.target)
      ) {
        setOpenDropdown(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenDropdown(null);
      if (openDropdown === "notifications") {
        notificationButtonRef.current?.focus();
      } else {
        profileButtonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openDropdown]);

  // Fetch only when dropdown is open.
  // This does not change the main notification
  // page's pagination state.
  useEffect(() => {
    if (!notificationOpen) return;
    let cancelled = false;
    async function loadPreview() {
      setPreviewLoading(true);
      setPreviewError(null);
      try {
        const result = await notificationApi.getNotifications(1, 5);
        if (cancelled || useAuthStore.getState().user?.id !== userId) {
          return;
        }
        setPreviewNotifications(
          result.items.filter((notification) => notification.userId === userId),
        );
      } catch {
        if (!cancelled) {
          setPreviewError("Unable to load notifications.");
        }
      } finally {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      }
    }
    void loadPreview();
    return () => {
      cancelled = true;
    };
  }, [notificationOpen, unreadCount, previewVersion, userId]);

  function toggleDropdown(dropdown: DropdownType) {
    setOpenDropdown((previous) => (previous === dropdown ? null : dropdown));
  }

  function closeDropdown() {
    setOpenDropdown(null);
  }

  function refreshPreview() {
    setPreviewVersion((previous) => previous + 1);
  }

  async function handleMarkAsRead(id: string): Promise<void> {
    if (useAuthStore.getState().user?.id !== userId) {
      return;
    }
    const store = useNotificationStore.getState();
    const existsInCurrentPage = store.notifications.some(
      (notification) => notification.id === id,
    );
    if (existsInCurrentPage) {
      await store.markAsRead(id);
    } else {
      // The notification preview may contain an item
      // outside the main notification page.
      await notificationApi.markAsRead(id);
      if (useAuthStore.getState().user?.id !== userId) {
        return;
      }
      const currentStore = useNotificationStore.getState();
      // Refresh the current page without resetting pagination.
      await currentStore
        .fetchNotifications(currentStore.page)
        .catch(() => undefined);
    }
    if (useAuthStore.getState().user?.id !== userId) {
      return;
    }
    setPreviewNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? {
              ...notification,
              readAt: notification.readAt || new Date().toISOString(),
            }
          : notification,
      ),
    );
    refreshPreview();
  }

  async function handleMarkAllAsRead() {
    if (
      markAllLock.current ||
      unreadCount === 0 ||
      useAuthStore.getState().user?.id !== userId
    ) {
      return;
    }
    markAllLock.current = true;
    setMarkingAll(true);
    try {
      await markAllAsRead();
      if (useAuthStore.getState().user?.id !== userId) {
        return;
      }
      setPreviewNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          readAt: notification.readAt || new Date().toISOString(),
        })),
      );
      refreshPreview();
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to mark notifications as read",
      );
    } finally {
      markAllLock.current = false;
      setMarkingAll(false);
    }
  }

  async function handleLogout() {
    if (logoutLock.current) return;
    logoutLock.current = true;
    setLoggingOut(true);
    try {
      await logout();
      closeDropdown();
      toast.success("Logged out successfully");
      router.replace("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to logout");
    } finally {
      logoutLock.current = false;
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-xl sm:gap-3 sm:px-6 lg:px-7">
      <div className="flex min-w-0 items-center gap-3">
        {/* MOBILE SIDEBAR BUTTON */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open sidebar"
          aria-controls="dashboard-sidebar"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-white lg:hidden"
        >
          <Menu size={20} />
        </button>
        {/* PAGE TITLE */}
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-xl">
            {pageTitle}
          </h1>
          <p className="mt-0.5 hidden truncate text-xs text-slate-500 sm:block">
            {roleConfig.label} workspace
          </p>
        </div>
      </div>

      <div
        ref={dropdownRef}
        className="flex shrink-0 items-center gap-2 sm:gap-3"
      >
        <Link
          href="/"
          className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-white hover:text-blue-600 xl:inline-flex"
        >
          Visit Website
          <ExternalLink size={14} />
        </Link>

        <Link
          href="/dashboard/messages"
          onClick={closeDropdown}
          aria-label="Messages"
          title="Messages"
          className={`relative flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition ${
            pathname.startsWith("/dashboard/messages")
              ? "border-blue-200 bg-blue-100 text-blue-700"
              : "border-slate-200 bg-white text-slate-600 hover:bg-white hover:text-blue-600"
          }`}
        >
          <MessageSquare size={19} />
        </Link>

        <button
          ref={notificationButtonRef}
          type="button"
          onClick={() => toggleDropdown("notifications")}
          aria-expanded={notificationOpen}
          aria-controls={
            notificationOpen ? "dashboard-notification-dropdown" : undefined
          }
          aria-label={
            unreadCount > 0
              ? `${unreadCount} unread notifications`
              : "Notifications"
          }
          title="Notifications"
          className={`relative flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition ${
            notificationOpen || pathname.startsWith("/dashboard/notifications")
              ? "border-blue-200 bg-blue-100 text-blue-700"
              : "border-slate-200 bg-white text-slate-600 hover:bg-white hover:text-blue-600"
          }`}
        >
          <Bell size={19} />
          {/* UNREAD COUNT */}
          {unreadCount > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {notificationOpen && (
          <section
            id="dashboard-notification-dropdown"
            aria-label="Recent notifications"
            className="absolute right-2 top-[calc(100%+8px)] z-50 w-[calc(100%_-_16px)] max-w-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.15)] sm:right-6"
          >
            {/* DROPDOWN HEADER */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Notifications
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {unreadCount > 0
                    ? `${unreadCount} unread notifications`
                    : "You are all caught up"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {/* REFRESH */}
                <button
                  type="button"
                  onClick={refreshPreview}
                  disabled={previewLoading}
                  aria-label="Refresh notifications"
                  title="Refresh notifications"
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-40"
                >
                  <RefreshCw
                    size={15}
                    className={previewLoading ? "animate-spin" : ""}
                  />
                </button>
                {/* MARK ALL */}
                <button
                  type="button"
                  onClick={() => void handleMarkAllAsRead()}
                  disabled={unreadCount === 0 || markingAll}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {markingAll ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <CheckCheck size={16} />
                  )}
                  <span>{markingAll ? "Marking..." : "Mark all as read"}</span>
                </button>
              </div>
            </div>
            {/* NOTIFICATION CONTENT */}
            <div
              aria-busy={previewLoading}
              className="max-h-[400px] overflow-y-auto overscroll-contain"
            >
              {/* ERROR */}
              {previewError && (
                <div className="m-3 rounded-xl border border-red-100 bg-red-50 p-4">
                  <p className="text-xs font-medium text-red-700">
                    {previewError}
                  </p>
                  <button
                    type="button"
                    onClick={refreshPreview}
                    className="mt-2 text-xs font-semibold text-red-700 hover:underline"
                  >
                    Try again
                  </button>
                </div>
              )}
              {/* LOADING */}
              {previewLoading && previewNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 p-10">
                  <Loader2 size={26} className="animate-spin text-blue-600" />
                  <p className="text-xs text-slate-500">
                    Loading notifications...
                  </p>
                </div>
              ) : previewNotifications.length === 0 ? (
                !previewError && (
                  <div className="px-5 py-12 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Bell size={28} />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-slate-800">
                      No notifications
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Your latest updates will appear here.
                    </p>
                  </div>
                )
              ) : (
                <div className="divide-y divide-slate-100">
                  {previewNotifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onRead={handleMarkAsRead}
                    />
                  ))}
                </div>
              )}
            </div>
            {/* VIEW ALL NOTIFICATIONS */}
            <div className="border-t border-slate-100 bg-slate-50/60 p-3">
              <Link
                href="/dashboard/notifications"
                onClick={closeDropdown}
                className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 hover:text-blue-700"
              >
                View all notifications
                <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        )}

        <div className="mx-1 hidden h-8 w-px bg-slate-200 sm:block" />

        <div className="relative">
          {/* PROFILE BUTTON */}
          <button
            ref={profileButtonRef}
            type="button"
            onClick={() => toggleDropdown("profile")}
            aria-expanded={profileOpen}
            aria-controls={
              profileOpen ? "dashboard-profile-dropdown" : undefined
            }
            aria-label="Open profile menu"
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm transition hover:bg-white"
          >
            {/* AVATAR */}
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-xs font-bold text-white shadow-sm ${roleConfig.avatarStyle}`}
            >
              {getInitials(name)}
            </div>
            {/* USER INFORMATION */}
            <div className="hidden max-w-[145px] text-left lg:block">
              <p className="truncate text-xs font-bold text-slate-800">
                {name}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {roleConfig.label}
              </p>
            </div>
            <ChevronDown
              size={15}
              className={`mr-1 hidden text-slate-500 transition-transform sm:block ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          {/* PROFILE MENU CONTENT */}
          {profileOpen && (
            <section
              id="dashboard-profile-dropdown"
              aria-label="Profile options"
              className="absolute right-0 top-[calc(100%+12px)] z-50 w-[min(270px,calc(100vw_-_24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.15)]"
            >
              {/* PROFILE INFORMATION */}
              <div className="border-b border-slate-100 bg-slate-50/60 p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-base font-bold text-white ${roleConfig.avatarStyle}`}
                  >
                    {getInitials(name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-slate-900">
                      {name}
                    </h3>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {email}
                    </p>
                    <span
                      className={`mt-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${roleConfig.badgeStyle}`}
                    >
                      <RoleIcon size={12} />
                      {roleConfig.label}
                    </span>
                  </div>
                </div>
              </div>
              {/* ACCOUNT MENU */}
              <div className="space-y-1 p-2">
                {/* DASHBOARD */}
                <Link
                  href="/dashboard"
                  onClick={closeDropdown}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  <RoleIcon size={17} />
                  Dashboard
                </Link>
                {/* PROFILE */}
                <Link
                  href={profileHref}
                  onClick={closeDropdown}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  <UserRound size={17} />
                  {profileLabel}
                </Link>
                {/* MESSAGES */}
                <Link
                  href="/dashboard/messages"
                  onClick={closeDropdown}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  <MessageSquare size={17} />
                  Messages
                </Link>
                {/* NOTIFICATIONS */}
                <Link
                  href="/dashboard/notifications"
                  onClick={closeDropdown}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  <Bell size={17} />
                  <span className="flex-1">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Link>
                {/* VISIT WEBSITE */}
                <Link
                  href="/"
                  onClick={closeDropdown}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  <ExternalLink size={17} />
                  Visit Website
                </Link>
              </div>
              {/* LOGOUT */}
              <div className="border-t border-slate-100 p-2">
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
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
      </div>
    </header>
  );
}
