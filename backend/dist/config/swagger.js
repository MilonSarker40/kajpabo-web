"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupSwagger = setupSwagger;
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const js_yaml_1 = __importDefault(require("js-yaml"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
// ==========================================
// SWAGGER YAML FILE
// ==========================================
const swaggerFilePath = node_path_1.default.resolve(process.cwd(), "src/config/swagger.yaml");
// ==========================================
// LOAD SWAGGER DOCUMENT
// ==========================================
function loadSwaggerDocument() {
    if (!node_fs_1.default.existsSync(swaggerFilePath)) {
        throw new Error(`Swagger YAML file not found: ${swaggerFilePath}`);
    }
    const fileContent = node_fs_1.default.readFileSync(swaggerFilePath, "utf8");
    const document = js_yaml_1.default.load(fileContent);
    if (!document || typeof document !== "object" || Array.isArray(document)) {
        throw new Error("Invalid Swagger YAML document");
    }
    return document;
}
const swaggerDocument = loadSwaggerDocument();
// ==========================================
// SETUP SWAGGER
// ==========================================
function setupSwagger(app) {
    app.use("/api-docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swaggerDocument, {
        explorer: true,
        customSiteTitle: "KajPabo AI API Documentation",
        swaggerOptions: {
            persistAuthorization: true,
            displayRequestDuration: true,
            filter: true,
            docExpansion: "list",
        },
    }));
}
//# sourceMappingURL=swagger.js.map