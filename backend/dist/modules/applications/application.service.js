"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApplication = createApplication;
exports.listMyApplications = listMyApplications;
exports.listApplicationsForEmployer = listApplicationsForEmployer;
exports.updateApplicationStatus = updateApplicationStatus;
exports.withdrawApplication = withdrawApplication;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// CREATE JOB APPLICATION
// EMPLOYEE ONLY
// ==========================================
async function createApplication(employeeId, input) {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            id: employeeId,
        },
        select: {
            id: true,
            role: true,
            status: true,
            phoneVerified: true,
            profile: {
                select: {
                    profileCompleted: true,
                },
            },
        },
    });
    if (!user || user.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Only employees can apply for jobs");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    if (!user.phoneVerified) {
        throw new api_error_1.ApiError(403, "Please verify your phone number before applying");
    }
    // Require completed employee profile.
    if (!user.profile?.profileCompleted) {
        throw new api_error_1.ApiError(400, "Complete your profile before applying for jobs");
    }
    // Check job availability and application deadline.
    const job = await prisma_1.prisma.job.findFirst({
        where: {
            id: input.jobId,
            status: "PUBLISHED",
            OR: [
                {
                    applicationDeadline: null,
                },
                {
                    applicationDeadline: {
                        gte: new Date(),
                    },
                },
            ],
        },
        select: {
            id: true,
        },
    });
    if (!job) {
        throw new api_error_1.ApiError(404, "Published job not found or application deadline has passed");
    }
    // Prevent duplicate applications.
    const existing = await prisma_1.prisma.application.findUnique({
        where: {
            jobId_employeeId: {
                jobId: input.jobId,
                employeeId,
            },
        },
        select: {
            id: true,
        },
    });
    if (existing) {
        throw new api_error_1.ApiError(409, "You have already applied for this job");
    }
    // Resolve resume belonging to this employee.
    let resumeUrl = null;
    if (input.resumeUrl) {
        const resume = await prisma_1.prisma.resume.findFirst({
            where: {
                userId: employeeId,
                fileUrl: input.resumeUrl,
            },
            select: {
                fileUrl: true,
            },
        });
        if (!resume) {
            throw new api_error_1.ApiError(400, "The selected resume does not belong to your account");
        }
        resumeUrl = resume.fileUrl;
    }
    else {
        const defaultResume = await prisma_1.prisma.resume.findFirst({
            where: {
                userId: employeeId,
                isDefault: true,
            },
            orderBy: {
                createdAt: "desc",
            },
            select: {
                fileUrl: true,
            },
        });
        resumeUrl = defaultResume?.fileUrl ?? null;
    }
    try {
        return await prisma_1.prisma.application.create({
            data: {
                jobId: input.jobId,
                employeeId,
                coverLetter: input.coverLetter,
                resumeUrl,
                status: "PENDING",
            },
            include: {
                job: {
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        client: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });
    }
    catch (error) {
        // Handle duplicate applications caused by concurrent requests.
        if (error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002") {
            throw new api_error_1.ApiError(409, "You have already applied for this job");
        }
        throw error;
    }
}
// ==========================================
// LIST EMPLOYEE APPLICATIONS
// ==========================================
async function listMyApplications(employeeId) {
    return prisma_1.prisma.application.findMany({
        where: {
            employeeId,
        },
        orderBy: {
            appliedAt: "desc",
        },
        include: {
            job: {
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    district: true,
                    employmentType: true,
                    status: true,
                    client: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            },
        },
    });
}
// ==========================================
// LIST APPLICATIONS FOR CLIENT'S JOB
// ==========================================
async function listApplicationsForEmployer(clientId, jobId) {
    const job = await prisma_1.prisma.job.findFirst({
        where: {
            id: jobId,
            clientId,
        },
        select: {
            id: true,
        },
    });
    if (!job) {
        throw new api_error_1.ApiError(404, "Job not found");
    }
    return prisma_1.prisma.application.findMany({
        where: {
            jobId,
        },
        orderBy: {
            appliedAt: "desc",
        },
        include: {
            employee: {
                select: {
                    id: true,
                    name: true,
                    phone: true,
                    email: true,
                    profile: {
                        select: {
                            headline: true,
                            district: true,
                            skills: true,
                            education: true,
                            experience: true,
                            profileCompleted: true,
                        },
                    },
                    resumes: {
                        orderBy: {
                            createdAt: "desc",
                        },
                        select: {
                            id: true,
                            title: true,
                            fileUrl: true,
                            isDefault: true,
                        },
                    },
                },
            },
        },
    });
}
// ==========================================
// UPDATE APPLICATION STATUS
// CLIENT ONLY
// ==========================================
async function updateApplicationStatus(clientId, applicationId, input) {
    const application = await prisma_1.prisma.application.findFirst({
        where: {
            id: applicationId,
            job: {
                clientId,
            },
        },
        select: {
            id: true,
            status: true,
        },
    });
    if (!application) {
        throw new api_error_1.ApiError(404, "Application not found");
    }
    const terminalStatuses = ["ACCEPTED", "REJECTED", "WITHDRAWN"];
    if (terminalStatuses.includes(application.status)) {
        throw new api_error_1.ApiError(400, "This application is already closed and cannot be updated");
    }
    // Prevent updating an application that another request has closed.
    const updated = await prisma_1.prisma.application.updateMany({
        where: {
            id: applicationId,
            job: {
                clientId,
            },
            status: {
                notIn: terminalStatuses,
            },
        },
        data: {
            status: input.status,
        },
    });
    if (updated.count !== 1) {
        throw new api_error_1.ApiError(409, "Application status has changed. Please refresh and try again");
    }
    return prisma_1.prisma.application.findUniqueOrThrow({
        where: {
            id: applicationId,
        },
        include: {
            job: {
                select: {
                    id: true,
                    title: true,
                },
            },
            employee: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });
}
// ==========================================
// WITHDRAW APPLICATION
// EMPLOYEE ONLY
// ==========================================
async function withdrawApplication(employeeId, applicationId) {
    const application = await prisma_1.prisma.application.findFirst({
        where: {
            id: applicationId,
            employeeId,
        },
        select: {
            id: true,
            status: true,
        },
    });
    if (!application) {
        throw new api_error_1.ApiError(404, "Application not found");
    }
    if (["ACCEPTED", "REJECTED", "WITHDRAWN"].includes(application.status)) {
        throw new api_error_1.ApiError(400, "This application cannot be withdrawn");
    }
    const updated = await prisma_1.prisma.application.updateMany({
        where: {
            id: applicationId,
            employeeId,
            status: {
                notIn: ["ACCEPTED", "REJECTED", "WITHDRAWN"],
            },
        },
        data: {
            status: "WITHDRAWN",
        },
    });
    if (updated.count !== 1) {
        throw new api_error_1.ApiError(409, "Application status has changed. Please refresh and try again");
    }
    return prisma_1.prisma.application.findUniqueOrThrow({
        where: {
            id: applicationId,
        },
    });
}
//# sourceMappingURL=application.service.js.map