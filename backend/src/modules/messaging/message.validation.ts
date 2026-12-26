import { z } from "zod";

// ==========================================
// MESSAGE CONFIGURATION
// ==========================================
export const MAX_MESSAGE_LENGTH = 5000;
export const MAX_CONVERSATION_ID_LENGTH = 128;

// ==========================================
// CONVERSATION ID VALIDATION
// ==========================================

export const conversationIdSchema = z
  .string()
  .trim()
  .min(1, "Conversation ID is required")
  .max(MAX_CONVERSATION_ID_LENGTH, "Invalid conversation ID")
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid conversation ID");

// ==========================================
// SEND MESSAGE VALIDATION
// ==========================================

export const sendMessageSchema = z
  .object({
    body: z
      .string()
      .trim()
      .min(1, "Message cannot be empty")
      .max(
        MAX_MESSAGE_LENGTH,
        `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`,
      ),
  })
  .strict();

// ==========================================
// TYPESCRIPT TYPES
// ==========================================
export type ConversationId = z.infer<typeof conversationIdSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
