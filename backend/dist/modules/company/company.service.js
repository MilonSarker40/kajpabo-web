"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeUploadedLogo = removeUploadedLogo;
exports.getMyCompany = getMyCompany;
exports.createCompany = createCompany;
exports.updateCompany = updateCompany;
exports.uploadCompanyLogo = uploadCompanyLogo;
exports.deleteCompanyLogo = deleteCompanyLogo;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// HELPERS
// ==========================================
function makeSlug(value) {
    const slug = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    return slug || "company";
}
/**
 * Validate uploaded filename and generate public logo URL.
 */
function createLogoUrl(filename) {
    const safeFilename = path_1.default.basename(filename);
    if (!filename ||
        safeFilename !== filename ||
        safeFilename === "." ||
        safeFilename === "..") {
        throw new api_error_1.ApiError(400, "Invalid company logo filename");
    }
    return `/uploads/company-logos/${safeFilename}`;
}
/**
 * Get absolute path of a company logo.
 * Only accepts URLs from the company-logos upload directory.
 */
function getLogoPath(logoUrl) {
    const prefix = "/uploads/company-logos/";
    if (!logoUrl.startsWith(prefix)) {
        return null;
    }
    const filename = logoUrl.slice(prefix.length);
    if (!filename ||
        filename !== path_1.default.basename(filename) ||
        filename === "." ||
        filename === "..") {
        return null;
    }
    return path_1.default.join(process.cwd(), "uploads", "company-logos", filename);
}
/**
 * Delete an existing logo file.
 */
async function deleteLogoFile(logoUrl) {
    if (!logoUrl)
        return;
    const filePath = getLogoPath(logoUrl);
    if (!filePath)
        return;
    try {
        await promises_1.default.unlink(filePath);
    }
    catch (error) {
        const fileError = error;
        if (fileError.code !== "ENOENT") {
            throw error;
        }
    }
}
/**
 * Remove a newly uploaded logo if database operation fails.
 */
async function removeUploadedLogo(filename) {
    const safeFilename = path_1.default.basename(filename);
    if (!filename ||
        safeFilename !== filename ||
        safeFilename === "." ||
        safeFilename === "..") {
        return;
    }
    const filePath = path_1.default.join(process.cwd(), "uploads", "company-logos", safeFilename);
    try {
        await promises_1.default.unlink(filePath);
    }
    catch (error) {
        const fileError = error;
        if (fileError.code !== "ENOENT") {
            throw error;
        }
    }
}
// ==========================================
// GET MY COMPANY
// ==========================================
async function getMyCompany(userId) {
    return prisma_1.prisma.company.findUnique({
        where: {
            userId,
        },
        select: {
            id: true,
            userId: true,
            name: true,
            slug: true,
            description: true,
            website: true,
            logoUrl: true,
            industry: true,
            size: true,
            address: true,
            district: true,
            verified: true,
            createdAt: true,
            updatedAt: true,
        },
    });
}
// ==========================================
// CREATE COMPANY
// ==========================================
async function createCompany(userId, data, logoFilename) {
    const existingCompany = await prisma_1.prisma.company.findUnique({
        where: {
            userId,
        },
    });
    if (existingCompany) {
        throw new api_error_1.ApiError(409, "Company profile already exists");
    }
    const slug = `${makeSlug(data.name)}-${crypto_1.default.randomUUID().slice(0, 8)}`;
    const logoUrl = logoFilename ? createLogoUrl(logoFilename) : null;
    try {
        return await prisma_1.prisma.company.create({
            data: {
                userId,
                name: data.name,
                slug,
                description: data.description || null,
                website: data.website || null,
                industry: data.industry || null,
                size: data.size || null,
                address: data.address || null,
                district: data.district || null,
                logoUrl,
            },
        });
    }
    catch (error) {
        // Handle concurrent duplicate company creation.
        if (typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2002") {
            throw new api_error_1.ApiError(409, "Company profile already exists");
        }
        throw error;
    }
}
// ==========================================
// UPDATE COMPANY
// ==========================================
async function updateCompany(userId, data) {
    const existingCompany = await prisma_1.prisma.company.findUnique({
        where: {
            userId,
        },
    });
    if (!existingCompany) {
        throw new api_error_1.ApiError(404, "Company profile not found");
    }
    return prisma_1.prisma.company.update({
        where: {
            userId,
        },
        data: {
            ...data,
            description: data.description === "" ? null : data.description,
            website: data.website === "" ? null : data.website,
            industry: data.industry === "" ? null : data.industry,
            size: data.size === "" ? null : data.size,
            address: data.address === "" ? null : data.address,
            district: data.district === "" ? null : data.district,
        },
    });
}
// ==========================================
// UPLOAD / REPLACE COMPANY LOGO
// ==========================================
async function uploadCompanyLogo(userId, filename) {
    const company = await prisma_1.prisma.company.findUnique({
        where: {
            userId,
        },
    });
    if (!company) {
        throw new api_error_1.ApiError(404, "Company profile not found");
    }
    const newLogoUrl = createLogoUrl(filename);
    // Update database first.
    const updatedCompany = await prisma_1.prisma.company.update({
        where: {
            userId,
        },
        data: {
            logoUrl: newLogoUrl,
        },
    });
    // Delete old logo only after successful database update.
    if (company.logoUrl && company.logoUrl !== newLogoUrl) {
        await deleteLogoFile(company.logoUrl).catch(() => undefined);
    }
    return updatedCompany;
}
// ==========================================
// DELETE COMPANY LOGO
// ==========================================
async function deleteCompanyLogo(userId) {
    const company = await prisma_1.prisma.company.findUnique({
        where: {
            userId,
        },
    });
    if (!company) {
        throw new api_error_1.ApiError(404, "Company profile not found");
    }
    if (!company.logoUrl) {
        throw new api_error_1.ApiError(404, "Company logo not found");
    }
    const oldLogoUrl = company.logoUrl;
    // Remove logo URL from database first.
    const updatedCompany = await prisma_1.prisma.company.update({
        where: {
            userId,
        },
        data: {
            logoUrl: null,
        },
    });
    // Remove physical file after successful database update.
    await deleteLogoFile(oldLogoUrl).catch(() => undefined);
    return updatedCompany;
}
//# sourceMappingURL=company.service.js.map