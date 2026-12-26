"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveApplicationDraftSchema = void 0;
const zod_1 = require("zod");
exports.saveApplicationDraftSchema = zod_1.z
    .object({
    currentStep: zod_1.z.number().int().min(1).max(4),
    formData: zod_1.z.record(zod_1.z.string(), zod_1.z.unknown()),
})
    .strict();
//# sourceMappingURL=application-draft.validation.js.map