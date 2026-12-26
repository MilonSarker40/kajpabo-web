"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardStats = getDashboardStats;
exports.listPendingJobs = listPendingJobs;
exports.reviewJob = reviewJob;
exports.listPendingProjects = listPendingProjects;
exports.reviewProject = reviewProject;
exports.listUsers = listUsers;
exports.updateUserStatus = updateUserStatus;
exports.listReports = listReports;
exports.reviewReport = reviewReport;
exports.listAuditLogs = listAuditLogs;
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// ADMIN AUDIT LOG HELPER
// ==========================================
async function writeAudit(tx, adminId, action, entityType, entityId, metadata, ipAddress) {
    await tx.adminAuditLog.create({
        data: {
            adminId,
            action,
            entityType,
            entityId,
            ...(metadata !== undefined && {
                newData: metadata,
            }),
            ...(ipAddress && {
                ipAddress,
            }),
        },
    });
}
// ==========================================
// DASHBOARD STATISTICS
// ==========================================
async function getDashboardStats() {
    const [totalUsers, activeUsers, totalClients, totalEmployees, totalJobs, pendingJobs, publishedJobs, totalProjects, pendingProjects, openProjects, pendingReports, totalApplications, totalProposals,] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.user.count(),
        prisma_1.prisma.user.count({
            where: {
                status: "ACTIVE",
            },
        }),
        prisma_1.prisma.user.count({
            where: {
                role: "CLIENT",
            },
        }),
        prisma_1.prisma.user.count({
            where: {
                role: "EMPLOYEE",
            },
        }),
        prisma_1.prisma.job.count(),
        prisma_1.prisma.job.count({
            where: {
                status: "PENDING",
            },
        }),
        prisma_1.prisma.job.count({
            where: {
                status: "PUBLISHED",
            },
        }),
        prisma_1.prisma.project.count(),
        prisma_1.prisma.project.count({
            where: {
                status: "PENDING",
            },
        }),
        prisma_1.prisma.project.count({
            where: {
                status: "OPEN",
            },
        }),
        prisma_1.prisma.contentReport.count({
            where: {
                status: {
                    in: ["PENDING", "REVIEWING"],
                },
            },
        }),
        prisma_1.prisma.application.count(),
        prisma_1.prisma.proposal.count(),
    ]);
    return {
        users: {
            total: totalUsers,
            active: activeUsers,
            clients: totalClients,
            employees: totalEmployees,
        },
        jobs: {
            total: totalJobs,
            pending: pendingJobs,
            published: publishedJobs,
        },
        projects: {
            total: totalProjects,
            pending: pendingProjects,
            open: openProjects,
        },
        pendingReports,
        totalApplications,
        totalProposals,
    };
}
// ==========================================
// LIST PENDING JOBS
// ==========================================
async function listPendingJobs() {
    return prisma_1.prisma.job.findMany({
        where: {
            status: "PENDING",
        },
        orderBy: {
            createdAt: "asc",
        },
        include: {
            client: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
                    email: true,
                    company: {
                        select: {
                            name: true,
                            logoUrl: true,
                            verified: true,
                        },
                    },
                },
            },
            category: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });
}
// ==========================================
// APPROVE / REJECT JOB
// ==========================================
async function reviewJob(adminId, jobId, input, ipAddress) {
    return prisma_1.prisma.$transaction(async (tx) => {
        const job = await tx.job.findUnique({
            where: {
                id: jobId,
            },
        });
        if (!job || job.status !== "PENDING") {
            throw new api_error_1.ApiError(404, "Pending job not found");
        }
        const newStatus = input.decision === "APPROVE" ? "PUBLISHED" : "REJECTED";
        // Prevent concurrent review of the same job.
        const result = await tx.job.updateMany({
            where: {
                id: jobId,
                status: "PENDING",
            },
            data: {
                status: newStatus,
                publishedAt: input.decision === "APPROVE" ? new Date() : null,
                rejectionReason: input.decision === "REJECT" ? (input.reason ?? null) : null,
            },
        });
        if (result.count !== 1) {
            throw new api_error_1.ApiError(409, "Job has already been reviewed");
        }
        const updated = await tx.job.findUniqueOrThrow({
            where: {
                id: jobId,
            },
        });
        await writeAudit(tx, adminId, `JOB_${input.decision}`, "JOB", jobId, {
            reason: input.reason ?? "",
            previousStatus: job.status,
            newStatus: updated.status,
        }, ipAddress);
        return updated;
    });
}
// ==========================================
// LIST PENDING PROJECTS
// ==========================================
async function listPendingProjects() {
    return prisma_1.prisma.project.findMany({
        where: {
            status: "PENDING",
        },
        orderBy: {
            createdAt: "asc",
        },
        include: {
            client: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
                    email: true,
                    company: {
                        select: {
                            name: true,
                            logoUrl: true,
                            verified: true,
                        },
                    },
                },
            },
            _count: {
                select: {
                    proposals: true,
                },
            },
        },
    });
}
// ==========================================
// APPROVE / REJECT PROJECT
// ==========================================
async function reviewProject(adminId, projectId, input, ipAddress) {
    return prisma_1.prisma.$transaction(async (tx) => {
        const project = await tx.project.findUnique({
            where: {
                id: projectId,
            },
        });
        if (!project || project.status !== "PENDING") {
            throw new api_error_1.ApiError(404, "Pending project not found");
        }
        const newStatus = input.decision === "APPROVE" ? "OPEN" : "REJECTED";
        // Prevent concurrent review of the same project.
        const result = await tx.project.updateMany({
            where: {
                id: projectId,
                status: "PENDING",
            },
            data: {
                status: newStatus,
                rejectionReason: input.decision === "REJECT" ? (input.reason ?? null) : null,
            },
        });
        if (result.count !== 1) {
            throw new api_error_1.ApiError(409, "Project has already been reviewed");
        }
        const updated = await tx.project.findUniqueOrThrow({
            where: {
                id: projectId,
            },
        });
        await writeAudit(tx, adminId, `PROJECT_${input.decision}`, "PROJECT", projectId, {
            reason: input.reason ?? "",
            previousStatus: project.status,
            newStatus: updated.status,
        }, ipAddress);
        return updated;
    });
}
// ==========================================
// LIST USERS
// ==========================================
async function listUsers(query) {
    const { q, role, status, page, limit } = query;
    const where = {
        ...(role && {
            role,
        }),
        ...(status && {
            status,
        }),
        ...(q && {
            OR: [
                {
                    name: {
                        contains: q,
                        mode: "insensitive",
                    },
                },
                {
                    phone: {
                        contains: q,
                    },
                },
                {
                    email: {
                        contains: q,
                        mode: "insensitive",
                    },
                },
            ],
        }),
    };
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.user.findMany({
            where,
            select: {
                id: true,
                name: true,
                phone: true,
                email: true,
                role: true,
                status: true,
                phoneVerified: true,
                emailVerified: true,
                createdAt: true,
            },
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma_1.prisma.user.count({
            where,
        }),
    ]);
    return {
        items,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}
// ==========================================
// UPDATE USER STATUS
// ==========================================
async function updateUserStatus(adminId, userId, input, ipAddress) {
    if (adminId === userId) {
        throw new api_error_1.ApiError(400, "You cannot change your own account status");
    }
    return prisma_1.prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: {
                id: userId,
            },
        });
        if (!user) {
            throw new api_error_1.ApiError(404, "User not found");
        }
        if (user.role === "ADMIN") {
            throw new api_error_1.ApiError(403, "Admin accounts cannot be moderated here");
        }
        const updated = await tx.user.update({
            where: {
                id: userId,
            },
            data: {
                status: input.status,
            },
            select: {
                id: true,
                name: true,
                role: true,
                status: true,
            },
        });
        // Revoke active refresh tokens when account is suspended.
        if (input.status === "SUSPENDED") {
            await tx.refreshToken.updateMany({
                where: {
                    userId,
                    revokedAt: null,
                },
                data: {
                    revokedAt: new Date(),
                },
            });
        }
        await writeAudit(tx, adminId, `USER_${input.status}`, "USER", userId, {
            reason: input.reason ?? "",
            previousStatus: user.status,
            newStatus: updated.status,
        }, ipAddress);
        return updated;
    });
}
// ==========================================
// LIST CONTENT REPORTS
// ==========================================
async function listReports(query) {
    const { status, page, limit } = query;
    const where = {
        ...(status && {
            status,
        }),
    };
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.contentReport.findMany({
            where,
            orderBy: {
                createdAt: "asc",
            },
            skip: (page - 1) * limit,
            take: limit,
            include: {
                reporter: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                reviewer: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        }),
        prisma_1.prisma.contentReport.count({
            where,
        }),
    ]);
    return {
        items,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}
