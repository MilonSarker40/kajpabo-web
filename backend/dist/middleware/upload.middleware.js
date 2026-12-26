"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadCompanyLogo = exports.uploadResume = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const crypto_1 = __importDefault(require("crypto"));
// ==========================================
// UPLOAD DIRECTORIES
// ==========================================
const RESUME_UPLOAD_DIR = path_1.default.join(process.cwd(), "uploads", "resumes");
const COMPANY_LOGO_UPLOAD_DIR = path_1.default.join(process.cwd(), "uploads", "company-logos");
[RESUME_UPLOAD_DIR, COMPANY_LOGO_UPLOAD_DIR].forEach((directory) => {
    if (!fs_1.default.existsSync(directory)) {
        fs_1.default.mkdirSync(directory, { recursive: true });
    }
});
// ==========================================
// RESUME UPLOAD CONFIG
// ==========================================
const RESUME_MAX_FILE_SIZE = 5 * 1024 * 1024;
const RESUME_ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];
const RESUME_ALLOWED_MIME_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const resumeStorage = multer_1.default.diskStorage({
    destination: (_req, _file, callback) => {
        callback(null, RESUME_UPLOAD_DIR);
    },
    filename: (_req, file, callback) => {
        const extension = path_1.default.extname(file.originalname).toLowerCase();
        callback(null, `${crypto_1.default.randomUUID()}${extension}`);
    },
});
const resumeFileFilter = (_req, file, callback) => {
    const extension = path_1.default.extname(file.originalname).toLowerCase();
    const isValidExtension = RESUME_ALLOWED_EXTENSIONS.includes(extension);
    const isValidMimeType = RESUME_ALLOWED_MIME_TYPES.includes(file.mimetype);
    if (!isValidExtension || !isValidMimeType) {
        return callback(new Error("Only PDF, DOC and DOCX files are allowed"));
    }
    callback(null, true);
};
exports.uploadResume = (0, multer_1.default)({
    storage: resumeStorage,
    fileFilter: resumeFileFilter,
    limits: {
        fileSize: RESUME_MAX_FILE_SIZE,
        files: 1,
    },
}).single("resume");
// ==========================================
// COMPANY LOGO UPLOAD CONFIG
// ==========================================
const LOGO_MAX_FILE_SIZE = 2 * 1024 * 1024;
const LOGO_ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const LOGO_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const logoStorage = multer_1.default.diskStorage({
    destination: (_req, _file, callback) => {
        callback(null, COMPANY_LOGO_UPLOAD_DIR);
    },
    filename: (_req, file, callback) => {
        const extension = path_1.default.extname(file.originalname).toLowerCase();
        callback(null, `${crypto_1.default.randomUUID()}${extension}`);
    },
});
const logoFileFilter = (_req, file, callback) => {
    const extension = path_1.default.extname(file.originalname).toLowerCase();
    const isValidExtension = LOGO_ALLOWED_EXTENSIONS.includes(extension);
    const isValidMimeType = LOGO_ALLOWED_MIME_TYPES.includes(file.mimetype);
    if (!isValidExtension || !isValidMimeType) {
        return callback(new Error("Only JPG, JPEG, PNG and WEBP images are allowed"));
    }
    callback(null, true);
};
exports.uploadCompanyLogo = (0, multer_1.default)({
    storage: logoStorage,
    fileFilter: logoFileFilter,
    limits: {
        fileSize: LOGO_MAX_FILE_SIZE,
        files: 1,
    },
}).single("logo");
//# sourceMappingURL=upload.middleware.js.map