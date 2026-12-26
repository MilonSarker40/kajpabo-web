import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import {
  createNotification,
  emitNotification,
} from "../notifications/notification.events";
import type {
  ReviewInput,
  UserListInput,
  UpdateUserStatusInput,
  ReportListInput,
  ReviewReportInput,
  SkillListInput,
  AuditLogInput,
} from "./admin.validation";

// ==========================================
// ADMIN AUDIT LOG HELPER
// ==========================================

async function writeAudit(
  tx: Prisma.TransactionClient,
  adminId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Prisma.InputJsonValue,
  ipAddress?: string,
  oldData?: Prisma.InputJsonValue,
) {
  await tx.adminAuditLog.create({
    data: {
      adminId,
      action,
      entityType,
      entityId,
      ...(metadata !== undefined && { newData: metadata }),
      ...(oldData !== undefined && { oldData }),
      ...(ipAddress && { ipAddress }),
    },
  });
}

// ==========================================
// DASHBOARD STATISTICS
// ==========================================

export async function getDashboardStats() {
  const [
    totalUsers,
    activeUsers,
    totalClients,
    totalEmployees,
    totalJobs,
    pendingJobs,
    publishedJobs,
    totalProjects,
    pendingProjects,
    openProjects,
    totalSkillServices,
    pendingSkillServices,
    approvedSkillServices,
    pendingReports,
    totalApplications,
    totalProposals,
  ] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "CLIENT" } }),
    prisma.user.count({ where: { role: "EMPLOYEE" } }),
    prisma.job.count(),
    prisma.job.count({ where: { status: "PENDING" } }),
    prisma.job.count({ where: { status: "PUBLISHED" } }),
    prisma.project.count(),
    prisma.project.count({ where: { status: "PENDING" } }),
    prisma.project.count({ where: { status: "OPEN" } }),
    prisma.skillService.count(),
    prisma.skillService.count({ where: { status: "PENDING" } }),
    prisma.skillService.count({ where: { status: "APPROVED" } }),
    prisma.contentReport.count({
      where: {
        status: {
          in: ["PENDING", "REVIEWING"],
        },
      },
    }),
    prisma.application.count(),
    prisma.proposal.count(),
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
    skillServices: {
      total: totalSkillServices,
      pending: pendingSkillServices,
      approved: approvedSkillServices,
    },
    pendingReports,
    totalApplications,
    totalProposals,
  };
}

// ==========================================
// LIST PENDING JOBS
// ==========================================

