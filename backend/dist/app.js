"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const path_1 = __importDefault(require("path"));
// ==========================================
// CONFIG
// ==========================================
const env_1 = require("./config/env");
const swagger_1 = require("./config/swagger");
// ==========================================
// MODULE ROUTES
// ==========================================
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const profile_routes_1 = __importDefault(require("./modules/profiles/profile.routes"));
const job_routes_1 = __importDefault(require("./modules/jobs/job.routes"));
const application_routes_1 = __importDefault(require("./modules/applications/application.routes"));
const project_routes_1 = __importDefault(require("./modules/projects/project.routes"));
const admin_routes_1 = __importDefault(require("./modules/admin/admin.routes"));
const skill_routes_1 = __importDefault(require("./modules/skills/skill.routes"));
const hire_request_routes_1 = __importDefault(require("./modules/hire-requests/hire-request.routes"));
const notification_routes_1 = __importDefault(require("./modules/notifications/notification.routes"));
const conversation_routes_1 = __importDefault(require("./modules/messaging/conversation.routes"));
const resume_routes_1 = __importDefault(require("./modules/resumes/resume.routes"));
const company_routes_1 = __importDefault(require("./modules/company/company.routes"));
const job_category_routes_1 = __importDefault(require("./modules/job-category/job-category.routes"));
// ==========================================
// MIDDLEWARE
// ==========================================
const not_found_1 = require("./middleware/not-found");
const error_middleware_1 = require("./middleware/error.middleware");
// ==========================================
// EXPRESS APP
// ==========================================
const app = (0, express_1.default)();
app.disable("x-powered-by");
// ==========================================
// SECURITY
// ==========================================
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: env_1.env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
// ==========================================
// COOKIE PARSER
// ==========================================
// Required for HttpOnly Cookie Authentication.
// Makes req.cookies available in controllers and middleware.
app.use((0, cookie_parser_1.default)());
// ==========================================
// BODY PARSER
// ==========================================
app.use(express_1.default.json({ limit: "100kb" }));
app.use(express_1.default.urlencoded({
    extended: true,
    limit: "100kb",
}));
// ==========================================
// STATIC FILE SERVING
// ==========================================
// Resume files:
// GET /uploads/resumes/filename.pdf
app.use("/uploads", express_1.default.static(path_1.default.join(process.cwd(), "uploads"), {
    index: false,
    dotfiles: "deny",
    maxAge: "1h",
}));
// ==========================================
// HEALTH CHECK
// ==========================================
app.get("/api/health", (_req, res) => {
    return res.status(200).json({
        success: true,
        message: "KajPabo AI API is running",
        timestamp: new Date().toISOString(),
        environment: env_1.env.NODE_ENV,
    });
});
// ==========================================
// SWAGGER DOCUMENTATION
// ==========================================
(0, swagger_1.setupSwagger)(app);
// ==========================================
// API V1 ROUTES
// ==========================================
app.use("/api/v1/auth", auth_routes_1.default);
app.use("/api/v1/profiles", profile_routes_1.default);
app.use("/api/v1/jobs", job_routes_1.default);
app.use("/api/v1/applications", application_routes_1.default);
app.use("/api/v1/projects", project_routes_1.default);
app.use("/api/v1/admin", admin_routes_1.default);
app.use("/api/v1/skills", skill_routes_1.default);
app.use("/api/v1/hire-requests", hire_request_routes_1.default);
app.use("/api/v1/notifications", notification_routes_1.default);
app.use("/api/v1/conversations", conversation_routes_1.default);
app.use("/api/v1/resumes", resume_routes_1.default);
app.use("/api/v1/company", company_routes_1.default);
app.use("/api/v1/job-categories", job_category_routes_1.default);
// ==========================================
// 404 NOT FOUND
// ==========================================
app.use(not_found_1.notFound);
// ==========================================
// GLOBAL ERROR HANDLER
// MUST BE LAST
// ==========================================
app.use(error_middleware_1.errorHandler);
// ==========================================
// EXPORT APP
// ==========================================
exports.default = app;
//# sourceMappingURL=app.js.map