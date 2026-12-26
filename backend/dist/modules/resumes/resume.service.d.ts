export declare const getResumeById: (userId: string, resumeId: string) => Promise<{
    id: string;
    userId: string;
    title: string;
    fileUrl: string;
    isDefault: boolean;
    createdAt: Date;
}>;
export declare const createResume: (userId: string, title: string, file: Express.Multer.File) => Promise<{
    id: string;
    userId: string;
    title: string;
    fileUrl: string;
    isDefault: boolean;
    createdAt: Date;
}>;
export declare const getMyResumes: (userId: string) => Promise<{
    id: string;
    userId: string;
    title: string;
    fileUrl: string;
    isDefault: boolean;
    createdAt: Date;
}[]>;
export declare const setDefaultResume: (userId: string, resumeId: string) => Promise<{
    id: string;
    userId: string;
    title: string;
    fileUrl: string;
    isDefault: boolean;
    createdAt: Date;
}>;
export declare const deleteResume: (userId: string, resumeId: string) => Promise<{
    id: string;
    message: string;
}>;
