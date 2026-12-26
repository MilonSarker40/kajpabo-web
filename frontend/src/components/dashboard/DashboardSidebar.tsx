"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  UserRound,
  Search,
  BriefcaseBusiness,
  FileText,
  MessageSquare,
  Users,
  UserCheck,
  FolderKanban,
  Tags,
  BarChart3,
  X,
  Bell,
  Award,
  Send,
  ChevronRight,
  ChevronDown,
  Building2,
  ClipboardList,
  PlusCircle,
  Store,
  Handshake,
  ShieldCheck,
  Flag,
  Globe,
  ArrowUpRight,
  FilePlus2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AuthUser, UserRole } from "@/modules/auth/auth.types";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useNotificationStore } from "@/modules/notifications/notification.store";
import messagingApi from "@/modules/messaging/messaging.api";
import { getSocket, getSocketUserId } from "@/lib/socket";

// ==========================================
// SIDEBAR PROPS
// ==========================================
interface DashboardSidebarProps {
  user: AuthUser;
  open: boolean;
  onClose: () => void;
}

// ==========================================
// MENU TYPES
// ==========================================
interface MenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
  externalWorkspace?: boolean;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

// ==========================================
// ROLE CONFIGURATION
// ==========================================
const ROLE_CONFIG: Record<
  UserRole,
  {
    label: string;
    icon: LucideIcon;
    style: string;
  }
> = {
  ADMIN: {
    label: "Administration",
    icon: ShieldCheck,
    style: "bg-violet-50 text-violet-700",
  },

  CLIENT: {
    label: "Client Workspace",
    icon: Building2,
    style: "bg-blue-50 text-blue-700",
  },

  EMPLOYEE: {
    label: "Employee Workspace",
    icon: UserRound,
    style: "bg-emerald-50 text-emerald-700",
  },
};

// ==========================================
// SHARED MENU GROUP
// ==========================================
const COMMUNICATION_MENU: MenuGroup = {
  title: "Communication",

  items: [
    {
      label: "Messages",
      href: "/dashboard/messages",
      icon: MessageSquare,
    },
    {
      label: "Notifications",
      href: "/dashboard/notifications",
      icon: Bell,
    },
  ],
};

// ==========================================
// ROLE-BASED SIDEBAR MENUS
// ==========================================

