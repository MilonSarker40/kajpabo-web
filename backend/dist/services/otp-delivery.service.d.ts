/**
 * OTP Delivery Service
 *
 * Development:
 * - OTP will be printed in the terminal.
 *
 * Production:
 * - Requires an SMS provider integration.
 */
export declare function sendPhoneOtp(phone: string, code: string): Promise<void>;
