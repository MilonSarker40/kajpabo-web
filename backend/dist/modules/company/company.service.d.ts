import type { CreateCompanyInput, UpdateCompanyInput } from "./company.validation";
/**
 * Remove a newly uploaded logo if database operation fails.
 */
export declare function removeUploadedLogo(filename: string): Promise<void>;
export declare function getMyCompany(userId: string): Promise<{
    address: string | null;
    createdAt: Date;
    description: string | null;
    district: string | null;
    id: string;
    industry: string | null;
    logoUrl: string | null;
    name: string;
    size: string | null;
    slug: string;
    updatedAt: Date;
    userId: string;
    verified: boolean;
    website: string | null;
} | null>;
export declare function createCompany(userId: string, data: CreateCompanyInput, logoFilename?: string): Promise<{
    id: string;
    userId: string;
    name: string;
    slug: string;
    description: string | null;
    website: string | null;
    logoUrl: string | null;
    industry: string | null;
    size: string | null;
    address: string | null;
    district: string | null;
    verified: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function updateCompany(userId: string, data: UpdateCompanyInput): Promise<{
    id: string;
    userId: string;
    name: string;
    slug: string;
    description: string | null;
    website: string | null;
    logoUrl: string | null;
    industry: string | null;
    size: string | null;
    address: string | null;
    district: string | null;
    verified: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function uploadCompanyLogo(userId: string, filename: string): Promise<{
    id: string;
    userId: string;
    name: string;
    slug: string;
    description: string | null;
    website: string | null;
    logoUrl: string | null;
    industry: string | null;
    size: string | null;
    address: string | null;
    district: string | null;
    verified: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function deleteCompanyLogo(userId: string): Promise<{
    id: string;
    userId: string;
    name: string;
    slug: string;
    description: string | null;
    website: string | null;
    logoUrl: string | null;
    industry: string | null;
    size: string | null;
    address: string | null;
    district: string | null;
    verified: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
