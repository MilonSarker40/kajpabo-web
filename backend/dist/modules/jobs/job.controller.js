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
exports.listJobs = listJobs;
exports.getJob = getJob;
exports.createJob = createJob;
exports.updateJob = updateJob;
exports.submitJob = submitJob;
exports.closeJob = closeJob;
exports.listMine = listMine;
const api_error_1 = require("../../utils/api-error");
const job_validation_1 = require("./job.validation");
const jobService = __importStar(require("./job.service"));
// ==========================================
// GET AUTHENTICATED CLIENT
// ==========================================
function getClient(req) {
    const authReq = req;
    if (!authReq.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    if (authReq.user.role !== "CLIENT") {
        throw new api_error_1.ApiError(403, "Only clients can manage jobs");
    }
    return authReq.user;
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
// LIST PUBLISHED JOBS
// GET /api/v1/jobs
// ==========================================
async function listJobs(req, res) {
    const query = job_validation_1.jobSearchSchema.parse(req.query);
    const result = await jobService.listPublishedJobs(query);
    return res.status(200).json({
        success: true,
        message: "Jobs fetched successfully",
        data: result,
    });
}
// ==========================================
// GET SINGLE PUBLISHED JOB
// GET /api/v1/jobs/:id
// ==========================================
async function getJob(req, res) {
    const job = await jobService.getPublishedJob(getParam(req, "id"));
    return res.status(200).json({
        success: true,
        message: "Job fetched successfully",
        data: job,
    });
}
// ==========================================
// CREATE JOB
// POST /api/v1/jobs
// CLIENT ONLY
// ==========================================
async function createJob(req, res) {
    const client = getClient(req);
    const input = job_validation_1.createJobSchema.parse(req.body);
    const job = await jobService.createJob(client.id, input);
    return res.status(201).json({
        success: true,
        message: "Job created as draft",
        data: job,
    });
}
// ==========================================
// UPDATE JOB
// PATCH /api/v1/jobs/:id
// CLIENT ONLY
// ==========================================
async function updateJob(req, res) {
    const client = getClient(req);
    const input = job_validation_1.updateJobSchema.parse(req.body);
    const job = await jobService.updateJob(getParam(req, "id"), client.id, input);
    return res.status(200).json({
        success: true,
        message: "Job updated successfully",
        data: job,
    });
}
// ==========================================
// SUBMIT JOB FOR ADMIN REVIEW
// POST /api/v1/jobs/:id/submit
// CLIENT ONLY
// ==========================================
async function submitJob(req, res) {
    const client = getClient(req);
    const job = await jobService.submitJob(getParam(req, "id"), client.id);
    return res.status(200).json({
        success: true,
        message: "Job submitted for admin review",
        data: job,
    });
}
// ==========================================
// CLOSE JOB
// POST /api/v1/jobs/:id/close
// CLIENT ONLY
// ==========================================
async function closeJob(req, res) {
    const client = getClient(req);
    const job = await jobService.closeJob(getParam(req, "id"), client.id);
    return res.status(200).json({
        success: true,
        message: "Job closed successfully",
        data: job,
    });
}
// ==========================================
// LIST CLIENT'S JOBS
// GET /api/v1/jobs/mine/list
// CLIENT ONLY
// ==========================================
async function listMine(req, res) {
    const client = getClient(req);
    const jobs = await jobService.listMyJobs(client.id);
    return res.status(200).json({
        success: true,
        message: "Your jobs fetched successfully",
        data: jobs,
    });
}
//# sourceMappingURL=job.controller.js.map