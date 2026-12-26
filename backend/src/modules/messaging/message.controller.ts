import type { Request, Response } from "express";
import { getUserId, getParam, getPagination } from "../../utils/request-input";
import { conversationIdSchema, sendMessageSchema } from "./message.validation";
import * as messageService from "./message.service";

// ==========================================
// VALIDATE CONVERSATION ID
// ==========================================

function getConversationId(req: Request): string {
  return conversationIdSchema.parse(getParam(req, "id"));
}

// ==========================================
// GET CONVERSATION MESSAGES
// GET /api/v1/conversations/:id/messages
// ==========================================

export async function list(req: Request, res: Response) {
  const userId = getUserId(req);
  const conversationId = getConversationId(req);

  const { page, limit } = getPagination(req, 30);

  const result = await messageService.getMessages(
    userId,
    conversationId,
    page,
    limit,
  );

  return res.status(200).json({
    success: true,
    message: "Messages fetched successfully",
    data: result,
  });
}

// ==========================================
// SEND MESSAGE
// POST /api/v1/conversations/:id/messages
// ==========================================

export async function create(req: Request, res: Response) {
  const userId = getUserId(req);
  const conversationId = getConversationId(req);

  const { body } = sendMessageSchema.parse(req.body);

  const message = await messageService.sendMessage(
    userId,
    conversationId,
    body,
  );

  return res.status(201).json({
    success: true,
    message: "Message sent successfully",
    data: message,
  });
}

// ==========================================
// MARK CONVERSATION AS READ
// PATCH /api/v1/conversations/:id/read
// ==========================================

export async function read(req: Request, res: Response) {
  const userId = getUserId(req);
  const conversationId = getConversationId(req);

  const result = await messageService.markMessagesRead(userId, conversationId);

  return res.status(200).json({
    success: true,
    message: "Messages marked as read",
    data: result,
  });
}
