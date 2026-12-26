import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import {
  createNotification,
  emitNotification,
} from "../notifications/notification.events";

import type {
  CreateHireRequestInput,
  HireRequestDecision,
} from "./hire-request.validation";

// ==========================================
// SHARED TYPES AND RELATIONS
// ==========================================

type HireRole = "CLIENT" | "EMPLOYEE";
type UserReader = Pick<Prisma.TransactionClient, "user">;

const conversationSelect = {
  id: true,
  hireRequestId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ConversationSelect;

// Use the same response shape for list, create and mutations.
// This prevents company, provider or conversation information
// from disappearing when the frontend updates a request.
const hireRequestInclude = {
  skillService: {
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
    },
  },
  sender: {
    select: {
      id: true,
      name: true,
      company: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 1,
        select: {
          id: true,
          userId: true,
          name: true,
          slug: true,
          description: true,
          website: true,
          logoUrl: true,
          industry: true,
          size: true,
          address: true,
          district: true,
          verified: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  },
  receiver: {
    select: {
      id: true,
      name: true,
    },
  },
  conversation: {
    select: conversationSelect,
  },
} satisfies Prisma.HireRequestInclude;

// ==========================================
// AUTHORIZATION
// ==========================================

async function requireActiveUser(
  client: UserReader,
  userId: string,
  requiredRole?: HireRole,
) {
  const user = await client.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
    },
  });

  if (!user) {
    throw new ApiError(401, "Authentication required");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  if (requiredRole && user.role !== requiredRole) {
    throw new ApiError(
      403,
      requiredRole === "CLIENT"
        ? "Only clients can perform this action"
        : "Only employees can perform this action",
    );
  }

  if (user.role !== "CLIENT" && user.role !== "EMPLOYEE") {
    throw new ApiError(403, "You are not authorized to manage hire requests");
  }

  return user;
}

// ==========================================
// SERIALIZABLE TRANSACTION WITH BOUNDED RETRY
// ==========================================

const MAX_TRANSACTION_ATTEMPTS = 3;

async function runTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      const conflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034";

      if (!conflict) throw error;

      if (attempt === MAX_TRANSACTION_ATTEMPTS) {
        throw new ApiError(
          409,
          "The request has changed. Please refresh and try again.",
        );
      }
    }
  }

  // Defensive fallback for the TypeScript return type.
  throw new ApiError(409, "Unable to process the request. Try again.");
}

// ==========================================
// CREATE HIRE REQUEST
// CLIENT -> EMPLOYEE
// ==========================================

