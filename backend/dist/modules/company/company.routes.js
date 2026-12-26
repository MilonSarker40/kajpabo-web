"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const upload_middleware_1 = require("../../middleware/upload.middleware");
const company_controller_1 = require("./company.controller");
const router = (0, express_1.Router)();
/**
 * CLIENT role middleware
 */
function requireClient(req, _res, next) {
    try {
        (0, auth_middleware_1.requireRole)(req, "CLIENT");
        next();
    }
    catch (error) {
        next(error);
    }
}
/**
 * All company routes require:
 * 1. Authentication
 * 2. CLIENT role
 */
router.use(auth_middleware_1.authenticate, requireClient);
/**
 * GET /api/v1/company/me
 * Get logged-in client's company profile
 */
router.get("/me", company_controller_1.getMyCompanyController);
/**
 * POST /api/v1/company/me
 * Create company profile with optional logo
 */
router.post("/me", upload_middleware_1.uploadCompanyLogo, company_controller_1.createCompanyController);
/**
 * PATCH /api/v1/company/me
 * Update company profile
 */
router.patch("/me", company_controller_1.updateCompanyController);
/**
 * POST /api/v1/company/me/logo
 * Upload or replace company logo
 */
router.post("/me/logo", upload_middleware_1.uploadCompanyLogo, company_controller_1.uploadCompanyLogoController);
/**
 * DELETE /api/v1/company/me/logo
 * Delete company logo
 */
router.delete("/me/logo", company_controller_1.deleteCompanyLogoController);
exports.default = router;
//# sourceMappingURL=company.routes.js.map