import type { RegisterInput, LoginInput, RequestOtpInput, VerifyOtpInput } from "./auth.validation";
export declare function register(input: RegisterInput): Promise<{
    message: string;
    expiresInSeconds: number;
}>;
export declare function requestOtp(input: RequestOtpInput): Promise<{
    message: string;
    expiresInSeconds: number;
}>;
export declare function verifyOtp(input: VerifyOtpInput): Promise<{
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    user: {
        email: string;
        id: string;
        name: string;
        phone: string;
        role: import(".prisma/client").$Enums.UserRole;
    };
}>;
export declare function login(input: LoginInput): Promise<{
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    user: {
        id: string;
        name: string;
        email: string;
        phone: string;
        role: import(".prisma/client").$Enums.UserRole;
    };
}>;
export declare function refreshSession(rawToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
    tokenType: string;
}>;
export declare function logoutSession(rawToken: string): Promise<{
    message: string;
}>;
export declare function getCurrentUser(userId: string): Promise<{
    email: string;
    id: string;
    name: string;
    phone: string;
    phoneVerified: boolean;
    role: import(".prisma/client").$Enums.UserRole;
    status: import(".prisma/client").$Enums.UserStatus;
}>;
