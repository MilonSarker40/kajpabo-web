"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHireRequest = createHireRequest;
exports.getMyHireRequests = getMyHireRequests;
exports.respondToHireRequest = respondToHireRequest;
exports.cancelHireRequest = cancelHireRequest;
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// CREATE HIRE REQUEST
// CLIENT -> EMPLOYEE
// ==========================================
async function createHireRequest(senderId, input) {
    const sender = await prisma_1.prisma.user.findUnique({
        where: {
            id: senderId,
        },
        select: {
            id: true,
            role: true,
            status: true,
        },
    });
    if (!sender || sender.role !== "CLIENT") {
        throw new api_error_1.ApiError(403, "Only clients can send hire requests");
    }
    if (sender.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    const skill = await prisma_1.prisma.skillService.findFirst({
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
        throw new api_error_1.ApiError(404, "Approved skill service not found");
    }
    if (skill.userId === senderId) {
        throw new api_error_1.ApiError(400, "You cannot hire yourself");
    }
    const employee = await prisma_1.prisma.user.findUnique({
        where: {
            id: skill.userId,
        },
        select: {
            id: true,
            role: true,
            status: true,
        },
    });
    if (!employee || employee.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(400, "This service does not belong to an employee");
    }
    if (employee.status !== "ACTIVE") {
        throw new api_error_1.ApiError(400, "This employee account is not active");
    }
    const existing = await prisma_1.prisma.hireRequest.findFirst({
        where: {
            skillServiceId: skill.id,
            senderId,
            status: "PENDING",
        },
        select: {
            id: true,
        },
    });
    if (existing) {
        throw new api_error_1.ApiError(409, "A pending request already exists");
    }
    return prisma_1.prisma.$transaction(async (tx) => {
        const request = await tx.hireRequest.create({
            data: {
                ...input,
                senderId,
                receiverId: employee.id,
            },
        });
        await tx.notification.create({
            data: {
                userId: employee.id,
                type: "HIRE_REQUEST",
                title: "New Hire Request",
                body: "You have received a new hiring request",
                data: {
                    hireRequestId: request.id,
                },
            },
        });
        return request;
    });
}
// ==========================================
// GET MY HIRE REQUESTS
// ==========================================
async function getMyHireRequests(userId) {
    return prisma_1.prisma.hireRequest.findMany({
        where: {
            OR: [{ senderId: userId }, { receiverId: userId }],
        },
        include: {
            skillService: {
                select: {
                    id: true,
                    title: true,
                    slug: true,
                },
            },
            sender: {
                select: {
                    id: true,
                    name: true,
                },
            },
            receiver: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });
}
// ==========================================
// RESPOND TO HIRE REQUEST
// EMPLOYEE ONLY
// ==========================================
async function respondToHireRequest(userId, requestId, decision) {
    const employee = await prisma_1.prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            id: true,
            role: true,
            status: true,
        },
    });
    if (!employee || employee.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Only employees can respond to hire requests");
    }
    if (employee.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    return prisma_1.prisma.$transaction(async (tx) => {
        const request = await tx.hireRequest.findFirst({
            where: {
                id: requestId,
                receiverId: userId,
            },
        });
        if (!request) {
            throw new api_error_1.ApiError(404, "Hire request not found");
        }
        if (request.status !== "PENDING") {
            throw new api_error_1.ApiError(400, "Request is no longer pending");
        }
        // Conditional update prevents a second response
        // from overwriting an already processed request.
        const result = await tx.hireRequest.updateMany({
            where: {
                id: requestId,
                receiverId: userId,
                status: "PENDING",
            },
            data: {
                status: decision,
            },
        });
        if (result.count === 0) {
            throw new api_error_1.ApiError(409, "This request has already been processed");
        }
        const updated = await tx.hireRequest.findUniqueOrThrow({
            where: {
                id: requestId,
            },
        });
        await tx.notification.create({
            data: {
                userId: request.senderId,
                type: decision === "ACCEPTED" ? "HIRE_ACCEPTED" : "HIRE_REJECTED",
                title: decision === "ACCEPTED"
                    ? "Hire Request Accepted"
                    : "Hire Request Rejected",
                body: `Your hiring request was ${decision.toLowerCase()}`,
                data: {
                    hireRequestId: requestId,
                },
            },
        });
        if (decision === "ACCEPTED") {
            const conversation = await tx.conversation.upsert({
                where: {
                    hireRequestId: requestId,
                },
                create: {
                    hireRequestId: requestId,
                    participants: {
                        create: [
                            {
                                userId: request.senderId,
                            },
                            {
                                userId: request.receiverId,
                            },
                        ],
                    },
                },
                update: {},
            });
            return {
                request: updated,
                conversation,
            };
        }
        return {
            request: updated,
        };
    });
}
// ==========================================
// CANCEL HIRE REQUEST
// CLIENT / SENDER ONLY
// ==========================================
async function cancelHireRequest(userId, requestId) {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            role: true,
            status: true,
        },
    });
    if (!user || user.role !== "CLIENT") {
        throw new api_error_1.ApiError(403, "Only clients can cancel hire requests");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    const result = await prisma_1.prisma.hireRequest.updateMany({
        where: {
            id: requestId,
            senderId: userId,
            status: "PENDING",
        },
        data: {
            status: "CANCELLED",
        },
    });
    if (result.count === 0) {
        throw new api_error_1.ApiError(404, "Pending hire request not found");
    }
    return {
        message: "Hire request cancelled successfully",
    };
}
//# sourceMappingURL=hire-request.service.js.map