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
exports.list = list;
exports.create = create;
exports.read = read;
const api_error_1 = require("../../utils/api-error");
const service = __importStar(require("./message.service"));
const message_validation_1 = require("./message.validation");
function getUserId(req) {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authenticated user not found");
    }
    return req.user.id;
}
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
async function list(req, res) {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 30));
    const result = await service.getMessages(getUserId(req), getParam(req, "id"), page, limit);
    res.json({
        success: true,
        data: result,
    });
}
async function create(req, res) {
    const input = message_validation_1.sendMessageSchema.parse(req.body);
    const result = await service.sendMessage(getUserId(req), getParam(req, "id"), input.body);
    res.status(201).json({
        success: true,
        message: "Message sent",
        data: result,
    });
}
async function read(req, res) {
    const result = await service.markMessagesRead(getUserId(req), getParam(req, "id"));
    res.json({
        success: true,
        data: result,
    });
}
//# sourceMappingURL=message.controller.js.map