import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import {
  createNotification,
  createAdminNotifications,
  emitNotifications,
} from "../notifications/notification.events";

import type {
  CreateProjectInput,
  UpdateProjectInput,
  ProjectSearchInput,
  CreateProposalInput,
  UpdateProposalInput,
} from "./project.validation";

// ==========================================
// PROJECT / PROPOSAL TRANSACTION
// ==========================================

async function runProjectTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  try {
    return await prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new ApiError(
        409,
        "Project information has changed. Please refresh and try again.",
      );
    }

    throw error;
  }
}

// ==========================================
// PROJECT DATA MAPPERS
// ==========================================

// CREATE PROJECT MAPPER

function projectCreateData(
  data: CreateProjectInput,
  clientId: string,
): Prisma.ProjectUncheckedCreateInput {
  return {
    clientId,
    title: data.title,
    description: data.description,

    category: data.category ?? null,
    skills: data.skills ?? [],

    budgetMin:
      data.budgetMin == null ? null : new Prisma.Decimal(data.budgetMin),

    budgetMax:
      data.budgetMax == null ? null : new Prisma.Decimal(data.budgetMax),

    deadline: data.deadline ? new Date(data.deadline) : null,

    status: "DRAFT",
    currency: "BDT",
  };
}

// UPDATE PROJECT MAPPER

function projectUpdateData(
  data: UpdateProjectInput,
): Prisma.ProjectUncheckedUpdateManyInput {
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
      budgetMin:
        data.budgetMin === null ? null : new Prisma.Decimal(data.budgetMin),
    }),

    ...(data.budgetMax !== undefined && {
      budgetMax:
        data.budgetMax === null ? null : new Prisma.Decimal(data.budgetMax),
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
} satisfies Prisma.UserSelect;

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
} satisfies Prisma.UserSelect;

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
} satisfies Prisma.ProjectInclude;

// ==========================================
// FIND OWNED PROJECT
// ==========================================

async function findOwnedProject(projectId: string, clientId: string) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      clientId,
    },
  });

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  return project;
}

// ==========================================
// PUBLIC PROJECT DISCOVERY
// ==========================================

