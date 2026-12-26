export declare function getNotifications(userId: string, page?: number, limit?: number): Promise<{
    items: {
        id: string;
        userId: string;
        type: import(".prisma/client").$Enums.NotificationType;
        title: string;
        body: string;
        data: import("@prisma/client/runtime/library").JsonValue | null;
        readAt: Date | null;
        createdAt: Date;
    }[];
    total: number;
    unreadCount: number;
    page: number;
    limit: number;
    totalPages: number;
}>;
export declare function markAsRead(userId: string, id: string): Promise<{
    message: string;
}>;
export declare function markAllAsRead(userId: string): Promise<{
    message: string;
    count: number;
}>;
