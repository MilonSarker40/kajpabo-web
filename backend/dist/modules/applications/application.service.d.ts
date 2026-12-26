import { Prisma } from "@prisma/client";
import type { CreateApplicationInput, UpdateApplicationStatusInput } from "./application.validation";
export declare function createApplication(employeeId: string, input: CreateApplicationInput): Promise<{
    job: {
        client: {
            id: string;
            name: string;
        };
        id: string;
        slug: string;
        title: string;
    };
} & {
    id: string;
    jobId: string;
    employeeId: string;
    coverLetter: string | null;
    resumeUrl: string | null;
    status: import(".prisma/client").$Enums.ApplicationStatus;
    clientNote: string | null;
    appliedAt: Date;
    updatedAt: Date;
}>;
export declare function listMyApplications(employeeId: string): Promise<({
    job: {
        client: {
            id: string;
            name: string;
        };
        district: string | null;
        employmentType: import(".prisma/client").$Enums.EmploymentType;
        id: string;
        slug: string;
        status: import(".prisma/client").$Enums.JobStatus;
        title: string;
    };
} & {
    id: string;
    jobId: string;
    employeeId: string;
    coverLetter: string | null;
    resumeUrl: string | null;
    status: import(".prisma/client").$Enums.ApplicationStatus;
    clientNote: string | null;
    appliedAt: Date;
    updatedAt: Date;
})[]>;
export declare function listApplicationsForEmployer(clientId: string, jobId: string): Promise<({
    employee: {
        email: string;
        id: string;
        name: string;
        phone: string;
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
    jobId: string;
    employeeId: string;
    coverLetter: string | null;
    resumeUrl: string | null;
    status: import(".prisma/client").$Enums.ApplicationStatus;
    clientNote: string | null;
    appliedAt: Date;
    updatedAt: Date;
})[]>;
export declare function updateApplicationStatus(clientId: string, applicationId: string, input: UpdateApplicationStatusInput): Promise<{
    employee: {
        id: string;
        name: string;
    };
    job: {
        id: string;
        title: string;
    };
} & {
    id: string;
    jobId: string;
    employeeId: string;
    coverLetter: string | null;
    resumeUrl: string | null;
    status: import(".prisma/client").$Enums.ApplicationStatus;
    clientNote: string | null;
    appliedAt: Date;
    updatedAt: Date;
}>;
export declare function withdrawApplication(employeeId: string, applicationId: string): Promise<{
    id: string;
    jobId: string;
    employeeId: string;
    coverLetter: string | null;
    resumeUrl: string | null;
    status: import(".prisma/client").$Enums.ApplicationStatus;
    clientNote: string | null;
    appliedAt: Date;
    updatedAt: Date;
}>;
