"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMyCompanyController = getMyCompanyController;
exports.createCompanyController = createCompanyController;
exports.updateCompanyController = updateCompanyController;
exports.uploadCompanyLogoController = uploadCompanyLogoController;
exports.deleteCompanyLogoController = deleteCompanyLogoController;
const company_validation_1 = require("./company.validation");
const companyService = __importStar(require("./company.service"));
/**
 * Get authenticated user ID.
 * Returns null and sends 401 if user is not authenticated.
 */
function getAuthenticatedUserId(req, res) {
    const userId = req.user?.id;
    if (!userId) {
        res.status(401).json({
            success: false,
            message: "Unauthorized. Please login first.",
        });
        return null;
    }
    return userId;
}
/**
 * GET MY COMPANY
 */
async function getMyCompanyController(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req, res);
        if (!userId)
            return;
        const company = await companyService.getMyCompany(userId);
        res.status(200).json({
            success: true,
            message: "Company profile fetched successfully",
            data: company,
        });
    }
    catch (error) {
        next(error);
    }
}
/**
 * CREATE COMPANY
 */
async function createCompanyController(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req, res);
        if (!userId)
            return;
        const parsed = company_validation_1.createCompanySchema.safeParse(req.body);
        if (!parsed.success) {
            // Remove uploaded file if validation fails
            if (req.file) {
                await companyService.removeUploadedLogo(req.file.filename);
            }
            res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: parsed.error.flatten(),
            });
            return;
        }
        const company = await companyService.createCompany(userId, parsed.data, req.file?.filename);
        res.status(201).json({
            success: true,
            message: "Company profile created successfully",
            data: company,
        });
    }
    catch (error) {
        // Avoid orphaned uploaded files
        if (req.file) {
            await companyService
                .removeUploadedLogo(req.file.filename)
                .catch(() => undefined);
        }
        next(error);
    }
}
/**
 * UPDATE COMPANY
 */
async function updateCompanyController(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req, res);
        if (!userId)
            return;
        const parsed = company_validation_1.updateCompanySchema.safeParse(req.body);
        if (!parsed.success) {
            res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: parsed.error.flatten(),
            });
            return;
        }
        const company = await companyService.updateCompany(userId, parsed.data);
        res.status(200).json({
            success: true,
            message: "Company profile updated successfully",
            data: company,
        });
    }
    catch (error) {
        next(error);
    }
}
/**
 * UPLOAD COMPANY LOGO
 */
async function uploadCompanyLogoController(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req, res);
        if (!userId)
            return;
        if (!req.file) {
            res.status(400).json({
                success: false,
                message: "Please select a company logo",
            });
            return;
        }
        const company = await companyService.uploadCompanyLogo(userId, req.file.filename);
        res.status(200).json({
            success: true,
            message: "Company logo uploaded successfully",
            data: company,
        });
    }
    catch (error) {
        if (req.file) {
            await companyService
                .removeUploadedLogo(req.file.filename)
                .catch(() => undefined);
        }
        next(error);
    }
}
/**
 * DELETE COMPANY LOGO
 */
async function deleteCompanyLogoController(req, res, next) {
    try {
        const userId = getAuthenticatedUserId(req, res);
        if (!userId)
            return;
        const company = await companyService.deleteCompanyLogo(userId);
        res.status(200).json({
            success: true,
            message: "Company logo deleted successfully",
            data: company,
        });
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=company.controller.js.map