// ==========================================
// REVIEW CONTENT REPORT
// ==========================================
async function reviewReport(adminId, reportId, input, ipAddress) {
    return prisma_1.prisma.$transaction(async (tx) => {
        const report = await tx.contentReport.findUnique({
            where: {
                id: reportId,
            },
        });
        if (!report) {
            throw new api_error_1.ApiError(404, "Report not found");
        }
        if (report.status === "RESOLVED" || report.status === "DISMISSED") {
            throw new api_error_1.ApiError(400, "Report has already been closed");
        }
        const result = await tx.contentReport.updateMany({
            where: {
                id: reportId,
                status: {
                    in: ["PENDING", "REVIEWING"],
                },
            },
            data: {
                status: input.status,
                reviewerId: adminId,
                ...(input.reason !== undefined && {
                    adminNote: input.reason,
                }),
            },
        });
        if (result.count !== 1) {
            throw new api_error_1.ApiError(409, "Report has already been reviewed");
        }
        const updated = await tx.contentReport.findUniqueOrThrow({
            where: {
                id: reportId,
            },
        });
        await writeAudit(tx, adminId, `REPORT_${input.status}`, "REPORT", reportId, {
            reason: input.reason ?? "",
            previousStatus: report.status,
            newStatus: updated.status,
            targetType: report.targetType,
            targetId: report.targetId,
        }, ipAddress);
        return updated;
    });
}
// ==========================================
// LIST ADMIN AUDIT LOGS
// ==========================================
async function listAuditLogs(query) {
    const { page, limit } = query;
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.adminAuditLog.findMany({
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
            include: {
                admin: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        }),
        prisma_1.prisma.adminAuditLog.count(),
    ]);
    return {
        items,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}
//# sourceMappingURL=admin.service.js.map