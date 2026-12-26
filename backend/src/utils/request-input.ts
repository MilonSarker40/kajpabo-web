import type { Request } from "express";
import { ApiError } from "./api-error";

// ==========================================
// PAGINATION CONFIGURATION
// ==========================================

const MAX_PAGE = 10_000;
const MAX_LIMIT = 50;

// ==========================================
// PAGINATION INTERFACE
// ==========================================

export interface PaginationInput {
  page: number;
  limit: number;
  skip: number;
}

// ==========================================
// GET AUTHENTICATED USER ID
// ==========================================

export function getUserId(req: Request): string {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

// ==========================================
// GET VALID ROUTE PARAMETER
// ==========================================

export function getParam(req: Request, key: string): string {
  const value = req.params[key];

  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 128 ||
    !/^[a-zA-Z0-9_-]+$/.test(value)
  ) {
    throw new ApiError(400, `Invalid route parameter: ${key}`);
  }

  return value;
}

// ==========================================
// PARSE POSITIVE INTEGER
// ==========================================

function parsePositiveInteger(
  value: unknown,
  fallback: number,
  field: string,
): number {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    throw new ApiError(400, `${field} must be a positive integer`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw new ApiError(400, `Invalid ${field} value`);
  }

  return parsed;
}

// ==========================================
// VALIDATE PAGINATION
// ==========================================

export function validatePagination(
  page: number,
  limit: number,
): PaginationInput {
  if (!Number.isSafeInteger(page) || page < 1 || page > MAX_PAGE) {
    throw new ApiError(400, `Page must be between 1 and ${MAX_PAGE}`);
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new ApiError(400, `Limit must be between 1 and ${MAX_LIMIT}`);
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

// ==========================================
// GET REQUEST PAGINATION
// ==========================================

export function getPagination(
  req: Request,
  defaultLimit = 20,
): PaginationInput {
  const page = parsePositiveInteger(req.query.page, 1, "Page");
  const limit = parsePositiveInteger(req.query.limit, defaultLimit, "Limit");
  return validatePagination(page, limit);
}
