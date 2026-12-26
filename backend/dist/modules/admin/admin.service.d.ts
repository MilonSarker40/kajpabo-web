import { Prisma } from "@prisma/client";
import type { ReviewInput, UserListInput, UpdateUserStatusInput, ReportListInput, ReviewReportInput, AuditLogInput } from "./admin.validation";
export declare function getDashboardStats(): Promise<{
    users: {
        total: number;
        active: number;
        clients: number;
        employees: number;
    };
    jobs: {
        total: number;
        pending: number;
        published: number;
    };
    projects: {
        total: number;
        pending: number;
        open: number;
    };
    pendingReports: number;
    totalApplications: number;
    totalProposals: number;
}>;
export declare function listPendingJobs(): Promise<({
    category: {
        id: string;
        name: string;
    } | null;
    client: {
        company: {
            logoUrl: string | null;
            name: string;
            verified: boolean;
        } | null;
        email: string;
        id: string;
        name: string;
        phone: string;
    };
} & {
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function reviewJob(adminId: string, jobId: string, input: ReviewInput, ipAddress?: string): Promise<{
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function listPendingProjects(): Promise<({
    _count: {
        proposals: number;
    };
    client: {
        company: {
            logoUrl: string | null;
            name: string;
            verified: boolean;
        } | null;
        email: string;
        id: string;
        name: string;
        phone: string;
    };
} & {
    id: string;
    clientId: string;
    title: string;
    description: string;
    category: string | null;
    skills: string[];
    budgetMin: Prisma.Decimal | null;
    budgetMax: Prisma.Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.ProjectStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function reviewProject(adminId: string, projectId: string, input: ReviewInput, ipAddress?: string): Promise<{
    id: string;
    clientId: string;
    title: string;
    description: string;
    category: string | null;
    skills: string[];
    budgetMin: Prisma.Decimal | null;
    budgetMax: Prisma.Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.ProjectStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function listUsers(query: UserListInput): Promise<{
    items: {
        createdAt: Date;
        email: string;
        emailVerified: boolean;
        id: string;
        name: string;
        phone: string;
        phoneVerified: boolean;
        role: import(".prisma/client").$Enums.UserRole;
        status: import(".prisma/client").$Enums.UserStatus;
    }[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}>;
export declare function updateUserStatus(adminId: string, userId: string, input: UpdateUserStatusInput, ipAddress?: string): Promise<{
    id: string;
    name: string;
    role: import(".prisma/client").$Enums.UserRole;
    status: import(".prisma/client").$Enums.UserStatus;
}>;
export declare function listReports(query: ReportListInput): Promise<{
    items: ({
        reporter: {
            id: string;
            name: string;
        };
        reviewer: {
            id: string;
            name: string;
        } | null;
    } & {
        id: string;
        reporterId: string;
        reviewerId: string | null;
        targetType: import(".prisma/client").$Enums.ReportTargetType;
        targetId: string;
        reason: string;
        description: string | null;
        status: import(".prisma/client").$Enums.ReportStatus;
        adminNote: string | null;
        createdAt: Date;
        updatedAt: Date;
    })[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}>;
export declare function reviewReport(adminId: string, reportId: string, input: ReviewReportInput, ipAddress?: string): Promise<{
    id: string;
    reporterId: string;
    reviewerId: string | null;
    targetType: import(".prisma/client").$Enums.ReportTargetType;
    targetId: string;
    reason: string;
    description: string | null;
    status: import(".prisma/client").$Enums.ReportStatus;
    adminNote: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function listAuditLogs(query: AuditLogInput): Promise<{
    items: ({
        admin: {
            id: string;
            name: string;
        };
    } & {
        id: string;
        adminId: string;
        action: string;
        entityType: string;
        entityId: string | null;
        oldData: Prisma.JsonValue | null;
        newData: Prisma.JsonValue | null;
        ipAddress: string | null;
        createdAt: Date;
    })[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}>;
