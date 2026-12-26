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
  Bell,
  Award,
  Send,
  Building2,
  ClipboardList,
  PlusCircle,
  Store,
  Handshake,
  ShieldCheck,
  Flag,
  FilePlus2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { UserRole } from "@/modules/auth/auth.types";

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

export const ROLE_CONFIG: Record<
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
    style: "bg-violet-400/10 text-violet-200",
  },

  CLIENT: {
    label: "Client Workspace",
    icon: Building2,
    style: "bg-blue-400/10 text-blue-200",
  },

  EMPLOYEE: {
    label: "Employee Workspace",
    icon: UserRound,
    style: "bg-emerald-400/10 text-emerald-200",
  },
};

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


export const MENUS: Record<UserRole, MenuGroup[]> = {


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

