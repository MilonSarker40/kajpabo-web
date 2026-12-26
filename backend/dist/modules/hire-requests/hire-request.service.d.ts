import type { z } from "zod";
import { createHireRequestSchema } from "./hire-request.validation";
type CreateInput = z.infer<typeof createHireRequestSchema>;
export declare function createHireRequest(senderId: string, input: CreateInput): Promise<{
    id: string;
    skillServiceId: string;
    senderId: string;
    receiverId: string;
    title: string;
    description: string;
    budget: import("@prisma/client/runtime/library").Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.HireRequestStatus;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function getMyHireRequests(userId: string): Promise<({
    receiver: {
        id: string;
        name: string;
    };
    sender: {
        id: string;
        name: string;
    };
    skillService: {
        id: string;
        slug: string;
        title: string;
    };
} & {
    id: string;
    skillServiceId: string;
    senderId: string;
    receiverId: string;
    title: string;
    description: string;
    budget: import("@prisma/client/runtime/library").Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.HireRequestStatus;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function respondToHireRequest(userId: string, requestId: string, decision: "ACCEPTED" | "REJECTED"): Promise<{
    request: {
        id: string;
        skillServiceId: string;
        senderId: string;
        receiverId: string;
        title: string;
        description: string;
        budget: import("@prisma/client/runtime/library").Decimal | null;
        currency: string;
        deadline: Date | null;
        status: import(".prisma/client").$Enums.HireRequestStatus;
        createdAt: Date;
        updatedAt: Date;
    };
    conversation: {
        id: string;
        hireRequestId: string | null;
        createdAt: Date;
        updatedAt: Date;
    };
} | {
    conversation?: undefined;
    request: {
        id: string;
        skillServiceId: string;
        senderId: string;
        receiverId: string;
        title: string;
        description: string;
        budget: import("@prisma/client/runtime/library").Decimal | null;
        currency: string;
        deadline: Date | null;
        status: import(".prisma/client").$Enums.HireRequestStatus;
        createdAt: Date;
        updatedAt: Date;
    };
}>;
export declare function cancelHireRequest(userId: string, requestId: string): Promise<{
    message: string;
}>;
export {};