export async function createHireRequest(
  senderId: string,
  input: CreateHireRequestInput,
) {
  const result = await runTransaction(async (tx) => {
    await requireActiveUser(tx, senderId, "CLIENT");

    const skill = await tx.skillService.findFirst({
      where: {
        id: input.skillServiceId,
        status: "APPROVED",
      },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!skill) {
      throw new ApiError(404, "Approved skill service not found");
    }

    if (skill.userId === senderId) {
      throw new ApiError(400, "You cannot hire yourself");
    }

    const employee = await tx.user.findUnique({
      where: { id: skill.userId },
      select: {
        id: true,
        role: true,
        status: true,
      },
    });

    if (
      !employee ||
      employee.role !== "EMPLOYEE" ||
      employee.status !== "ACTIVE"
    ) {
      throw new ApiError(400, "This service provider is not available");
    }

    // Recheck deadline at the time of writing, including on retry.
    if (input.deadline && input.deadline.getTime() <= Date.now()) {
      throw new ApiError(400, "Deadline must be in the future");
    }

    // The duplicate check and insert share a Serializable transaction.
    // Concurrent calls through this service cannot both create a
    // pending request for the same client and service.
    const existing = await tx.hireRequest.findFirst({
      where: {
        skillServiceId: skill.id,
        senderId,
        status: "PENDING",
      },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(409, "A pending request already exists");
    }

    const request = await tx.hireRequest.create({
      data: {
        skillServiceId: skill.id,
        senderId,
        receiverId: employee.id,
        title: input.title,
        description: input.description,
        ...(input.budget !== undefined ? { budget: input.budget } : {}),
        ...(input.deadline !== undefined ? { deadline: input.deadline } : {}),
        currency: "BDT",
        status: "PENDING",
      },
      include: hireRequestInclude,
    });

    const notification = await createNotification(tx, employee.id, {
      type: "HIRE_REQUEST",
      title: "New Hire Request",
      body: `You received a hiring request for "${request.title}".`,
      data: {
        event: "NEW_HIRE_REQUEST",
        hireRequestId: request.id,
        skillServiceId: request.skillServiceId,
        status: request.status,
      },
    });

    return { request, notification };
  });

  // Emit only after the successful transaction (including any retries).
  emitNotification(result.notification);

  return result.request;
}

// ==========================================
// GET MY HIRE REQUESTS
// CLIENT: SENT / EMPLOYEE: RECEIVED
// ==========================================

export async function getMyHireRequests(userId: string) {
  const user = await requireActiveUser(prisma, userId);

  return prisma.hireRequest.findMany({
    where:
      user.role === "CLIENT" ? { senderId: userId } : { receiverId: userId },
    include: hireRequestInclude,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

// ==========================================
// RESPOND TO HIRE REQUEST
// EMPLOYEE / RECEIVER ONLY
// ==========================================

export async function respondToHireRequest(
  userId: string,
  requestId: string,
  decision: HireRequestDecision,
) {
  const response = await runTransaction(async (tx) => {
    await requireActiveUser(tx, userId, "EMPLOYEE");

    if (decision !== "ACCEPTED" && decision !== "REJECTED") {
      throw new ApiError(400, "Invalid hire request decision");
    }

    const request = await tx.hireRequest.findFirst({
      where: {
        id: requestId,
        receiverId: userId,
      },
      select: {
        id: true,
        senderId: true,
        receiverId: true,
        status: true,
      },
    });

    if (!request) {
      throw new ApiError(404, "Hire request not found");
    }

    if (request.status !== "PENDING") {
      throw new ApiError(409, "Request is no longer pending");
    }

    // A concurrent accept, reject or cancel must not overwrite
    // an already processed request.
    const result = await tx.hireRequest.updateMany({
      where: {
        id: requestId,
        receiverId: userId,
        status: "PENDING",
      },
      data: { status: decision },
    });

    if (!result.count) {
      throw new ApiError(409, "This request has already been processed");
    }

    if (decision === "ACCEPTED") {
      // hireRequestId is unique in the Conversation model.
      const conversation = await tx.conversation.upsert({
        where: { hireRequestId: requestId },
        create: { hireRequestId: requestId },
        update: {},
        select: conversationSelect,
      });

      // Both parties are added, including if the conversation
      // already existed. The schema has a unique participant pair.
      await tx.conversationParticipant.createMany({
        data: [
          {
            conversationId: conversation.id,
            userId: request.senderId,
          },
          {
            conversationId: conversation.id,
            userId: request.receiverId,
          },
        ],
        skipDuplicates: true,
      });
    }

    // Fetch AFTER creating conversation to return all relations.
    const updated = await tx.hireRequest.findUniqueOrThrow({
      where: { id: requestId },
      include: hireRequestInclude,
    });

    const accepted = decision === "ACCEPTED";
    const notification = await createNotification(tx, updated.senderId, {
      type: accepted ? "HIRE_ACCEPTED" : "HIRE_REJECTED",
      title: accepted ? "Hire Request Accepted" : "Hire Request Rejected",
      body: accepted
        ? `Your hiring request for "${updated.title}" was accepted. You can now start a conversation.`
        : `Your hiring request for "${updated.title}" was rejected.`,
      data: {
        event: accepted ? "HIRE_REQUEST_ACCEPTED" : "HIRE_REQUEST_REJECTED",
        hireRequestId: updated.id,
        skillServiceId: updated.skillServiceId,
        status: updated.status,
        ...(accepted && updated.conversation
          ? { conversationId: updated.conversation.id }
          : {}),
      },
    });

    // Retain the existing API response contract.
    return {
      result: {
        request: updated,
        ...(accepted && updated.conversation
          ? { conversation: updated.conversation }
          : {}),
      },
      notification,
    };
  });

  // The status, conversation, participants and notification have committed.
  emitNotification(response.notification);
  return response.result;
}

// ==========================================
// CANCEL HIRE REQUEST
// CLIENT / SENDER ONLY
// ==========================================

export async function cancelHireRequest(userId: string, requestId: string) {
  const response = await runTransaction(async (tx) => {
    await requireActiveUser(tx, userId, "CLIENT");

    const request = await tx.hireRequest.findFirst({
      where: {
        id: requestId,
        senderId: userId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!request) {
      throw new ApiError(404, "Hire request not found");
    }

    if (request.status !== "PENDING") {
      throw new ApiError(409, "Only pending hire requests can be cancelled");
    }

    const result = await tx.hireRequest.updateMany({
      where: {
        id: requestId,
        senderId: userId,
        status: "PENDING",
      },
      data: { status: "CANCELLED" },
    });

    if (!result.count) {
      throw new ApiError(409, "This request has already been processed");
    }

    const updated = await tx.hireRequest.findUniqueOrThrow({
      where: { id: requestId },
      include: hireRequestInclude,
    });

    const notification = await createNotification(tx, updated.receiverId, {
      type: "HIRE_REQUEST",
      title: "Hire Request Cancelled",
      body: `The client cancelled the hiring request for "${updated.title}".`,
      data: {
        event: "HIRE_CANCELLED",
        hireRequestId: updated.id,
        skillServiceId: updated.skillServiceId,
        status: updated.status,
      },
    });

    // Keep the existing controller response contract.
    return {
      result: {
        message: "Hire request cancelled successfully",
        data: updated,
      },
      notification,
    };
  });

  emitNotification(response.notification);
  return response.result;
}
