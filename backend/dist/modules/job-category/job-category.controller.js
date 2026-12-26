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
exports.getActiveCategories = getActiveCategories;
exports.getAllCategories = getAllCategories;
exports.createCategory = createCategory;
exports.updateCategory = updateCategory;
exports.deleteCategory = deleteCategory;
const api_error_1 = require("../../utils/api-error");
const job_category_validation_1 = require("./job-category.validation");
const categoryService = __importStar(require("./job-category.service"));
// ==========================================
// ADMIN CHECK
// ==========================================
function getAdmin(req) {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    if (req.user.role !== "ADMIN") {
        throw new api_error_1.ApiError(403, "Only admins can manage categories");
    }
    return req.user;
}
// ==========================================
// GET ROUTE PARAMETER
// ==========================================
function getParam(req, key) {
    const value = req.params[key];
    if (typeof value === "string" && value.trim()) {
        return value;
    }
    if (Array.isArray(value) && typeof value[0] === "string") {
        return value[0];
    }
    throw new api_error_1.ApiError(400, `Invalid route parameter: ${key}`);
}
// ==========================================
// GET ACTIVE CATEGORIES
// PUBLIC
// ==========================================
async function getActiveCategories(_req, res) {
    const categories = await categoryService.getActiveCategories();
    return res.status(200).json({
        success: true,
        message: "Categories fetched successfully",
        data: categories,
    });
}
// ==========================================
// GET ALL CATEGORIES
// ADMIN
// ==========================================
async function getAllCategories(req, res) {
    getAdmin(req);
    const categories = await categoryService.getAllCategories();
    return res.status(200).json({
        success: true,
        message: "Categories fetched successfully",
        data: categories,
    });
}
// ==========================================
// CREATE CATEGORY
// ADMIN
// ==========================================
async function createCategory(req, res) {
    getAdmin(req);
    const input = job_category_validation_1.createJobCategorySchema.parse(req.body);
    const category = await categoryService.createCategory(input);
    return res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: category,
    });
}
// ==========================================
// UPDATE CATEGORY
// ADMIN
// ==========================================
async function updateCategory(req, res) {
    getAdmin(req);
    const input = job_category_validation_1.updateJobCategorySchema.parse(req.body);
    const category = await categoryService.updateCategory(getParam(req, "id"), input);
    return res.status(200).json({
        success: true,
        message: "Category updated successfully",
        data: category,
    });
}
// ==========================================
// DELETE CATEGORY
// SOFT DELETE
// ==========================================
async function deleteCategory(req, res) {
    getAdmin(req);
    const category = await categoryService.deleteCategory(getParam(req, "id"));
    return res.status(200).json({
        success: true,
        message: "Category deactivated successfully",
        data: category,
    });
}
//# sourceMappingURL=job-category.controller.js.map