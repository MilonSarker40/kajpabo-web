import type { CreateJobCategoryInput, UpdateJobCategoryInput } from "./job-category.validation";
export declare function getAllCategories(): Promise<{
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}[]>;
export declare function getActiveCategories(): Promise<{
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}[]>;
export declare function createCategory(input: CreateJobCategoryInput): Promise<{
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function updateCategory(id: string, input: UpdateJobCategoryInput): Promise<{
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function deleteCategory(id: string): Promise<{
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}>;
