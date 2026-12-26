// ==========================================
// NOTIFICATION TYPES
// ==========================================

export type NotificationType =
  | "NEW_MESSAGE"
  | "NEW_APPLICATION"
  | "APPLICATION_UPDATE"
  | "APPLICATION_ACCEPTED"
  | "APPLICATION_REJECTED"
  | "NEW_HIRE_REQUEST"
  | "HIRE_REQUEST_ACCEPTED"
  | "HIRE_REQUEST_REJECTED"
  | "HIRE_REQUEST"
  | "HIRE_ACCEPTED"
  | "HIRE_REJECTED"
  | "NEW_PROPOSAL"
  | "PROPOSAL_ACCEPTED"
  | "PROPOSAL_REJECTED"
  | "SYSTEM";

// ==========================================
// NOTIFICATION DATA
// ==========================================

export interface NotificationData {
  conversationId?: string;
  messageId?: string;

  applicationId?: string;
  jobId?: string;
  jobTitle?: string;

  hireRequestId?: string;

  projectId?: string;
  proposalId?: string;

  skillServiceId?: string;

  status?: string;

  [key: string]: unknown;
}

// ==========================================
// NOTIFICATION
// ==========================================

export interface Notification {
  id: string;
  userId: string;

  type: NotificationType | string;

  title: string;
  body: string;

  data?: NotificationData | null;

  readAt: string | null;
  createdAt: string;
}

// ==========================================
// PAGINATION
// ==========================================

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ==========================================
// NOTIFICATION LIST RESPONSE
// ==========================================

export interface NotificationListResponse extends NotificationPagination {
  items: Notification[];
  unreadCount: number;
}

// ==========================================
// GENERIC API RESPONSE
// ==========================================

export interface NotificationApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// ==========================================
// MARK AS READ RESPONSE
// ==========================================
export interface NotificationActionResponse {
  success: boolean;
  message: string;
}

// ==========================================
// MARK ALL AS READ RESPONSE
// ==========================================
export interface MarkAllNotificationsReadResponse extends NotificationActionResponse {
  count: number;
}

// ==========================================
// SOCKET: NOTIFICATION UPDATED
// ==========================================
export interface NotificationUpdatedEvent {
  userId: string;
}

// ==========================================
// NOTIFICATION FILTER
// ==========================================
export type NotificationFilter = "ALL" | "UNREAD" | "READ";

// ==========================================
// NOTIFICATION STORE STATE
// ==========================================

export interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  fetchNotifications: (page?: number) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  setNotifications: (items: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  clearNotifications: () => void;
  clearError: () => void;
}
