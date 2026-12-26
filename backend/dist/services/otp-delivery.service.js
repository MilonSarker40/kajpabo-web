"use strict";
/**
 * OTP Delivery Service
 *
 * Development:
 * - OTP will be printed in the terminal.
 *
 * Production:
 * - Requires an SMS provider integration.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPhoneOtp = sendPhoneOtp;
async function sendPhoneOtp(phone, code) {
    const nodeEnv = process.env.NODE_ENV || "development";
    // Development mode
    if (nodeEnv !== "production") {
        console.info(`[DEV OTP] ${phone}: ${code}`);
        return;
    }
    // Production mode
    // Configure an SMS provider before enabling production OTP delivery.
    throw new Error("Production SMS provider is not configured");
}
//# sourceMappingURL=otp-delivery.service.js.map