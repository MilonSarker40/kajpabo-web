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
exports.dashboard = dashboard;
exports.pendingJobs = pendingJobs;
exports.reviewJob = reviewJob;
exports.pendingProjects = pendingProjects;
exports.reviewProject = reviewProject;
exports.users = users;
exports.updateUserStatus = updateUserStatus;
exports.reports = reports;
exports.reviewReport = reviewReport;
exports.auditLogs = auditLogs;
const api_error_1 = require("../../utils/api-error");
const adminService = __importStar(require("./admin.service"));
const admin_validation_1 = require("./admin.validation");
function getAdminId(req) {
    if (!req.user?.id || req.user.role !== "ADMIN") {
        throw new api_error_1.ApiError(403, "Admin access required");
    }
    return req.user.id;
}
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
function getIp(req) {
    return req.ip;
}
async function dashboard(_req, res) {
    const data = await adminService.getDashboardStats();
    return res.status(200).json({
        success: true,
        message: "Admin dashboard statistics fetched",
        data,
    });
}
async function pendingJobs(_req, res) {
    const data = await adminService.listPendingJobs();
    return res.status(200).json({
        success: true,
        message: "Pending jobs fetched",
        data,
    });
}
async function reviewJob(req, res) {
    const adminId = getAdminId(req);
    const jobId = getParam(req, "id");
    const input = admin_validation_1.reviewSchema.parse(req.body);
    const data = await adminService.reviewJob(adminId, jobId, input, getIp(req));
    return res.status(200).json({
        success: true,
        message: input.decision === "APPROVE"
            ? "Job approved successfully"
            : "Job rejected successfully",
        data,
    });
}
async function pendingProjects(_req, res) {
    const data = await adminService.listPendingProjects();
    return res.status(200).json({
        success: true,
        message: "Pending projects fetched",
        data,
    });
}
async function reviewProject(req, res) {
    const adminId = getAdminId(req);
    const projectId = getParam(req, "id");
    const input = admin_validation_1.reviewSchema.parse(req.body);
    const data = await adminService.reviewProject(adminId, projectId, input, getIp(req));
    return res.status(200).json({
        success: true,
        message: input.decision === "APPROVE"
            ? "Project approved successfully"
            : "Project rejected successfully",
        data,
    });
}
async function users(req, res) {
    const query = admin_validation_1.userListSchema.parse(req.query);
    const data = await adminService.listUsers(query);
    return res.status(200).json({
        success: true,
        message: "Users fetched",
        data,
    });
}
async function updateUserStatus(req, res) {
    const adminId = getAdminId(req);
    const userId = getParam(req, "id");
    const input = admin_validation_1.updateUserStatusSchema.parse(req.body);
    const data = await adminService.updateUserStatus(adminId, userId, input, getIp(req));
    return res.status(200).json({
        success: true,
        message: "User status updated successfully",
        data,
    });
}
async function reports(req, res) {
    const query = admin_validation_1.reportListSchema.parse(req.query);
    const data = await adminService.listReports(query);
    return res.status(200).json({
        success: true,
        message: "Reports fetched",
        data,
    });
}
async function reviewReport(req, res) {
    const adminId = getAdminId(req);
    const reportId = getParam(req, "id");
    const input = admin_validation_1.reviewReportSchema.parse(req.body);
    const data = await adminService.reviewReport(adminId, reportId, input, getIp(req));
    return res.status(200).json({
        success: true,
        message: "Report reviewed successfully",
        data,
    });
}
async function auditLogs(req, res) {
    const query = admin_validation_1.auditLogSchema.parse(req.query);
    const data = await adminService.listAuditLogs(query);
    return res.status(200).json({
        success: true,
        message: "Audit logs fetched",
        data,
    });
}
//# sourceMappingURL=admin.controller.js.map