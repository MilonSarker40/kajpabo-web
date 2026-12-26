"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllCategories = getAllCategories;
exports.getActiveCategories = getActiveCategories;
exports.createCategory = createCategory;
exports.updateCategory = updateCategory;
exports.deleteCategory = deleteCategory;
const node_crypto_1 = require("node:crypto");
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// GENERATE SLUG
// ==========================================
function makeSlug(name) {
    const base = name
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80);
    return `${base || "category"}-${(0, node_crypto_1.randomUUID)().slice(0, 8)}`;
}
// ==========================================
// GET ALL CATEGORIES
// ADMIN
// ==========================================
async function getAllCategories() {
    return prisma_1.prisma.jobCategory.findMany({
        orderBy: {
            name: "asc",
        },
    });
}
// ==========================================
// GET ACTIVE CATEGORIES
// PUBLIC
// ==========================================
async function getActiveCategories() {
    return prisma_1.prisma.jobCategory.findMany({
        where: {
            isActive: true,
        },
        orderBy: {
            name: "asc",
        },
    });
}
// ==========================================
// CREATE CATEGORY
// ADMIN
// ==========================================
async function createCategory(input) {
    const name = input.name.trim();
    const existing = await prisma_1.prisma.jobCategory.findFirst({
        where: {
            name: {
                equals: name,
                mode: "insensitive",
            },
        },
    });
    if (existing) {
        throw new api_error_1.ApiError(409, "Category already exists");
    }
    return prisma_1.prisma.jobCategory.create({
        data: {
            name,
            slug: makeSlug(name),
            isActive: true,
        },
    });
}
// ==========================================
// UPDATE CATEGORY
// ADMIN
// ==========================================
async function updateCategory(id, input) {
    const category = await prisma_1.prisma.jobCategory.findUnique({
        where: { id },
    });
    if (!category) {
        throw new api_error_1.ApiError(404, "Category not found");
    }
    if (input.name !== undefined) {
        const name = input.name.trim();
        const existing = await prisma_1.prisma.jobCategory.findFirst({
            where: {
                id: { not: id },
                name: {
                    equals: name,
                    mode: "insensitive",
                },
            },
        });
        if (existing) {
            throw new api_error_1.ApiError(409, "Category name already exists");
        }
    }
    return prisma_1.prisma.jobCategory.update({
        where: { id },
        data: {
            ...(input.name !== undefined && {
                name: input.name.trim(),
                slug: makeSlug(input.name.trim()),
            }),
            ...(input.isActive !== undefined && {
                isActive: input.isActive,
            }),
        },
    });
}
// ==========================================
// DELETE CATEGORY
// SOFT DELETE
// ==========================================
async function deleteCategory(id) {
    const category = await prisma_1.prisma.jobCategory.findUnique({
        where: { id },
    });
    if (!category) {
        throw new api_error_1.ApiError(404, "Category not found");
    }
    return prisma_1.prisma.jobCategory.update({
        where: { id },
        data: {
            isActive: false,
        },
    });
}
//# sourceMappingURL=job-category.service.js.map