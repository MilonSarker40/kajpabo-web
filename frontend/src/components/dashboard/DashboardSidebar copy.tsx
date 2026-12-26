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
// USER INITIALS
// ==========================================

function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  return initials || "U";
}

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
// DASHBOARD SIDEBAR
// ==========================================

export default function DashboardSidebar({
  user,
  open,
  onClose,
}: DashboardSidebarProps) {
  const pathname = usePathname();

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
  const RoleIcon = roleConfig.icon;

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
            USER ACCOUNT
        ================================== */}

        {/* <div className="shrink-0 px-4 pt-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                {getInitials(user.name)}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">
                  {user.name || "User"}
                </p>

                <p className="mt-1 truncate text-xs text-slate-500">
                  {user.email}
                </p>
              </div>
            </div>

            <div
              className={`mt-3 flex w-fit items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${roleConfig.style}`}
            >
              <RoleIcon size={13} />

              {roleConfig.label}
            </div>
          </div>
        </div> */}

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

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={handleNavigation}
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

                            {/* EXTERNAL WORKSPACE */}

                            {item.externalWorkspace ? (
                              <ArrowUpRight
                                size={14}
                                className="shrink-0 text-slate-400"
                              />
                            ) : active ? (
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
