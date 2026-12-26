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
exports.create = create;
exports.mine = mine;
exports.respond = respond;
exports.cancel = cancel;
const service = __importStar(require("./hire-request.service"));
const hire_request_validation_1 = require("./hire-request.validation");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// AUTHENTICATED USER
// ==========================================
function getUserId(req) {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    return req.user.id;
}
// ==========================================
// ROUTE PARAMETER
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
// CREATE HIRE REQUEST
// CLIENT ONLY
// ==========================================
async function create(req, res) {
    const input = hire_request_validation_1.createHireRequestSchema.parse(req.body);
    const result = await service.createHireRequest(getUserId(req), input);
    return res.status(201).json({
        success: true,
        message: "Hire request sent successfully",
        data: result,
    });
}
// ==========================================
// GET MY HIRE REQUESTS
// CLIENT / EMPLOYEE
// ==========================================
async function mine(req, res) {
    const result = await service.getMyHireRequests(getUserId(req));
    return res.status(200).json({
        success: true,
        message: "Hire requests fetched successfully",
        data: result,
    });
}
// ==========================================
// RESPOND TO HIRE REQUEST
// EMPLOYEE ONLY
// ==========================================
async function respond(req, res) {
    const input = hire_request_validation_1.respondHireRequestSchema.parse(req.body);
    const result = await service.respondToHireRequest(getUserId(req), getParam(req, "id"), input.decision);
    return res.status(200).json({
        success: true,
        message: "Hire request updated successfully",
        data: result,
    });
}
// ==========================================
// CANCEL HIRE REQUEST
// CLIENT ONLY
// ==========================================
async function cancel(req, res) {
    const result = await service.cancelHireRequest(getUserId(req), getParam(req, "id"));
    return res.status(200).json({
        success: true,
        ...result,
    });
}
//# sourceMappingURL=hire-request.controller.js.map