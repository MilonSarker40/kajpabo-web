import { Prisma } from "@prisma/client";
import type { CreateSkillInput, UpdateSkillInput } from "./skill.validation";
export declare function createSkill(userId: string, input: CreateSkillInput): Promise<{
    id: string;
    userId: string;
    title: string;
    slug: string;
    category: string;
    description: string;
    skills: string[];
    experience: string | null;
    hourlyRate: Prisma.Decimal | null;
    fixedPrice: Prisma.Decimal | null;
    currency: string;
    deliveryDays: number | null;
    availability: string | null;
    status: import(".prisma/client").$Enums.SkillServiceStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function getSkills(page: number, limit: number, q?: string, category?: string): Promise<{
    items: ({
        user: {
            id: string;
            name: string;
            profile: {
                district: string | null;
                headline: string | null;
                skills: string[];
            } | null;
        };
    } & {
        id: string;
        userId: string;
        title: string;
        slug: string;
        category: string;
        description: string;
        skills: string[];
        experience: string | null;
        hourlyRate: Prisma.Decimal | null;
        fixedPrice: Prisma.Decimal | null;
        currency: string;
        deliveryDays: number | null;
        availability: string | null;
        status: import(".prisma/client").$Enums.SkillServiceStatus;
        rejectionReason: string | null;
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
export declare function getSkillById(id: string): Promise<{
    user: {
        id: string;
        name: string;
        profile: {
            district: string | null;
            headline: string | null;
            skills: string[];
        } | null;
    };
} & {
    id: string;
    userId: string;
    title: string;
    slug: string;
    category: string;
    description: string;
    skills: string[];
    experience: string | null;
    hourlyRate: Prisma.Decimal | null;
    fixedPrice: Prisma.Decimal | null;
    currency: string;
    deliveryDays: number | null;
    availability: string | null;
    status: import(".prisma/client").$Enums.SkillServiceStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function updateSkill(userId: string, id: string, input: UpdateSkillInput): Promise<{
    id: string;
    userId: string;
    title: string;
    slug: string;
    category: string;
    description: string;
    skills: string[];
    experience: string | null;
    hourlyRate: Prisma.Decimal | null;
    fixedPrice: Prisma.Decimal | null;
    currency: string;
    deliveryDays: number | null;
    availability: string | null;
    status: import(".prisma/client").$Enums.SkillServiceStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function deleteSkill(userId: string, id: string): Promise<{
    message: string;
}>;
export declare function getMySkills(userId: string): Promise<{
    id: string;
    userId: string;
    title: string;
    slug: string;
    category: string;
    description: string;
    skills: string[];
    experience: string | null;
    hourlyRate: Prisma.Decimal | null;
    fixedPrice: Prisma.Decimal | null;
    currency: string;
    deliveryDays: number | null;
    availability: string | null;
    status: import(".prisma/client").$Enums.SkillServiceStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}[]>;
