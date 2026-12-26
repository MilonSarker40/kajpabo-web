import type { Request, Response } from "express";

import { getUserId, getParam, getPagination } from "../../utils/request-input";

import * as notificationService from "./notification.service";

// ==========================================
// GET MY NOTIFICATIONS
// GET /api/v1/notifications
// ==========================================

export async function list(req: Request, res: Response) {
  const userId = getUserId(req);

  const { page, limit } = getPagination(req, 20);

  const result = await notificationService.getNotifications(
    userId,
    page,
    limit,
  );

  return res.status(200).json({
    success: true,
    message: "Notifications fetched successfully",
    data: result,
  });
}

// ==========================================
// MARK SINGLE NOTIFICATION AS READ
// PATCH /api/v1/notifications/:id/read
// ==========================================

export async function read(req: Request, res: Response) {
  const userId = getUserId(req);
  const notificationId = getParam(req, "id");

  const result = await notificationService.markAsRead(userId, notificationId);

  return res.status(200).json({
    success: true,
    ...result,
  });
}

// ==========================================
// MARK ALL NOTIFICATIONS AS READ
// PATCH /api/v1/notifications/read-all
// ==========================================

export async function readAll(req: Request, res: Response) {
  const userId = getUserId(req);

  const result = await notificationService.markAllAsRead(userId);

  return res.status(200).json({
    success: true,
    ...result,
  });
}
