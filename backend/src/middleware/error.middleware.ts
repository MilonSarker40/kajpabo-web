import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import multer from "multer";

import { ApiError } from "../utils/api-error";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // ==========================================
  // MULTER UPLOAD ERRORS
  // ==========================================

  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case "LIMIT_FILE_SIZE":
        res.status(413).json({
          success: false,
          message: "Uploaded file is too large",
        });
        return;

      case "LIMIT_FILE_COUNT":
      case "LIMIT_UNEXPECTED_FILE":
      case "LIMIT_PART_COUNT":
      case "LIMIT_FIELD_COUNT":
      case "LIMIT_FIELD_KEY":
      case "LIMIT_FIELD_VALUE":
        res.status(400).json({
          success: false,
          message: "Invalid file upload request",
        });
        return;

      default:
        res.status(400).json({
          success: false,
          message: "File upload failed",
        });
        return;
    }
  }

  // ==========================================
  // ZOD VALIDATION ERROR
  // ==========================================

  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  // ==========================================
  // CUSTOM API ERROR
  // ==========================================

  if (error instanceof ApiError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  // ==========================================
  // PRISMA KNOWN REQUEST ERRORS
  // ==========================================

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        res.status(409).json({
          success: false,
          message: "A record with this value already exists",
        });
        return;

      case "P2025":
        res.status(404).json({
          success: false,
          message: "Requested record was not found",
        });
        return;

      case "P2003":
        res.status(409).json({
          success: false,
          message: "Related record constraint failed",
        });
        return;

      default:
        break;
    }
  }

  // ==========================================
  // INVALID JSON BODY
  // ==========================================

  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON request body",
    });
    return;
  }

  // ==========================================
  // INTERNAL SERVER ERROR
  // ==========================================

  console.error("Unhandled application error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
