// ==========================================
// CONVERSATION USER
// ==========================================

export interface ConversationUser {
  id: string;
  name: string;
  avatarUrl?: string | null;
  email?: string;
  role?: "ADMIN" | "CLIENT" | "EMPLOYEE";
  profile?: {
    headline?: string | null;
  } | null;
}

// ==========================================
// MESSAGE
// ==========================================

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  sender?: ConversationUser;
}

// ==========================================
// CONVERSATION PARTICIPANT
// ==========================================

export interface ConversationParticipant {
  id: string;
  userId: string;
  conversationId: string;
  user: ConversationUser;
}

// ==========================================
// CONVERSATION
// ==========================================

export interface Conversation {
  id: string;
  hireRequestId?: string | null;
  createdAt: string;
  updatedAt: string;
  participants: ConversationParticipant[];
  lastMessage?: Message | null;
  unreadCount?: number;
}

// ==========================================
// PAGINATION
// ==========================================

export interface MessagePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ==========================================
// MESSAGE LIST RESPONSE
// ==========================================

export interface MessageListResponse {
  items: Message[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;

  // Kept for existing component compatibility.
  pagination?: MessagePagination;
}

// ==========================================
// SEND MESSAGE PAYLOAD
// ==========================================

export interface SendMessagePayload {
  body: string;
}

// ==========================================
// MARK MESSAGES AS READ RESPONSE
// ==========================================

export interface MarkMessagesReadResponse {
  updatedCount: number;
}

// ==========================================
// SOCKET: MESSAGE READ EVENT
// ==========================================

export interface MessageReadEvent {
  conversationId: string;
  readerId: string;
}

// ==========================================
// SOCKET: TYPING EVENT
// ==========================================

export interface TypingEvent {
  conversationId: string;
  userId: string;
}

// ==========================================
// SOCKET: ERROR EVENT
// ==========================================

export interface MessagingSocketError {
  message: string;
}

// ==========================================
// GENERIC API RESPONSE
// ==========================================

export interface MessagingApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