const MENUS: Record<UserRole, MenuGroup[]> = {
  // ========================================
  // ADMIN MENU
  // ========================================

  ADMIN: [
    {
      title: "Overview",

      items: [
        {
          label: "Dashboard",
          href: "/dashboard",
          icon: LayoutDashboard,
        },
        {
          label: "Analytics",
          href: "/dashboard/admin/analytics",
          icon: BarChart3,
        },
      ],
    },

    {
      title: "User Management",

      items: [
        {
          label: "All Users",
          href: "/dashboard/admin/users",
          icon: Users,
        },
        {
          label: "Employees",
          href: "/dashboard/admin/employees",
          icon: UserCheck,
        },
      ],
    },

    {
      title: "Content Moderation",

      items: [
        {
          label: "Job Reviews",
          href: "/dashboard/admin/jobs",
          icon: BriefcaseBusiness,
        },
        {
          label: "Project Reviews",
          href: "/dashboard/admin/projects",
          icon: FolderKanban,
        },
        {
          label: "Service Reviews",
          href: "/dashboard/admin/skill-services",
          icon: Store,
        },
      ],
    },

    {
      title: "Platform Management",

      items: [
        {
          label: "Job Categories",
          href: "/dashboard/admin/job-categories",
          icon: Tags,
        },
        {
          label: "Reports",
          href: "/dashboard/admin/reports",
          icon: Flag,
        },
        {
          label: "Audit Logs",
          href: "/dashboard/admin/audit-logs",
          icon: ClipboardList,
        },
      ],
    },

    COMMUNICATION_MENU,
  ],

  // ========================================
  // CLIENT MENU
  // ========================================

  CLIENT: [
    {
      title: "Overview",

      items: [
        {
          label: "Dashboard",
          href: "/dashboard",
          icon: LayoutDashboard,
        },
      ],
    },

    {
      title: "Company Management",

      items: [
        {
          label: "My Companies",
          href: "/dashboard/client/company-profile/list",
          icon: Building2,
        },
        {
          label: "Add Company",
          href: "/dashboard/client/company-profile/create",
          icon: PlusCircle,
        },
      ],
    },

    {
      title: "Recruitment",

      items: [
        {
          label: "My Jobs",
          href: "/dashboard/client/jobs",
          icon: BriefcaseBusiness,
        },
        {
          label: "Post a Job",
          href: "/dashboard/client/jobs/create",
          icon: PlusCircle,
        },
        {
          label: "Applications",
          href: "/dashboard/client/applications",
          icon: Users,
        },
      ],
    },

    {
      title: "Projects",

      items: [
        {
          label: "My Projects",
          href: "/dashboard/client/projects",
          icon: FolderKanban,
        },
        {
          label: "Create Project",
          href: "/dashboard/client/projects/create",
          icon: PlusCircle,
        },
        {
          label: "Project Proposals",
          href: "/dashboard/client/projects/proposals",
          icon: FileText,
        },
      ],
    },

    {
      title: "Talent & Hiring",

      items: [
        {
          label: "Browse Services",
          href: "/skills",
          icon: Store,
          externalWorkspace: true,
        },
        {
          label: "Hire Requests",
          href: "/dashboard/client/hire-requests",
          icon: Handshake,
        },
      ],
    },

    COMMUNICATION_MENU,
  ],

  // ========================================
  // EMPLOYEE MENU
  // ========================================

  EMPLOYEE: [
    {
      title: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/dashboard",
          icon: LayoutDashboard,
        },
      ],
    },

    {
      title: "Career Profile",
      items: [
        {
          label: "My Profile",
          href: "/dashboard/employee/profile",
          icon: UserRound,
        },
        {
          label: "My Resumes",
          href: "/dashboard/employee/resumes",
          icon: FileText,
        },
        {
          label: "CV Builder",
          href: "/dashboard/employee/cv-builder",
          icon: FilePlus2,
        },
      ],
    },

    {
      title: "Job Opportunities",
      items: [
        {
          label: "Find Jobs",
          href: "/jobs",
          icon: Search,
          externalWorkspace: true,
        },
        {
          label: "My Applications",
          href: "/dashboard/employee/applications",
          icon: ClipboardList,
        },
      ],
    },

    {
      title: "Freelance Projects",
      items: [
        {
          label: "Find Projects",
          href: "/projects",
          icon: FolderKanban,
          externalWorkspace: true,
        },
        {
          label: "My Proposals",
          href: "/dashboard/employee/projects/proposals",
          icon: Send,
        },
      ],
    },

    {
      title: "My Services",
      items: [
        {
          label: "Manage Services",
          href: "/dashboard/employee/my-skills",
          icon: Award,
        },
        {
          label: "Create Service",
          href: "/dashboard/employee/my-skills/create",
          icon: PlusCircle,
        },
        {
          label: "Hire Requests",
          href: "/dashboard/employee/hire-requests",
          icon: Handshake,
        },
      ],
    },

    COMMUNICATION_MENU,
  ],
};

// ==========================================
// GET ACTIVE MENU ROUTE
// ==========================================

function getActiveHref(
  pathname: string,
  groups: MenuGroup[],
): string | undefined {
  return groups
    .flatMap((group) => group.items)
    .filter((item) => {
      if (pathname === item.href) {
        return true;
      }

      if (item.href === "/dashboard") {
        return false;
      }

      return pathname.startsWith(`${item.href}/`);
    })
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

// ==========================================
// COMMUNICATION BADGES
// ==========================================

const MESSAGES_ROUTE = "/dashboard/messages";
const NOTIFICATIONS_ROUTE = "/dashboard/notifications";
const MAX_BADGE_COUNT = 99;
const MESSAGE_REFRESH_DELAY = 250;
const MESSAGE_FALLBACK_INTERVAL = 30_000;

function normalizeUnreadCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : 0;
}