export async function listOpenProjects(query: ProjectSearchInput) {
  const { q, page, limit } = query;

  const where: Prisma.ProjectWhereInput = {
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

  const [items, total] = await prisma.$transaction([
    prisma.project.findMany({
      where,

      orderBy: {
        createdAt: "desc",
      },

      skip: (page - 1) * limit,
      take: limit,

      include: projectInclude,
    }),

    prisma.project.count({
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

export async function getOpenProject(idOrTitle: string) {
  const project = await prisma.project.findFirst({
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
    throw new ApiError(404, "Open project not found");
  }

  return project;
}

// ==========================================
// CREATE PROJECT
// CLIENT ONLY
// ==========================================

export async function createProject(
  clientId: string,
  input: CreateProjectInput,
) {
  const client = await prisma.user.findUnique({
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
    throw new ApiError(403, "Only clients can post projects");
  }

  if (client.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  return prisma.project.create({
    data: projectCreateData(input, clientId),

    include: projectInclude,
  });
}

// ==========================================
// UPDATE PROJECT
// CLIENT ONLY
// ==========================================

export async function updateProject(
  projectId: string,
  clientId: string,
  input: UpdateProjectInput,
) {
  const project = await findOwnedProject(projectId, clientId);

  if (project.status !== "DRAFT" && project.status !== "REJECTED") {
    throw new ApiError(400, "Only draft or rejected projects can be edited");
  }

  // Do not let an older draft edit overwrite a concurrent submission.
  return runProjectTransaction(async (tx) => {
    const result = await tx.project.updateMany({
      where: {
        id: projectId,
        clientId,
        status: project.status,
        updatedAt: project.updatedAt,
      },
      data: {
        ...projectUpdateData(input),
        ...(project.status === "REJECTED" && {
          status: "DRAFT",
          rejectionReason: null,
        }),
      },
    });

    if (result.count !== 1) {
      throw new ApiError(
        409,
        "Project information has changed. Please refresh and try again.",
      );
    }

    return tx.project.findUniqueOrThrow({
      where: { id: projectId },
      include: projectInclude,
    });
  });
}

// ==========================================
// SUBMIT PROJECT FOR ADMIN REVIEW
// CLIENT ONLY
// ==========================================

export async function submitProject(projectId: string, clientId: string) {
  const project = await findOwnedProject(projectId, clientId);

  if (project.status !== "DRAFT" && project.status !== "REJECTED") {
    throw new ApiError(400, "Only draft or rejected projects can be submitted");
  }

  if (!project.title.trim() || project.description.trim().length < 30) {
    throw new ApiError(400, "Complete all required project fields first");
  }

  if (
    project.budgetMin !== null &&
    project.budgetMax !== null &&
    Number(project.budgetMin) > Number(project.budgetMax)
  ) {
    throw new ApiError(400, "Minimum budget cannot exceed maximum budget");
  }

  if (project.deadline && project.deadline <= new Date()) {
    throw new ApiError(400, "Project deadline must be in the future");
  }

  const result = await runProjectTransaction(async (tx) => {
    const submitted = await tx.project.updateMany({
      where: {
        id: projectId,
        clientId,
        status: project.status,
        updatedAt: project.updatedAt,
      },
      data: { status: "PENDING", rejectionReason: null },
    });

    if (submitted.count !== 1) {
      throw new ApiError(
        409,
        "Project information has changed. Please refresh and try again.",
      );
    }

    const updated = await tx.project.findUniqueOrThrow({
      where: { id: projectId },
      include: projectInclude,
    });

    const notifications = await createAdminNotifications(tx, {
      type: "PROJECT_UPDATE",
      title:
        project.status === "REJECTED"
          ? "Project Resubmitted for Review"
          : "New Project Awaiting Review",
      body: `"${updated.title}" is awaiting your review and approval.`,
      data: {
        event: "PROJECT_SUBMITTED",
        projectId: updated.id,
        projectTitle: updated.title,
        clientId,
        status: updated.status,
        previousStatus: project.status,
      },
    });

    return { project: updated, notifications };
  });

  emitNotifications(result.notifications);
  return result.project;
}

// ==========================================
// LIST CLIENT PROJECTS
// CLIENT ONLY
// ==========================================

export async function listMyProjects(clientId: string) {
  return prisma.project.findMany({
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

export async function createProposal(
  employeeId: string,
  projectId: string,
  input: CreateProposalInput,
) {
  const employee = await prisma.user.findUnique({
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
    throw new ApiError(403, "Only employees can submit proposals");
  }

  if (employee.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  if (!employee.profile?.profileCompleted) {
    throw new ApiError(
      400,
      "Complete your profile before submitting a proposal",
    );
  }

  try {
    const result = await runProjectTransaction(async (tx) => {
      const project = await tx.project.findFirst({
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
        throw new ApiError(404, "Open project not found or deadline passed");
      }

      if (project.clientId === employeeId) {
        throw new ApiError(
          400,
          "You cannot submit a proposal to your own project",
        );
      }

      const proposedBudget = input.bidAmount;

      if (
        project.budgetMin !== null &&
        proposedBudget < Number(project.budgetMin)
      ) {
        throw new ApiError(
          400,
          "Your bid is below the project's minimum budget",
        );
      }

      if (
        project.budgetMax !== null &&
        proposedBudget > Number(project.budgetMax)
      ) {
        throw new ApiError(
          400,
          "Your bid exceeds the project's maximum budget",
        );
      }

      const proposal = await tx.proposal.create({
        data: {
          projectId,
          employeeId,
          coverLetter: input.coverLetter,
          proposedBudget: new Prisma.Decimal(proposedBudget),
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
      const notification = await createNotification(tx, project.clientId, {
        type: "PROJECT_UPDATE",
        title: "New Project Proposal",
        body: `A professional submitted a proposal for "${proposal.project.title}".`,
        data: {
          event: "NEW_PROPOSAL",
          projectId,
          projectTitle: proposal.project.title,
          proposalId: proposal.id,
          status: proposal.status,
        },
      });
      return { proposal, notification };
    });

    emitNotifications([result.notification]);
    return result.proposal;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "You have already submitted a proposal");
    }
    throw error;
  }
}

// ==========================================
// LIST EMPLOYEE PROPOSALS
// EMPLOYEE ONLY
// ==========================================

export async function listMyProposals(employeeId: string) {
  return prisma.proposal.findMany({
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

export async function listProjectProposals(
  clientId: string,
  projectId: string,
) {
  const project = await findOwnedProject(projectId, clientId);

  return prisma.proposal.findMany({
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

export async function decideProposal(
  clientId: string,
  projectId: string,
  proposalId: string,
  input: UpdateProposalInput,
) {
  if (input.status !== "ACCEPTED" && input.status !== "REJECTED") {
    throw new ApiError(400, "Invalid proposal decision");
  }

  const result = await runProjectTransaction(async (tx) => {
    const project = await tx.project.findFirst({
      where: {
        id: projectId,
        clientId,
      },
    });

    if (!project) {
      throw new ApiError(404, "Project not found");
    }

    if (project.status !== "OPEN") {
      throw new ApiError(400, "Project is not open for proposal decisions");
    }

    const proposal = await tx.proposal.findFirst({
      where: {
        id: proposalId,
        projectId,
      },
    });

    if (!proposal) {
      throw new ApiError(404, "Proposal not found");
    }

    if (proposal.status !== "PENDING") {
      throw new ApiError(400, "Only pending proposals can be decided");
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
        throw new ApiError(409, "Proposal has already been processed");
      }
      const updated = await tx.proposal.findUniqueOrThrow({
        where: {
          id: proposalId,
        },
        include: {
          employee: {
            select: employeeSelect,
          },
        },
      });

      const notification = await createNotification(tx, updated.employeeId, {
        type: "PROJECT_UPDATE",
        title: "Proposal Rejected",
        body: `Your proposal for "${project.title}" was not selected.`,
        data: {
          event: "PROPOSAL_REJECTED",
          projectId,
          projectTitle: project.title,
          proposalId: updated.id,
          status: updated.status,
        },
      });
      return { proposal: updated, notifications: [notification] };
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
      throw new ApiError(409, "Proposal has already been processed");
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
      throw new ApiError(409, "Project status changed; please retry");
    }

    // Reject all other pending proposals and notify only those
    // whose status changes. The Serializable transaction protects
    // this selection against concurrent proposal creation/decisions.
    const otherPending = await tx.proposal.findMany({
      where: {
        projectId,
        id: { not: proposalId },
        status: "PENDING",
      },
      select: { id: true, employeeId: true },
    });

    if (otherPending.length > 0) {
      const rejected = await tx.proposal.updateMany({
        where: {
          projectId,
          id: { in: otherPending.map((item) => item.id) },
          status: "PENDING",
        },
        data: { status: "REJECTED" },
      });

      if (rejected.count !== otherPending.length) {
        throw new ApiError(
          409,
          "Proposal information has changed. Please refresh and try again.",
        );
      }
    }

    const updated = await tx.proposal.findUniqueOrThrow({
      where: { id: proposalId },
      include: {
        employee: { select: employeeSelect },
      },
    });

    const acceptedNotification = await createNotification(
      tx,
      updated.employeeId,
      {
        type: "PROJECT_UPDATE",
        title: "Proposal Accepted",
        body: `Congratulations! Your proposal for "${project.title}" has been accepted.`,
        data: {
          event: "PROPOSAL_ACCEPTED",
          projectId,
          projectTitle: project.title,
          proposalId: updated.id,
          status: updated.status,
        },
      },
    );

    const rejectedNotifications = await Promise.all(
      otherPending.map((item) =>
        createNotification(tx, item.employeeId, {
          type: "PROJECT_UPDATE",
          title: "Proposal Not Selected",
          body: `Another proposal was selected for "${project.title}".`,
          data: {
            event: "PROPOSAL_REJECTED",
            projectId,
            projectTitle: project.title,
            proposalId: item.id,
            status: "REJECTED",
          },
        }),
      ),
    );

    return {
      proposal: updated,
      notifications: [acceptedNotification, ...rejectedNotifications],
    };
  });

  // Only committed decisions generate real-time events.
  emitNotifications(result.notifications);
  return result.proposal;
}
