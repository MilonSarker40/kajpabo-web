import { Prisma } from "@prisma/client";
import type { CreateJobInput, UpdateJobInput, JobSearchInput } from "./job.validation";
export declare function listPublishedJobs(query: JobSearchInput): Promise<{
    items: ({
        category: {
            id: string;
            name: string;
            slug: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        } | null;
        client: {
            email: string;
            id: string;
            name: string;
        };
    } & {
        id: string;
        clientId: string;
        categoryId: string | null;
        title: string;
        slug: string;
        description: string;
        district: string | null;
        employmentType: import(".prisma/client").$Enums.EmploymentType;
        salaryMin: Prisma.Decimal | null;
        salaryMax: Prisma.Decimal | null;
        salaryCurrency: string;
        vacancies: number;
        requirements: string[];
        benefits: string[];
        status: import(".prisma/client").$Enums.JobStatus;
        rejectionReason: string | null;
        applicationDeadline: Date | null;
        publishedAt: Date | null;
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
export declare function getPublishedJob(id: string): Promise<{
    category: {
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    } | null;
    client: {
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function createJob(clientId: string, input: CreateJobInput): Promise<{
    category: {
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    } | null;
    client: {
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function updateJob(jobId: string, clientId: string, input: UpdateJobInput): Promise<{
    category: {
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    } | null;
    client: {
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function submitJob(jobId: string, clientId: string): Promise<{
    category: {
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    } | null;
    client: {
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function closeJob(jobId: string, clientId: string): Promise<{
    category: {
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    } | null;
    client: {
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function listMyJobs(clientId: string): Promise<({
    category: {
        id: string;
        name: string;
        slug: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    } | null;
    client: {
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    categoryId: string | null;
    title: string;
    slug: string;
    description: string;
    district: string | null;
    employmentType: import(".prisma/client").$Enums.EmploymentType;
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
    salaryCurrency: string;
    vacancies: number;
    requirements: string[];
    benefits: string[];
    status: import(".prisma/client").$Enums.JobStatus;
    rejectionReason: string | null;
    applicationDeadline: Date | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
})[]>;