// The messages badge represents unread messages, not NEW_MESSAGE
// notifications. Fetch a read-only conversation snapshot so marking a
// notification as read cannot incorrectly clear the messages badge.
// This does not mutate the active chat or register another connection.
function useUnreadMessageCount(userId: string): number {
  const [snapshot, setSnapshot] = useState<{
    userId: string;
    count: number;
  } | null>(null);

  useEffect(() => {
    let disposed = false;
    let busy = false;
    let dirty = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    type SharedSocket = NonNullable<ReturnType<typeof getSocket>>;

    let boundSocket: SharedSocket | null = null;
    let detachListeners: (() => void) | null = null;

    function isCurrentSession(): boolean {
      const auth = useAuthStore.getState();

      return (
        !disposed &&
        auth.isInitialized &&
        auth.isAuthenticated &&
        auth.user?.id === userId
      );
    }

    function scheduleRefresh(): void {
      if (!isCurrentSession()) return;

      dirty = true;

      if (busy || timer !== null) return;

      timer = setTimeout(() => {
        timer = null;
        void refresh();
      }, MESSAGE_REFRESH_DELAY);
    }

    async function refresh(): Promise<void> {
      if (!isCurrentSession() || busy) return;

      busy = true;
      dirty = false;

      try {
        const conversations = await messagingApi.getConversations();

        if (!isCurrentSession()) return;

        // The existing API scopes all conversations to the current
        // session. Reject inconsistent responses instead of showing
        // another account's unread totals.
        if (
          !Array.isArray(conversations) ||
          conversations.some(
            (conversation) =>
              !Array.isArray(conversation.participants) ||
              !conversation.participants.some((item) => item.userId === userId),
          )
        ) {
          return;
        }

        const uniqueConversations = new Map(
          conversations.map((conversation) => [conversation.id, conversation]),
        );

        const count = [...uniqueConversations.values()].reduce(
          (total, conversation) =>
            total + normalizeUnreadCount(conversation.unreadCount),
          0,
        );

        // If a message/read event arrived during the request, do not
        // apply the potentially stale snapshot. Reconcile again.
        if (!dirty) {
          setSnapshot({ userId, count });
        }
      } catch {
        // Preserve the previous count on temporary network errors.
        // The next socket event or fallback refresh will reconcile it.
      } finally {
        busy = false;

        if (dirty && isCurrentSession()) {
          scheduleRefresh();
        }
      }
    }

    function bindSharedSocket(): void {
      if (!isCurrentSession()) return;

      const socket = getSocketUserId() === userId ? getSocket() : null;
      if (socket === boundSocket) return;

      detachListeners?.();
      detachListeners = null;
      boundSocket = socket;

      if (!socket) return;

      function isCurrentSocket(): boolean {
        return (
          isCurrentSession() &&
          boundSocket === socket &&
          getSocket() === socket &&
          getSocketUserId() === userId
        );
      }

      function handleMessageChange(): void {
        if (isCurrentSocket()) scheduleRefresh();
      }

      function handleSocketReady(event?: { userId?: string }): void {
        if (isCurrentSocket() && event?.userId === userId) {
          scheduleRefresh();
        }
      }

      // The notification event can also trigger reconciliation if the
      // independent message:new delivery did not arrive.
      function handleNotification(event?: {
        userId?: string;
        type?: string;
      }): void {
        if (
          isCurrentSocket() &&
          event?.userId === userId &&
          event.type === "NEW_MESSAGE"
        ) {
          scheduleRefresh();
        }
      }

      socket.on("connect", handleMessageChange);
      socket.on("socket:ready", handleSocketReady);
      socket.on("message:new", handleMessageChange);
      socket.on("message:read", handleMessageChange);
      socket.on("notification:new", handleNotification);

      detachListeners = () => {
        socket.off("connect", handleMessageChange);
        socket.off("socket:ready", handleSocketReady);
        socket.off("message:new", handleMessageChange);
        socket.off("message:read", handleMessageChange);
        socket.off("notification:new", handleNotification);
      };
    }

    function handleResume(): void {
      if (!isCurrentSession() || document.visibilityState !== "visible") {
        return;
      }

      bindSharedSocket();
      scheduleRefresh();
    }

    // DashboardShell owns the shared connection. The sidebar is mounted
    // inside it and may run its effect before the parent connects.
    // Recheck the connection after effects have run and on the fallback.
    bindSharedSocket();
    const initialBind = setTimeout(bindSharedSocket, 0);
    scheduleRefresh();

    const fallback = setInterval(handleResume, MESSAGE_FALLBACK_INTERVAL);

    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);
    window.addEventListener("online", handleResume);

    return () => {
      disposed = true;

      if (timer !== null) clearTimeout(timer);
      clearTimeout(initialBind);
      clearInterval(fallback);
      detachListeners?.();

      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
      window.removeEventListener("online", handleResume);
    };
  }, [userId]);

  return snapshot?.userId === userId ? snapshot.count : 0;
}

