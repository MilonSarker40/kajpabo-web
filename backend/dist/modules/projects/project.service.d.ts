import { Prisma } from "@prisma/client";
import type { CreateProjectInput, UpdateProjectInput, ProjectSearchInput, CreateProposalInput, UpdateProposalInput } from "./project.validation";
export declare function listOpenProjects(query: ProjectSearchInput): Promise<{
    items: ({
        _count: {
            proposals: number;
        };
        client: {
            company: {
                logoUrl: string | null;
                name: string;
                verified: boolean;
            } | null;
            email: string;
            id: string;
            name: string;
        };
    } & {
        id: string;
        clientId: string;
        title: string;
        description: string;
        category: string | null;
        skills: string[];
        budgetMin: Prisma.Decimal | null;
        budgetMax: Prisma.Decimal | null;
        currency: string;
        deadline: Date | null;
        status: import(".prisma/client").$Enums.ProjectStatus;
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
export declare function getOpenProject(idOrTitle: string): Promise<{
    _count: {
        proposals: number;
    };
    client: {
        company: {
            logoUrl: string | null;
            name: string;
            verified: boolean;
        } | null;
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    title: string;
    description: string;
    category: string | null;
    skills: string[];
    budgetMin: Prisma.Decimal | null;
    budgetMax: Prisma.Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.ProjectStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function createProject(clientId: string, input: CreateProjectInput): Promise<{
    _count: {
        proposals: number;
    };
    client: {
        company: {
            logoUrl: string | null;
            name: string;
            verified: boolean;
        } | null;
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    title: string;
    description: string;
    category: string | null;
    skills: string[];
    budgetMin: Prisma.Decimal | null;
    budgetMax: Prisma.Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.ProjectStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function updateProject(projectId: string, clientId: string, input: UpdateProjectInput): Promise<{
    _count: {
        proposals: number;
    };
    client: {
        company: {
            logoUrl: string | null;
            name: string;
            verified: boolean;
        } | null;
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    title: string;
    description: string;
    category: string | null;
    skills: string[];
    budgetMin: Prisma.Decimal | null;
    budgetMax: Prisma.Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.ProjectStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function submitProject(projectId: string, clientId: string): Promise<{
    _count: {
        proposals: number;
    };
    client: {
        company: {
            logoUrl: string | null;
            name: string;
            verified: boolean;
        } | null;
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    title: string;
    description: string;
    category: string | null;
    skills: string[];
    budgetMin: Prisma.Decimal | null;
    budgetMax: Prisma.Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.ProjectStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function listMyProjects(clientId: string): Promise<({
    _count: {
        proposals: number;
    };
    client: {
        company: {
            logoUrl: string | null;
            name: string;
            verified: boolean;
        } | null;
        email: string;
        id: string;
        name: string;
    };
} & {
    id: string;
    clientId: string;
    title: string;
    description: string;
    category: string | null;
    skills: string[];
    budgetMin: Prisma.Decimal | null;
    budgetMax: Prisma.Decimal | null;
    currency: string;
    deadline: Date | null;
    status: import(".prisma/client").$Enums.ProjectStatus;
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function createProposal(employeeId: string, projectId: string, input: CreateProposalInput): Promise<{
    employee: {
        email: string;
        id: string;
        name: string;
        profile: {
            district: string | null;
            education: Prisma.JsonValue;
            experience: Prisma.JsonValue;
            headline: string | null;
            profileCompleted: boolean;
            skills: string[];
        } | null;
        resumes: {
            fileUrl: string;
            id: string;
            isDefault: boolean;
            title: string;
        }[];
    };
    project: {
        clientId: string;
        id: string;
        title: string;
    };
} & {
    id: string;
    projectId: string;
    employeeId: string;
    coverLetter: string;
    proposedBudget: Prisma.Decimal;
    deliveryDays: number;
    status: import(".prisma/client").$Enums.ProposalStatus;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function listMyProposals(employeeId: string): Promise<({
    project: {
        client: {
            company: {
                logoUrl: string | null;
                name: string;
                verified: boolean;
            } | null;
            email: string;
            id: string;
            name: string;
        };
    } & {
        id: string;
        clientId: string;
        title: string;
        description: string;
        category: string | null;
        skills: string[];
        budgetMin: Prisma.Decimal | null;
        budgetMax: Prisma.Decimal | null;
        currency: string;
        deadline: Date | null;
        status: import(".prisma/client").$Enums.ProjectStatus;
        rejectionReason: string | null;
        createdAt: Date;
        updatedAt: Date;
    };
} & {
    id: string;
    projectId: string;
    employeeId: string;
    coverLetter: string;
    proposedBudget: Prisma.Decimal;
    deliveryDays: number;
    status: import(".prisma/client").$Enums.ProposalStatus;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function listProjectProposals(clientId: string, projectId: string): Promise<({
    employee: {
        email: string;
        id: string;
        name: string;
        profile: {
            district: string | null;
            education: Prisma.JsonValue;
            experience: Prisma.JsonValue;
            headline: string | null;
            profileCompleted: boolean;
            skills: string[];
        } | null;
        resumes: {
            fileUrl: string;
            id: string;
            isDefault: boolean;
            title: string;
        }[];
    };
} & {
    id: string;
    projectId: string;
    employeeId: string;
    coverLetter: string;
    proposedBudget: Prisma.Decimal;
    deliveryDays: number;
    status: import(".prisma/client").$Enums.ProposalStatus;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function decideProposal(clientId: string, projectId: string, proposalId: string, input: UpdateProposalInput): Promise<{
    employee: {
        email: string;
        id: string;
        name: string;
        profile: {
            district: string | null;
            education: Prisma.JsonValue;
            experience: Prisma.JsonValue;
            headline: string | null;
            profileCompleted: boolean;
            skills: string[];
        } | null;
        resumes: {
            fileUrl: string;
            id: string;
            isDefault: boolean;
            title: string;
        }[];
    };
} & {
    id: string;
    projectId: string;
    employeeId: string;
    coverLetter: string;
    proposedBudget: Prisma.Decimal;
    deliveryDays: number;
    status: import(".prisma/client").$Enums.ProposalStatus;
    createdAt: Date;
    updatedAt: Date;
}>;
