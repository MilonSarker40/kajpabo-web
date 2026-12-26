"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = requireAdmin;
function requireAdmin(req, res, next) {
    // Check authentication
    if (!req.user?.id) {
        res.status(401).json({
            success: false,
            message: "Authentication required",
        });
        return;
    }
    // Check admin role
    if (req.user.role !== "ADMIN") {
        res.status(403).json({
            success: false,
            message: "Admin access required",
        });
        return;
    }
    next();
}
//# sourceMappingURL=admin.middleware.js.map