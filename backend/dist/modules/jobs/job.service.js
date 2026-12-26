"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listPublishedJobs = listPublishedJobs;
exports.getPublishedJob = getPublishedJob;
exports.createJob = createJob;
exports.updateJob = updateJob;
exports.submitJob = submitJob;
exports.closeJob = closeJob;
exports.listMyJobs = listMyJobs;
const node_crypto_1 = require("node:crypto");
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// GENERATE UNIQUE JOB SLUG
// ==========================================
function makeSlug(title) {
    const base = title
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 100);
    return `${base || "job"}-${(0, node_crypto_1.randomUUID)().slice(0, 8)}`;
}
// ==========================================
// CLIENT SELECT
// ==========================================
const clientSelect = {
    id: true,
    name: true,
    email: true,
};
// ==========================================
// JOB INCLUDE
// ==========================================
const jobInclude = {
    client: {
        select: clientSelect,
    },
    category: true,
};
// ==========================================
// FIND ACTIVE JOB CATEGORY
// ==========================================
async function resolveCategoryId(category) {
    if (category === undefined) {
        return undefined;
    }
    if (category === null || !category.trim()) {
        return null;
    }
    const value = category.trim();
    const normalizedSlug = value
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const existingCategory = await prisma_1.prisma.jobCategory.findFirst({
        where: {
            isActive: true,
            OR: [
                {
                    slug: {
                        equals: normalizedSlug,
                        mode: "insensitive",
                    },
                },
                {
                    name: {
                        equals: value,
                        mode: "insensitive",
                    },
                },
            ],
        },
        select: {
            id: true,
        },
    });
    if (!existingCategory) {
        throw new api_error_1.ApiError(400, "Invalid or inactive job category");
    }
    return existingCategory.id;
}
// ==========================================
// CONVERT INPUT TO PRISMA DATA
// ==========================================
function toJobData(data) {
    return {
        ...(data.title !== undefined && {
            title: data.title,
        }),
        ...(data.description !== undefined && {
            description: data.description,
        }),
        ...(data.employmentType !== undefined && {
            employmentType: data.employmentType,
        }),
        ...(data.district !== undefined && {
            district: data.district,
        }),
        ...(data.salaryMin !== undefined && {
            salaryMin: data.salaryMin === null ? null : new client_1.Prisma.Decimal(data.salaryMin),
        }),
        ...(data.salaryMax !== undefined && {
            salaryMax: data.salaryMax === null ? null : new client_1.Prisma.Decimal(data.salaryMax),
        }),
        ...(data.applicationDeadline !== undefined && {
            applicationDeadline: data.applicationDeadline
                ? new Date(data.applicationDeadline)
                : null,
        }),
    };
}
// ==========================================
// LIST PUBLISHED JOBS
// PUBLIC
// ==========================================
async function listPublishedJobs(query) {
    const { q, category, district, employmentType, page, limit } = query;
    const where = {
        status: "PUBLISHED",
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
            ],
        }),
        ...(category && {
            category: {
                is: {
                    isActive: true,
                    OR: [
                        {
                            slug: {
                                equals: category,
                                mode: "insensitive",
                            },
                        },
                        {
                            name: {
                                equals: category,
                                mode: "insensitive",
                            },
                        },
                    ],
                },
            },
        }),
        ...(district && {
            district: {
                equals: district,
                mode: "insensitive",
            },
        }),
        ...(employmentType && {
            employmentType,
        }),
    };
    const [jobs, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.job.findMany({
            where,
            orderBy: {
                publishedAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
            include: jobInclude,
        }),
        prisma_1.prisma.job.count({
            where,
        }),
    ]);
    return {
        items: jobs,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}