function UnreadBadge({
  count,
  kind,
}: {
  count: number;
  kind: "message" | "notification";
}) {
  if (count <= 0) return null;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold leading-none tabular-nums text-white ${
        kind === "notification" ? "bg-red-500" : "bg-indigo-600"
      }`}
    >
      {count > MAX_BADGE_COUNT ? "99+" : count}
    </span>
  );
}

// ==========================================
// DASHBOARD SIDEBAR
// ==========================================

export default function DashboardSidebar({
  user,
  open,
  onClose,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  // ========================================
  // ACCOUNT-SCOPED UNREAD COUNTS
  // ========================================
  const unreadNotificationCount = useNotificationStore((state) =>
    state.ownerUserId === user.id ? normalizeUnreadCount(state.unreadCount) : 0,
  );

  const unreadMessageCount = useUnreadMessageCount(user.id);

  // ========================================
  // LOCAL STATE
  // ========================================
  const [search, setSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);

  // ========================================
  // ROLE MENU
  // ========================================
  const menuGroups = MENUS[user.role];
  const roleConfig = ROLE_CONFIG[user.role];

  // ========================================
  // ACTIVE ROUTE
  // ========================================
  const activeHref = useMemo(
    () => getActiveHref(pathname, menuGroups),
    [pathname, menuGroups],
  );

  // ========================================
  // SEARCH FILTER
  // ========================================
  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return menuGroups;
    }
    return menuGroups
      .map((group) => ({
        ...group,
        items: group.title.toLowerCase().includes(query)
          ? group.items
          : group.items.filter((item) =>
              item.label.toLowerCase().includes(query),
            ),
      }))
      .filter((group) => group.items.length > 0);
  }, [menuGroups, search]);

  // ========================================
  // TOGGLE MENU GROUP
  // ========================================
  function toggleGroup(title: string) {
    setCollapsedGroups((previous) =>
      previous.includes(title)
        ? previous.filter((item) => item !== title)
        : [...previous, title],
    );
  }

  // ========================================
  // ESCAPE KEY
  // ========================================
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  // ========================================
  // HANDLE NAVIGATION
  // ========================================

  function handleNavigation() {
    setSearch("");
    onClose();
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <>
      {/* ====================================
          MOBILE OVERLAY
      ==================================== */}

      {open && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* ====================================
          SIDEBAR
      ==================================== */}

      <aside
        id="dashboard-sidebar"
        aria-label="Dashboard sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[280px] max-w-[85vw] shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:visible lg:sticky lg:top-0 lg:z-30 lg:max-w-none lg:translate-x-0 ${
          open
            ? "visible translate-x-0 shadow-2xl"
            : "invisible -translate-x-full"
        }`}
      >
        {/* ==================================
            BRAND
        ================================== */}

        <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <Link
            href="/dashboard"
            onClick={handleNavigation}
            className="flex items-center gap-3"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xl font-extrabold text-white shadow-md shadow-indigo-200">
              K
            </div>

            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                KajPabo <span className="text-indigo-600">AI</span>
              </h2>

              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                Career & Hiring Platform
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* ==================================
            MENU SEARCH
        ================================== */}

        <div className="shrink-0 px-4 py-5">
          <div className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
            <Search size={16} className="shrink-0 text-slate-400" />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search menu..."
              aria-label="Search navigation menu"
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* ==================================
            NAVIGATION MENU
        ================================== */}

        <nav
          aria-label={`${roleConfig.label} navigation`}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4"
        >
          {filteredGroups.length > 0 ? (
            filteredGroups.map((group) => {
              const containsActiveItem = group.items.some(
                (item) => item.href === activeHref,
              );

              const isCollapsed =
                !search.trim() &&
                !containsActiveItem &&
                collapsedGroups.includes(group.title);

              return (
                <section key={group.title} className="mb-5">
                  {/* GROUP HEADING */}

                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    disabled={Boolean(search.trim()) || containsActiveItem}
                    aria-expanded={!isCollapsed}
                    className="mb-2 flex w-full items-center justify-between gap-2 rounded-md px-3 py-1.5 text-left"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {group.title}
                    </span>

                    <ChevronDown
                      size={13}
                      className={`shrink-0 text-slate-400 transition-transform ${
                        isCollapsed ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                  </button>

                  {/* GROUP ITEMS */}

                  {!isCollapsed && (
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;

                        const active = activeHref === item.href;

                        const isMessages = item.href === MESSAGES_ROUTE;
                        const isNotifications =
                          item.href === NOTIFICATIONS_ROUTE;
                        const unreadCount = isMessages
                          ? unreadMessageCount
                          : isNotifications
                            ? unreadNotificationCount
                            : 0;

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={handleNavigation}
                            aria-label={
                              unreadCount > 0
                                ? `${item.label}, ${unreadCount} unread`
                                : undefined
                            }
                            aria-current={
                              active
                                ? pathname === item.href
                                  ? "page"
                                  : "location"
                                : undefined
                            }
                            className={`group relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition-all duration-150 ${
                              active
                                ? "bg-indigo-50 font-semibold text-indigo-700"
                                : "font-medium text-slate-600 hover:bg-slate-50 hover:text-indigo-700"
                            }`}
                          >
                            {/* ACTIVE INDICATOR */}

                            {active && (
                              <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-indigo-600" />
                            )}

                            {/* ITEM ICON */}

                            <Icon
                              size={18}
                              strokeWidth={active ? 2.2 : 1.8}
                              className={`shrink-0 ${
                                active
                                  ? "text-indigo-600"
                                  : "text-slate-400 transition-colors group-hover:text-indigo-600"
                              }`}
                            />

                            {/* ITEM LABEL */}

                            <span className="min-w-0 flex-1">{item.label}</span>

                            {/* COMMUNICATION UNREAD BADGE */}

                            {unreadCount > 0 && (
                              <UnreadBadge
                                count={unreadCount}
                                kind={
                                  isNotifications ? "notification" : "message"
                                }
                              />
                            )}

                            {/* EXTERNAL WORKSPACE */}

                            {item.externalWorkspace ? (
                              <ArrowUpRight
                                size={14}
                                className="shrink-0 text-slate-400"
                              />
                            ) : active && unreadCount === 0 ? (
                              <ChevronRight
                                size={15}
                                className="shrink-0 text-indigo-600"
                              />
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })
          ) : (
            /* EMPTY SEARCH STATE */

            <div className="px-3 py-10 text-center">
              <Search size={28} className="mx-auto text-slate-300" />

              <p className="mt-3 text-sm font-medium text-slate-600">
                No menu found
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Try another search keyword.
              </p>

              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-4 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Clear search
              </button>
            </div>
          )}
        </nav>

        {/* ==================================
            SIDEBAR FOOTER
        ================================== */}

        <div className="shrink-0 border-t border-slate-100 bg-white p-4">
          <Link
            href="/"
            onClick={handleNavigation}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Globe size={18} className="shrink-0 text-indigo-600" />

            <span className="flex-1">View Website</span>

            <ArrowUpRight size={15} className="text-slate-400" />
          </Link>

          <p className="mt-4 text-center text-[11px] text-slate-400">
            © {new Date().getFullYear()} KajPabo AI
          </p>
        </div>
      </aside>
    </>
  );
}
