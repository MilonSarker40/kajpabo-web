import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type {
  NotificationListResponse,
  NotificationApiResponse,
  NotificationActionResponse,
  MarkAllNotificationsReadResponse,
} from "./notification.types";

// ==========================================
// NOTIFICATION API
// ==========================================

export const notificationApi = {
  // ========================================
  // GET MY NOTIFICATIONS
  // GET /notifications
  // ========================================

  async getNotifications(
    page = 1,
    limit = 20,
  ): Promise<NotificationListResponse> {
    const response = await apiClient.get<
      NotificationApiResponse<NotificationListResponse>
    >(API_ENDPOINTS.NOTIFICATIONS.LIST, {
      params: {
        page,
        limit,
      },
    });

    return response.data.data;
  },

  // ========================================
  // MARK SINGLE NOTIFICATION AS READ
  // PATCH /notifications/:id/read
  // ========================================

  async markAsRead(id: string): Promise<NotificationActionResponse> {
    const response = await apiClient.patch<NotificationActionResponse>(
      API_ENDPOINTS.NOTIFICATIONS.READ(id),
    );

    return response.data;
  },

  // ========================================
  // MARK ALL NOTIFICATIONS AS READ
  // PATCH /notifications/read-all
  // ========================================

  async markAllAsRead(): Promise<MarkAllNotificationsReadResponse> {
    const response = await apiClient.patch<MarkAllNotificationsReadResponse>(
      API_ENDPOINTS.NOTIFICATIONS.READ_ALL,
    );

    return response.data;
  },
};

export default notificationApi;