export async function listPendingJobs() {
  return prisma.job.findMany({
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

export async function reviewJob(
  adminId: string,
  jobId: string,
  input: ReviewInput,
  ipAddress?: string,
) {
  const reviewResult = await prisma.$transaction(async (tx) => {
    const job = await tx.job.findUnique({
      where: { id: jobId },
    });

    if (!job || job.status !== "PENDING") {
      throw new ApiError(404, "Pending job not found");
    }

    const newStatus = input.decision === "APPROVE" ? "PUBLISHED" : "REJECTED";

    const result = await tx.job.updateMany({
      where: {
        id: jobId,
        status: "PENDING",
      },
      data: {
        status: newStatus,
        publishedAt: input.decision === "APPROVE" ? new Date() : null,
        rejectionReason:
          input.decision === "REJECT" ? (input.reason ?? null) : null,
      },
    });

    if (result.count !== 1) {
      throw new ApiError(409, "Job has already been reviewed");
    }

    const updated = await tx.job.findUniqueOrThrow({
      where: { id: jobId },
    });

    await writeAudit(
      tx,
      adminId,
      `JOB_${input.decision}`,
      "JOB",
      jobId,
      {
        reason: input.reason ?? "",
        previousStatus: job.status,
        newStatus: updated.status,
      },
      ipAddress,
    );

    // Store the owner's notification together with moderation and audit.
    const approved = input.decision === "APPROVE";
    const title = updated.title;
    const reason = approved ? "" : (updated.rejectionReason?.trim() ?? "");

    const notification = await createNotification(tx, updated.clientId, {
      type: "JOB_UPDATE",
      title: approved ? "Job Approved" : "Job Rejected",
      body: approved
        ? `Your job "${title}" has been approved.`
        : `Your job "${title}" was rejected.${reason ? ` Reason: ${reason}` : ""}`,
      data: {
        event: "JOB_REVIEWED",
        jobId: updated.id,
        status: updated.status,
        ...(reason ? { rejectionReason: reason } : {}),
      },
    });

    return { updated, notification };
  });

  // The moderation and audit transaction has committed.
  emitNotification(reviewResult.notification);

  return reviewResult.updated;
}

// ==========================================
// LIST PENDING PROJECTS
// ==========================================

export async function listPendingProjects() {
  return prisma.project.findMany({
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
export async function reviewProject(
  adminId: string,
  projectId: string,
  input: ReviewInput,
  ipAddress?: string,
) {
  const reviewResult = await prisma.$transaction(async (tx) => {
    const project = await tx.project.findUnique({
      where: { id: projectId },
    });

    if (!project || project.status !== "PENDING") {
      throw new ApiError(404, "Pending project not found");
    }

    const newStatus = input.decision === "APPROVE" ? "OPEN" : "REJECTED";

    const result = await tx.project.updateMany({
      where: {
        id: projectId,
        status: "PENDING",
      },
      data: {
        status: newStatus,
        rejectionReason:
          input.decision === "REJECT" ? (input.reason ?? null) : null,
      },
    });

    if (result.count !== 1) {
      throw new ApiError(409, "Project has already been reviewed");
    }

    const updated = await tx.project.findUniqueOrThrow({
      where: { id: projectId },
    });

    await writeAudit(
      tx,
      adminId,
      `PROJECT_${input.decision}`,
      "PROJECT",
      projectId,
      {
        reason: input.reason ?? "",
        previousStatus: project.status,
        newStatus: updated.status,
      },
      ipAddress,
    );

    // Store the owner's notification together with moderation and audit.
    const approved = input.decision === "APPROVE";
    const title = updated.title;
    const reason = approved ? "" : (updated.rejectionReason?.trim() ?? "");

    const notification = await createNotification(tx, updated.clientId, {
      type: "PROJECT_UPDATE",
      title: approved ? "Project Approved" : "Project Rejected",
      body: approved
        ? `Your project "${title}" has been approved.`
        : `Your project "${title}" was rejected.${reason ? ` Reason: ${reason}` : ""}`,
      data: {
        event: "PROJECT_REVIEWED",
        projectId: updated.id,
        status: updated.status,
        ...(reason ? { rejectionReason: reason } : {}),
      },
    });

    return { updated, notification };
  });
  // The moderation and audit transaction has committed.
  emitNotification(reviewResult.notification);
  return reviewResult.updated;
}

// ==========================================
// SKILL SERVICE INCLUDE
// ==========================================

const skillServiceInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
    },
  },
  portfolioItems: {
    orderBy: {
      createdAt: "desc" as const,
    },
  },
  _count: {
    select: {
      hireRequests: true,
    },
  },
};

// ==========================================
// LIST SKILL SERVICES FOR ADMIN
// WITH FILTERS AND PAGINATION
// ==========================================

export async function listSkillServices(query: SkillListInput) {
  const { q, status, category, district, workMode, pricingType, page, limit } =
    query;

  const where: Prisma.SkillServiceWhereInput = {
    ...(status && { status }),

    ...(category && {
      category: {
        equals: category,
        mode: "insensitive",
      },
    }),

    ...(district && {
      district: {
        contains: district,
        mode: "insensitive",
      },
    }),

    ...(workMode && { workMode }),

    ...(pricingType && { pricingType }),

    ...(q && {
      OR: [
        {
          title: {
            contains: q,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: q,
            mode: "insensitive",
          },
        },
        {
          category: {
            contains: q,
            mode: "insensitive",
          },
        },
        {
          skills: {
            has: q,
          },
        },
        {
          user: {
            name: {
              contains: q,
              mode: "insensitive",
            },
          },
        },
      ],
    }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.skillService.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
      include: skillServiceInclude,
    }),

    prisma.skillService.count({ where }),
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
// LIST PENDING SKILL SERVICES
// WITH PAGINATION
// ==========================================

export async function listPendingSkillServices(
  query?: Pick<SkillListInput, "page" | "limit">,
) {
  const page = query?.page ?? 1;
  const limit = query?.limit ?? 20;

  const where: Prisma.SkillServiceWhereInput = {
    status: "PENDING",
  };

  const [items, total] = await prisma.$transaction([
    prisma.skillService.findMany({
      where,
      orderBy: {
        createdAt: "asc",
      },
      skip: (page - 1) * limit,
      take: limit,
      include: skillServiceInclude,
    }),

    prisma.skillService.count({ where }),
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
// APPROVE / REJECT SKILL SERVICE
// ==========================================

export async function reviewSkillService(
  adminId: string,
  serviceId: string,
  input: ReviewInput,
  ipAddress?: string,
) {
  const reviewResult = await prisma.$transaction(async (tx) => {
    const service = await tx.skillService.findUnique({
      where: { id: serviceId },
    });

    if (!service || service.status !== "PENDING") {
      throw new ApiError(404, "Pending skill service not found");
    }

    const newStatus = input.decision === "APPROVE" ? "APPROVED" : "REJECTED";

    const result = await tx.skillService.updateMany({
      where: {
        id: serviceId,
        status: "PENDING",
      },
      data: {
        status: newStatus,
        publishedAt: input.decision === "APPROVE" ? new Date() : null,
        rejectionReason:
          input.decision === "REJECT" ? (input.reason ?? null) : null,
      },
    });

    if (result.count !== 1) {
      throw new ApiError(409, "Skill service has already been reviewed");
    }

    const updated = await tx.skillService.findUniqueOrThrow({
      where: { id: serviceId },
      include: skillServiceInclude,
    });

    await writeAudit(
      tx,
      adminId,
      `SKILL_SERVICE_${input.decision}`,
      "SKILL_SERVICE",
      serviceId,
      {
        reason: input.reason ?? "",
        previousStatus: service.status,
        newStatus: updated.status,
        title: updated.title,
      },
      ipAddress,
      {
        status: service.status,
        rejectionReason: service.rejectionReason,
        publishedAt: service.publishedAt
          ? service.publishedAt.toISOString()
          : null,
      },
    );

    // Store the owner's notification together with moderation and audit.
    const approved = input.decision === "APPROVE";
    const title = updated.title?.trim() || "Untitled skill service";
    const reason = approved ? "" : (updated.rejectionReason?.trim() ?? "");

    const notification = await createNotification(tx, updated.userId, {
      type: "SERVICE_UPDATE",
      title: approved ? "Skill Service Approved" : "Skill Service Rejected",
      body: approved
        ? `Your skill service "${title}" has been approved.`
        : `Your skill service "${title}" was rejected.${reason ? ` Reason: ${reason}` : ""}`,
      data: {
        event: "SERVICE_REVIEWED",
        skillServiceId: updated.id,
        status: updated.status,
        ...(reason ? { rejectionReason: reason } : {}),
      },
    });

    return { updated, notification };
  });

  // The moderation and audit transaction has committed.
  emitNotification(reviewResult.notification);
  return reviewResult.updated;
}

// ==========================================
// LIST USERS
// ==========================================

export async function listUsers(query: UserListInput) {
  const { q, role, status, page, limit } = query;

  const where: Prisma.UserWhereInput = {
    ...(role && { role }),
    ...(status && { status }),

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

  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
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

    prisma.user.count({ where }),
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

export async function updateUserStatus(
  adminId: string,
  userId: string,
  input: UpdateUserStatusInput,
  ipAddress?: string,
) {
  if (adminId === userId) {
    throw new ApiError(400, "You cannot change your own account status");
  }

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (user.role === "ADMIN") {
      throw new ApiError(403, "Admin accounts cannot be moderated here");
    }

    const updated = await tx.user.update({
      where: { id: userId },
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

    await writeAudit(
      tx,
      adminId,
      `USER_${input.status}`,
      "USER",
      userId,
      {
        reason: input.reason,
        previousStatus: user.status,
        newStatus: updated.status,
      },
      ipAddress,
    );

    return updated;
  });
}

// ==========================================
// LIST CONTENT REPORTS
// ==========================================

export async function listReports(query: ReportListInput) {
  const { status, page, limit } = query;

  const where: Prisma.ContentReportWhereInput = {
    ...(status && { status }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.contentReport.findMany({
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

    prisma.contentReport.count({ where }),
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

export async function reviewReport(
  adminId: string,
  reportId: string,
  input: ReviewReportInput,
  ipAddress?: string,
) {
  return prisma.$transaction(async (tx) => {
    const report = await tx.contentReport.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      throw new ApiError(404, "Report not found");
    }

    if (report.status === "RESOLVED" || report.status === "DISMISSED") {
      throw new ApiError(400, "Report has already been closed");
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
        adminNote: input.reason,
      },
    });

    if (result.count !== 1) {
      throw new ApiError(409, "Report has already been reviewed");
    }

    const updated = await tx.contentReport.findUniqueOrThrow({
      where: { id: reportId },
    });

    await writeAudit(
      tx,
      adminId,
      `REPORT_${input.status}`,
      "REPORT",
      reportId,
      {
        reason: input.reason,
        previousStatus: report.status,
        newStatus: updated.status,
        targetType: report.targetType,
        targetId: report.targetId,
      },
      ipAddress,
    );
    return updated;
  });
}

// ==========================================
// LIST ADMIN AUDIT LOGS
// ==========================================

export async function listAuditLogs(query: AuditLogInput) {
  const { page, limit } = query;

  const [items, total] = await prisma.$transaction([
    prisma.adminAuditLog.findMany({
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
    prisma.adminAuditLog.count(),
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
