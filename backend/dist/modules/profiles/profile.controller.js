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
exports.getMe = getMe;
exports.updateMe = updateMe;
exports.updateProgress = updateProgress;
exports.getPublic = getPublic;
const profile_validation_1 = require("./profile.validation");
const profileService = __importStar(require("./profile.service"));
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
// Get logged-in user's profile
async function getMe(req, res) {
    const userId = getUserId(req);
    const profile = await profileService.getMyProfile(userId);
    return res.status(200).json({
        success: true,
        message: "Profile fetched successfully",
        data: profile,
    });
}
// Update logged-in user's profile
async function updateMe(req, res) {
    const userId = getUserId(req);
    const input = profile_validation_1.updateProfileSchema.parse(req.body);
    const profile = await profileService.updateMyProfile(userId, input);
    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: profile,
    });
}
// Update profile completion progress
async function updateProgress(req, res) {
    const userId = getUserId(req);
    const input = profile_validation_1.profileProgressSchema.parse(req.body);
    const profile = await profileService.updateProfileProgress(userId, input);
    return res.status(200).json({
        success: true,
        message: "Profile progress saved successfully",
        data: profile,
    });
}
// Get public profile by user ID
async function getPublic(req, res) {
    const userId = getParam(req, "userId");
    const params = profile_validation_1.publicProfileParamsSchema.parse({ userId });
    const profile = await profileService.getPublicProfile(params.userId);
    return res.status(200).json({
        success: true,
        message: "Public profile fetched successfully",
        data: profile,
    });
}
//# sourceMappingURL=profile.controller.js.map