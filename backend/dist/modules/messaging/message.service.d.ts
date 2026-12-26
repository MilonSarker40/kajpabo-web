export declare function getConversations(userId: string): Promise<({
    messages: {
        id: string;
        conversationId: string;
        senderId: string;
        body: string;
        readAt: Date | null;
        createdAt: Date;
    }[];
    participants: ({
        user: {
            id: string;
            name: string;
        };
    } & {
        id: string;
        conversationId: string;
        userId: string;
        joinedAt: Date;
    })[];
} & {
    id: string;
    hireRequestId: string | null;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function getMessages(userId: string, conversationId: string, page?: number, limit?: number): Promise<{
    items: ({
        sender: {
            id: string;
            name: string;
        };
    } & {
        id: string;
        conversationId: string;
        senderId: string;
        body: string;
        readAt: Date | null;
        createdAt: Date;
    })[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}>;
export declare function sendMessage(userId: string, conversationId: string, body: string): Promise<{
    id: string;
    conversationId: string;
    senderId: string;
    body: string;
    readAt: Date | null;
    createdAt: Date;
}>;
export declare function markMessagesRead(userId: string, conversationId: string): Promise<{
    updatedCount: number;
}>;
