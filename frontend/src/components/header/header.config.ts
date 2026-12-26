import {
  Users,
  ShieldCheck,
  BarChart3,
  Building2,
  BriefcaseBusiness,
  FileText,
  UserRound,
  GraduationCap,
  MessageSquare,
  Bell,
  LayoutDashboard,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import type { UserRole } from "@/modules/auth/auth.types";

// ==========================================
// NAVIGATION TYPES
// ==========================================

export interface NavigationChild {
  label: string;
  href: string;
}

export interface NavigationItem {
  label: string;
  href: string;
  children?: NavigationChild[];
}

// ==========================================
// ACCOUNT MENU TYPES
// ==========================================

export interface AccountMenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

// ==========================================
// PUBLIC HEADER NAVIGATION
// ==========================================

export const HEADER_NAVIGATION: NavigationItem[] = [
  {
    label: "Home",
    href: "/",
  },

  {
    label: "Find Jobs",
    href: "/jobs",

    children: [
      {
        label: "All Jobs",
        href: "/jobs",
      },
      {
        label: "Remote Jobs",
        href: "/jobs?type=REMOTE",
      },
      {
        label: "Full-time Jobs",
        href: "/jobs?type=FULL_TIME",
      },
      {
        label: "Part-time Jobs",
        href: "/jobs?type=PART_TIME",
      },
      {
        label: "Internships",
        href: "/jobs?type=INTERNSHIP",
      },
      {
        label: "Contract Jobs",
        href: "/jobs?type=CONTRACT",
      },
      {
        label: "Freelance Jobs",
        href: "/jobs?type=FREELANCE",
      },
    ],
  },

  {
    label: "Projects",
    href: "/projects",

    children: [
      {
        label: "All Projects",
        href: "/projects",
      },
      {
        label: "Latest Projects",
        href: "/projects?sort=latest",
      },
    ],
  },

  {
    label: "Skills & Services",
    href: "/skills",

    children: [
      {
        label: "All Services",
        href: "/skills",
      },
    ],
  },

  {
    label: "How It Works",
    href: "/#how-it-works",
  },
];

// ==========================================
// COMMON ACCOUNT MENU
// ==========================================

const COMMON_ACCOUNT_MENU: AccountMenuItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
];

// ==========================================
// ROLE-BASED ACCOUNT MENU
// ==========================================

export const ROLE_ACCOUNT_MENU: Record<UserRole, AccountMenuItem[]> = {
  // ========================================
  // ADMIN MENU
  // ========================================

  ADMIN: [
    {
      label: "Manage Users",
      href: "/dashboard/admin/users",
      icon: Users,
    },
    {
      label: "Moderate Jobs",
      href: "/dashboard/admin/jobs",
      icon: ShieldCheck,
    },
    {
      label: "Analytics",
      href: "/dashboard/admin/analytics",
      icon: BarChart3,
    },
  ],

  // ========================================
  // CLIENT MENU
  // ========================================

  CLIENT: [
    {
      label: "Company Profile",
      href: "/dashboard/client/company-profile",
      icon: Building2,
    },
    {
      label: "Manage Jobs",
      href: "/dashboard/client/jobs",
      icon: BriefcaseBusiness,
    },
    {
      label: "Job Applications",
      href: "/dashboard/client/applications",
      icon: FileText,
    },
  ],

  // ========================================
  // EMPLOYEE MENU
  // ========================================

  EMPLOYEE: [
    {
      label: "My Profile",
      href: "/dashboard/employee/profile",
      icon: UserRound,
    },
    {
      label: "My Applications",
      href: "/dashboard/employee/applications",
      icon: FileText,
    },
    {
      label: "My Skills",
      href: "/dashboard/employee/my-skills",
      icon: GraduationCap,
    },
  ],
};

// ==========================================
// COMMUNICATION MENU
// ==========================================

const COMMUNICATION_MENU: AccountMenuItem[] = [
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
];

// ==========================================
// GET ROLE-BASED ACCOUNT MENU
// ==========================================

export function getAccountMenu(role: UserRole): AccountMenuItem[] {
  return [
    ...COMMON_ACCOUNT_MENU,
    ...(ROLE_ACCOUNT_MENU[role] ?? []),
    ...COMMUNICATION_MENU,
  ];
}

// ==========================================
// ROLE LABELS
// ==========================================

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrator",

  CLIENT: "Client",

  EMPLOYEE: "Employee",
};

// ==========================================
// ROLE BADGE STYLES
// ==========================================

export const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: "bg-rose-100 text-rose-700",

  CLIENT: "bg-blue-100 text-blue-700",

  EMPLOYEE: "bg-emerald-100 text-emerald-700",
};

// ==========================================
// GET USER INITIALS
// ==========================================

export function getInitials(name: string): string {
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

// ==========================================
// CHECK ACTIVE NAVIGATION ROUTE
// ==========================================

export function isActiveRoute(pathname: string, href: string): boolean {
  // Hash-based navigation
  if (href.includes("#")) {
    return false;
  }

  // Remove query parameters
  const route = href.split("?")[0];

  // Home page
  if (route === "/") {
    return pathname === "/";
  }

  // Exact route or nested route
  return pathname === route || pathname.startsWith(`${route}/`);
}
