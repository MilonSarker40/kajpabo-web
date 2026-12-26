"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listOpenProjects = listOpenProjects;
exports.getOpenProject = getOpenProject;
exports.createProject = createProject;
exports.updateProject = updateProject;
exports.submitProject = submitProject;
exports.listMyProjects = listMyProjects;
exports.createProposal = createProposal;
exports.listMyProposals = listMyProposals;
exports.listProjectProposals = listProjectProposals;
exports.decideProposal = decideProposal;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// PROJECT DATA MAPPERS
// ==========================================
// CREATE PROJECT MAPPER
function projectCreateData(data, clientId) {
    return {
        clientId,
        title: data.title,
        description: data.description,
        category: data.category ?? null,
        skills: data.skills ?? [],
        budgetMin: data.budgetMin == null ? null : new client_1.Prisma.Decimal(data.budgetMin),
        budgetMax: data.budgetMax == null ? null : new client_1.Prisma.Decimal(data.budgetMax),
        deadline: data.deadline ? new Date(data.deadline) : null,
        status: "DRAFT",
        currency: "BDT",
    };
}
// UPDATE PROJECT MAPPER
function projectUpdateData(data) {
    return {
        ...(data.title !== undefined && {
            title: data.title,
        }),
        ...(data.description !== undefined && {
            description: data.description,
        }),
        ...(data.category !== undefined && {
            category: data.category,
        }),
        ...(data.skills !== undefined && {
            skills: data.skills,
        }),
        ...(data.budgetMin !== undefined && {
            budgetMin: data.budgetMin === null ? null : new client_1.Prisma.Decimal(data.budgetMin),
        }),
        ...(data.budgetMax !== undefined && {
            budgetMax: data.budgetMax === null ? null : new client_1.Prisma.Decimal(data.budgetMax),
        }),
        ...(data.deadline !== undefined && {
            deadline: data.deadline ? new Date(data.deadline) : null,
        }),
    };
}
// ==========================================
// CLIENT SELECT
// ==========================================
const clientSelect = {
    id: true,
    name: true,
    email: true,
    company: {
        select: {
            name: true,
            logoUrl: true,
            verified: true,
        },
    },
};
// ==========================================
// EMPLOYEE SELECT
// ==========================================
const employeeSelect = {
    id: true,
    name: true,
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
};
// ==========================================
// PROJECT INCLUDE
// ==========================================
const projectInclude = {
    client: {
        select: clientSelect,
    },
    _count: {
        select: {
            proposals: true,
        },
    },
};
// ==========================================
// FIND OWNED PROJECT
// ==========================================
async function findOwnedProject(projectId, clientId) {
    const project = await prisma_1.prisma.project.findFirst({
        where: {
            id: projectId,
            clientId,
        },
    });
    if (!project) {
        throw new api_error_1.ApiError(404, "Project not found");
    }
    return project;
}
// ==========================================
// PUBLIC PROJECT DISCOVERY
// ==========================================
async function listOpenProjects(query) {
    const { q, page, limit } = query;
    const where = {
        status: "OPEN",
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
                        hasSome: [q],
                    },
                },
            ],
        }),
    };
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.project.findMany({
            where,
            orderBy: {
                createdAt: "desc",
            },
            skip: (page - 1) * limit,
            take: limit,
            include: projectInclude,
        }),
        prisma_1.prisma.project.count({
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
// GET OPEN PROJECT
// ==========================================
async function getOpenProject(idOrTitle) {
    const project = await prisma_1.prisma.project.findFirst({
        where: {
            OR: [
                {
                    id: idOrTitle,
                },
                {
                    title: {
                        equals: idOrTitle,
                        mode: "insensitive",
                    },
                },
            ],
            status: "OPEN",
        },
        include: projectInclude,
    });
    if (!project) {
        throw new api_error_1.ApiError(404, "Open project not found");
    }
    return project;
}
// ==========================================
// CREATE PROJECT
// CLIENT ONLY
// ==========================================
async function createProject(clientId, input) {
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
        throw new api_error_1.ApiError(403, "Only clients can post projects");
    }
    if (client.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    return prisma_1.prisma.project.create({
        data: projectCreateData(input, clientId),
        include: projectInclude,
    });
}
// ==========================================
// UPDATE PROJECT
// CLIENT ONLY
// ==========================================
async function updateProject(projectId, clientId, input) {
    const project = await findOwnedProject(projectId, clientId);
    if (project.status !== "DRAFT" && project.status !== "REJECTED") {
        throw new api_error_1.ApiError(400, "Only draft or rejected projects can be edited");
    }
    return prisma_1.prisma.project.update({
        where: {
            id: projectId,
        },
        data: {
            ...projectUpdateData(input),
            ...(project.status === "REJECTED" && {
                status: "DRAFT",
                rejectionReason: null,
            }),
        },
        include: projectInclude,
    });
}
// ==========================================
// SUBMIT PROJECT FOR ADMIN REVIEW
// CLIENT ONLY
// ==========================================
async function submitProject(projectId, clientId) {
    const project = await findOwnedProject(projectId, clientId);
    if (project.status !== "DRAFT" && project.status !== "REJECTED") {
        throw new api_error_1.ApiError(400, "Only draft or rejected projects can be submitted");
    }
    if (!project.title.trim() || project.description.trim().length < 30) {
        throw new api_error_1.ApiError(400, "Complete all required project fields first");
    }
    if (project.budgetMin !== null &&
        project.budgetMax !== null &&
        Number(project.budgetMin) > Number(project.budgetMax)) {
        throw new api_error_1.ApiError(400, "Minimum budget cannot exceed maximum budget");
    }
    if (project.deadline && project.deadline <= new Date()) {
        throw new api_error_1.ApiError(400, "Project deadline must be in the future");
    }
    return prisma_1.prisma.project.update({
        where: {
            id: projectId,
        },
        data: {
            status: "PENDING",
            rejectionReason: null,
        },
        include: projectInclude,
    });
}
// ==========================================
// LIST CLIENT PROJECTS
// CLIENT ONLY
// ==========================================
async function listMyProjects(clientId) {
    return prisma_1.prisma.project.findMany({
        where: {
            clientId,
        },
        orderBy: {
            createdAt: "desc",
        },
        include: projectInclude,
    });
}
// ==========================================
// CREATE PROPOSAL
// EMPLOYEE ONLY
// ==========================================
async function createProposal(employeeId, projectId, input) {
    const employee = await prisma_1.prisma.user.findUnique({
        where: {
            id: employeeId,
        },
        select: {
            id: true,
            role: true,
            status: true,
            profile: {
                select: {
                    profileCompleted: true,
                },
            },
        },
    });
    if (!employee || employee.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Only employees can submit proposals");
    }
    if (employee.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    if (!employee.profile?.profileCompleted) {
        throw new api_error_1.ApiError(400, "Complete your profile before submitting a proposal");
    }
    const project = await prisma_1.prisma.project.findFirst({
        where: {
            id: projectId,
            status: "OPEN",
            OR: [
                {
                    deadline: null,
                },
                {
                    deadline: {
                        gt: new Date(),
                    },
                },
            ],
        },
        select: {
            id: true,
            clientId: true,
            budgetMin: true,
            budgetMax: true,
        },
    });
    if (!project) {
        throw new api_error_1.ApiError(404, "Open project not found or deadline passed");
    }
    if (project.clientId === employeeId) {
        throw new api_error_1.ApiError(400, "You cannot submit a proposal to your own project");
    }
    const proposedBudget = input.bidAmount;
    if (project.budgetMin !== null &&
        proposedBudget < Number(project.budgetMin)) {
        throw new api_error_1.ApiError(400, "Your bid is below the project's minimum budget");
    }
    if (project.budgetMax !== null &&
        proposedBudget > Number(project.budgetMax)) {
        throw new api_error_1.ApiError(400, "Your bid exceeds the project's maximum budget");
    }
    try {
        return await prisma_1.prisma.proposal.create({
            data: {
                projectId,
                employeeId,
                coverLetter: input.coverLetter,
                proposedBudget: new client_1.Prisma.Decimal(proposedBudget),
                deliveryDays: input.deliveryDays,
                status: "PENDING",
            },
            include: {
                employee: {
                    select: employeeSelect,
                },
                project: {
                    select: {
                        id: true,
                        title: true,
                        clientId: true,
                    },
                },
            },
        });
    }
    catch (error) {
        if (error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002") {
            throw new api_error_1.ApiError(409, "You have already submitted a proposal");
        }
        throw error;
    }
}
// ==========================================
// LIST EMPLOYEE PROPOSALS
// EMPLOYEE ONLY
// ==========================================
async function listMyProposals(employeeId) {
    return prisma_1.prisma.proposal.findMany({
        where: {
            employeeId,
        },
        orderBy: {
            createdAt: "desc",
        },
        include: {
            project: {
                include: {
                    client: {
                        select: clientSelect,
                    },
                },
            },
        },
    });
}
// ==========================================
// LIST PROJECT PROPOSALS
// CLIENT ONLY
// ==========================================
async function listProjectProposals(clientId, projectId) {
    const project = await findOwnedProject(projectId, clientId);
    return prisma_1.prisma.proposal.findMany({
        where: {
            projectId: project.id,
        },
        orderBy: {
            createdAt: "desc",
        },
        include: {
            employee: {
                select: employeeSelect,
            },
        },
    });
}
// ==========================================
// ACCEPT / REJECT PROPOSAL
// CLIENT ONLY
// ==========================================
async function decideProposal(clientId, projectId, proposalId, input) {
    return prisma_1.prisma.$transaction(async (tx) => {
        const project = await tx.project.findFirst({
            where: {
                id: projectId,
                clientId,
            },
        });
        if (!project) {
            throw new api_error_1.ApiError(404, "Project not found");
        }
        if (project.status !== "OPEN") {
            throw new api_error_1.ApiError(400, "Project is not open for proposal decisions");
        }
        const proposal = await tx.proposal.findFirst({
            where: {
                id: proposalId,
                projectId,
            },
        });
        if (!proposal) {
            throw new api_error_1.ApiError(404, "Proposal not found");
        }
        if (proposal.status !== "PENDING") {
            throw new api_error_1.ApiError(400, "Only pending proposals can be decided");
        }
        // ======================================
        // REJECT PROPOSAL
        // ======================================
        if (input.status === "REJECTED") {
            const rejected = await tx.proposal.updateMany({
                where: {
                    id: proposalId,
                    projectId,
                    status: "PENDING",
                },
                data: {
                    status: "REJECTED",
                },
            });
            if (rejected.count !== 1) {
                throw new api_error_1.ApiError(409, "Proposal has already been processed");
            }
            return tx.proposal.findUniqueOrThrow({
                where: {
                    id: proposalId,
                },
                include: {
                    employee: {
                        select: employeeSelect,
                    },
                },
            });
        }
        // ======================================
        // ACCEPT PROPOSAL
        // ======================================
        const accepted = await tx.proposal.updateMany({
            where: {
                id: proposalId,
                projectId,
                status: "PENDING",
            },
            data: {
                status: "ACCEPTED",
            },
        });
        if (accepted.count !== 1) {
            throw new api_error_1.ApiError(409, "Proposal has already been processed");
        }
        // Move project to IN_PROGRESS.
        const projectUpdate = await tx.project.updateMany({
            where: {
                id: projectId,
                clientId,
                status: "OPEN",
            },
            data: {
                status: "IN_PROGRESS",
            },
        });
        if (projectUpdate.count !== 1) {
            throw new api_error_1.ApiError(409, "Project status changed; please retry");
        }
        // Reject all other pending proposals.
        await tx.proposal.updateMany({
            where: {
                projectId,
                id: {
                    not: proposalId,
                },
                status: "PENDING",
            },
            data: {
                status: "REJECTED",
            },
        });
        return tx.proposal.findUniqueOrThrow({
            where: {
                id: proposalId,
            },
            include: {
                employee: {
                    select: employeeSelect,
                },
            },
        });
    });
}
//# sourceMappingURL=project.service.js.map