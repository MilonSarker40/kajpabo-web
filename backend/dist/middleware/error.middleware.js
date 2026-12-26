"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
const api_error_1 = require("../utils/api-error");
const errorHandler = (error, _req, res, _next) => {
    // Zod validation error
    if (error instanceof zod_1.ZodError) {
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
    // Custom API error
    if (error instanceof api_error_1.ApiError) {
        res.status(error.statusCode).json({
            success: false,
            message: error.message,
        });
        return;
    }
    // Prisma known request errors
    if (error instanceof client_1.Prisma.PrismaClientKnownRequestError) {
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
    // Invalid JSON body
    if (error instanceof SyntaxError &&
        "status" in error &&
        error.status === 400) {
        res.status(400).json({
            success: false,
            message: "Invalid JSON request body",
        });
        return;
    }
    // Internal server error
    console.error("Unhandled application error:", error);
    res.status(500).json({
        success: false,
        message: "Internal server error",
    });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=error.middleware.js.map