// ==========================================
// GET PUBLISHED JOB BY ID OR SLUG
// PUBLIC
// ==========================================
async function getPublishedJob(id) {
    const job = await prisma_1.prisma.job.findFirst({
        where: {
            OR: [
                {
                    id,
                },
                {
                    slug: id,
                },
            ],
            status: "PUBLISHED",
        },
        include: jobInclude,
    });
    if (!job) {
        throw new api_error_1.ApiError(404, "Published job not found");
    }
    return job;
}
// ==========================================
// CREATE JOB
// CLIENT ONLY
// ==========================================
async function createJob(clientId, input) {
    const client = await prisma_1.prisma.user.findUnique({
        where: {
            id: clientId,
        },
        select: {
            id: true,
            role: true,
            status: true,
        },
    });
    if (!client || client.role !== "CLIENT") {
        throw new api_error_1.ApiError(403, "Only clients can create jobs");
    }
    if (client.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    const categoryId = await resolveCategoryId(input.category);
    if (!categoryId) {
        throw new api_error_1.ApiError(400, "A valid job category is required");
    }
    return prisma_1.prisma.job.create({
        data: {
            ...toJobData(input),
            title: input.title,
            description: input.description,
            employmentType: input.employmentType,
            slug: makeSlug(input.title),
            clientId,
            categoryId,
            status: "DRAFT",
            salaryCurrency: "BDT",
        },
        include: jobInclude,
    });
}
// ==========================================
// FIND CLIENT-OWNED JOB
// ==========================================
async function findOwnedJob(jobId, clientId) {
    const job = await prisma_1.prisma.job.findFirst({
        where: {
            id: jobId,
            clientId,
        },
    });
    if (!job) {
        throw new api_error_1.ApiError(404, "Job not found");
    }
    return job;
}
// ==========================================
// UPDATE JOB
// CLIENT ONLY
// ==========================================
async function updateJob(jobId, clientId, input) {
    const job = await findOwnedJob(jobId, clientId);
    if (job.status !== "DRAFT" && job.status !== "REJECTED") {
        throw new api_error_1.ApiError(400, "Only draft or rejected jobs can be edited. Close or contact admin for other statuses.");
    }
    const categoryId = await resolveCategoryId(input.category);
    return prisma_1.prisma.job.update({
        where: {
            id: jobId,
        },
        data: {
            ...toJobData(input),
            ...(categoryId !== undefined && {
                categoryId,
            }),
            ...(input.title !== undefined && {
                slug: makeSlug(input.title),
            }),
            status: job.status === "REJECTED" ? "DRAFT" : job.status,
        },
        include: jobInclude,
    });
}
// ==========================================
// SUBMIT JOB FOR ADMIN REVIEW
// CLIENT ONLY
// ==========================================
async function submitJob(jobId, clientId) {
    const job = await findOwnedJob(jobId, clientId);
    if (job.status !== "DRAFT" && job.status !== "REJECTED") {
        throw new api_error_1.ApiError(400, "Only draft or rejected jobs can be submitted");
    }
    if (!job.title.trim() ||
        job.description.trim().length < 30 ||
        !job.categoryId) {
        throw new api_error_1.ApiError(400, "Complete all required job fields first");
    }
    return prisma_1.prisma.job.update({
        where: {
            id: jobId,
        },
        data: {
            status: "PENDING",
        },
        include: jobInclude,
    });
}
// ==========================================
// CLOSE JOB
// CLIENT ONLY
// ==========================================
async function closeJob(jobId, clientId) {
    const job = await findOwnedJob(jobId, clientId);
    if (job.status !== "PUBLISHED" && job.status !== "PENDING") {
        throw new api_error_1.ApiError(400, "This job cannot be closed in its current status");
    }
    return prisma_1.prisma.job.update({
        where: {
            id: jobId,
        },
        data: {
            status: "CLOSED",
        },
        include: jobInclude,
    });
}
// ==========================================
// GET CLIENT'S JOBS
// CLIENT ONLY
// ==========================================
async function listMyJobs(clientId) {
    return prisma_1.prisma.job.findMany({
        where: {
            clientId,
        },
        orderBy: {
            createdAt: "desc",
        },
        include: jobInclude,
    });
}
//# sourceMappingURL=job.service.js.map