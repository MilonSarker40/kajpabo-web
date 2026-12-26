import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type {
  Conversation,
  Message,
  SendMessagePayload,
  MessageListResponse,
  MarkMessagesReadResponse,
  MessagingApiResponse,
} from "./messaging.types";

// ==========================================
// MESSAGING API
// ==========================================

export const messagingApi = {
  // ========================================
  // GET MY CONVERSATIONS
  // GET /conversations
  // ========================================

  async getConversations(): Promise<Conversation[]> {
    const response = await apiClient.get<MessagingApiResponse<Conversation[]>>(
      API_ENDPOINTS.CONVERSATIONS.LIST,
    );

    return response.data.data;
  },

  // ========================================
  // GET CONVERSATION MESSAGES
  // GET /conversations/:id/messages
  // ========================================

  async getMessages(
    conversationId: string,
    page = 1,
    limit = 30,
  ): Promise<MessageListResponse> {
    const response = await apiClient.get<
      MessagingApiResponse<MessageListResponse>
    >(API_ENDPOINTS.CONVERSATIONS.MESSAGES(conversationId), {
      params: {
        page,
        limit,
      },
    });

    return response.data.data;
  },

  // ========================================
  // SEND MESSAGE
  // POST /conversations/:id/messages
  // ========================================

  async sendMessage(
    conversationId: string,
    payload: SendMessagePayload,
  ): Promise<Message> {
    const response = await apiClient.post<MessagingApiResponse<Message>>(
      API_ENDPOINTS.CONVERSATIONS.SEND_MESSAGE(conversationId),
      payload,
    );

    return response.data.data;
  },

  // ========================================
  // MARK CONVERSATION AS READ
  // PATCH /conversations/:id/read
  // ========================================

  async markAsRead(
    conversationId: string,
  ): Promise<MessagingApiResponse<MarkMessagesReadResponse>> {
    const response = await apiClient.patch<
      MessagingApiResponse<MarkMessagesReadResponse>
    >(API_ENDPOINTS.CONVERSATIONS.MARK_READ(conversationId));

    return response.data;
  },
};

export default messagingApi;
