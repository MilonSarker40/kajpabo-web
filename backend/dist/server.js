"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_http_1 = __importDefault(require("node:http"));
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const database_1 = require("./config/database");
// ==========================================
// HTTP SERVER
// ==========================================
const server = node_http_1.default.createServer(app_1.default);
let isShuttingDown = false;
// ==========================================
// START SERVER
// ==========================================
async function startServer() {
    try {
        // Connect PostgreSQL Database
        await (0, database_1.connectDatabase)();
        console.log("Database connected successfully");
        // Start HTTP Server
        server.listen(env_1.env.PORT, env_1.env.HOST, () => {
            console.log("--------------------------------");
            console.log("KajPabo AI Backend Started");
            console.log("--------------------------------");
            console.log(`Environment: ${env_1.env.NODE_ENV}`);
            console.log(`Host: ${env_1.env.HOST}`);
            console.log(`Port: ${env_1.env.PORT}`);
            console.log(`API: http://localhost:${env_1.env.PORT}`);
            console.log(`Health: http://localhost:${env_1.env.PORT}/api/health`);
            console.log(`Swagger: http://localhost:${env_1.env.PORT}/api-docs`);
            console.log("--------------------------------");
        });
    }
    catch (error) {
        console.error("Server startup failed:", error);
        try {
            await (0, database_1.disconnectDatabase)();
            console.log("Database disconnected successfully");
        }
        catch (disconnectError) {
            console.error("Database disconnect failed:", disconnectError);
        }
        process.exitCode = 1;
    }
}
// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================
async function shutdown(signal) {
    if (isShuttingDown) {
        return;
    }
    isShuttingDown = true;
    console.log(`${signal} received. Closing server...`);
    // Stop accepting new connections
    if (server.listening) {
        await new Promise((resolve) => {
            server.close((error) => {
                if (error) {
                    console.error("Server shutdown failed:", error);
                    process.exitCode = 1;
                }
                else {
                    console.log("HTTP server closed successfully");
                }
                resolve();
            });
        });
    }
    // Disconnect PostgreSQL Database
    try {
        await (0, database_1.disconnectDatabase)();
        console.log("Database disconnected successfully");
    }
    catch (error) {
        console.error("Database disconnect failed:", error);
        process.exitCode = 1;
    }
}
// ==========================================
// HTTP SERVER ERROR HANDLER
// ==========================================
server.on("error", (error) => {
    console.error("HTTP Server Error:", error);
    process.exitCode = 1;
    void shutdown("SERVER_ERROR");
});
// ==========================================
// PROCESS SIGNAL HANDLERS
// ==========================================
process.on("SIGINT", () => {
    void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});
// ==========================================
// UNHANDLED ERROR HANDLERS
// ==========================================
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Promise Rejection:", reason);
    process.exitCode = 1;
    void shutdown("UNHANDLED_REJECTION");
});
process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    process.exitCode = 1;
    void shutdown("UNCAUGHT_EXCEPTION");
});
// ==========================================
// START APPLICATION
// ==========================================
void startServer();
//# sourceMappingURL=server.js.map