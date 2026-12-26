import type { Request, Response } from "express";

import { getUserId } from "../../utils/request-input";
import * as messageService from "./message.service";

// ==========================================
// GET AUTHENTICATED USER CONVERSATIONS
// GET /api/v1/conversations
// ==========================================

export async function list(req: Request, res: Response) {
  const userId = getUserId(req);

  const conversations = await messageService.getConversations(userId);

  return res.status(200).json({
    success: true,
    message: "Conversations fetched successfully",
    data: conversations,
  });
}
