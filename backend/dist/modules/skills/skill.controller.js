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
exports.list = list;
exports.mine = mine;
exports.details = details;
exports.update = update;
exports.remove = remove;
const skillService = __importStar(require("./skill.service"));
const skill_validation_1 = require("./skill.validation");
const api_error_1 = require("../../utils/api-error");
// Get authenticated user ID
function getUserId(req) {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    return req.user.id;
}
// Safely get route parameter
function getParam(req, key) {
    const value = req.params[key];
    if (typeof value === "string") {
        return value;
    }
    if (Array.isArray(value) && typeof value[0] === "string") {
        return value[0];
    }
    throw new api_error_1.ApiError(400, `Invalid route parameter: ${key}`);
}
// Create skill service
async function create(req, res) {
    const input = skill_validation_1.createSkillSchema.parse(req.body);
    const result = await skillService.createSkill(getUserId(req), input);
    res.status(201).json({
        success: true,
        message: "Skill service created and submitted for review",
        data: result,
    });
}
// Get all approved skill services
async function list(req, res) {
    const query = skill_validation_1.skillQuerySchema.parse(req.query);
    const result = await skillService.getSkills(query.page, query.limit, query.q, query.category);
    res.status(200).json({
        success: true,
        data: result,
    });
}
// Get authenticated user's skill services
async function mine(req, res) {
    const result = await skillService.getMySkills(getUserId(req));
    res.status(200).json({
        success: true,
        data: result,
    });
}
// Get skill service details
async function details(req, res) {
    const skillId = getParam(req, "id");
    const result = await skillService.getSkillById(skillId);
    res.status(200).json({
        success: true,
        data: result,
    });
}
// Update skill service
async function update(req, res) {
    const input = skill_validation_1.updateSkillSchema.parse(req.body);
    const skillId = getParam(req, "id");
    const result = await skillService.updateSkill(getUserId(req), skillId, input);
    res.status(200).json({
        success: true,
        message: "Skill service updated",
        data: result,
    });
}
// Delete skill service
async function remove(req, res) {
    const skillId = getParam(req, "id");
    const result = await skillService.deleteSkill(getUserId(req), skillId);
    res.status(200).json({
        success: true,
        ...result,
    });
}
//# sourceMappingURL=skill.controller.js.map