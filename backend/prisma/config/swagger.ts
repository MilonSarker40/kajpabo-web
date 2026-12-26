import swaggerUi from "swagger-ui-express";
import YAML from "js-yaml";
import fs from "node:fs";
import path from "node:path";
import type { Express } from "express";

// ==========================================
// SWAGGER YAML FILE
// ==========================================

const swaggerFilePath = path.resolve(process.cwd(), "src/config/swagger.yaml");

// ==========================================
// LOAD SWAGGER DOCUMENT
// ==========================================

function loadSwaggerDocument(): Record<string, unknown> {
  if (!fs.existsSync(swaggerFilePath)) {
    throw new Error(`Swagger YAML file not found: ${swaggerFilePath}`);
  }

  const fileContent = fs.readFileSync(swaggerFilePath, "utf8");

  const document = YAML.load(fileContent);

  if (!document || typeof document !== "object" || Array.isArray(document)) {
    throw new Error("Invalid Swagger YAML document");
  }

  return document as Record<string, unknown>;
}

const swaggerDocument = loadSwaggerDocument();

// ==========================================
// SETUP SWAGGER
// ==========================================

export function setupSwagger(app: Express): void {
  app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, {
      explorer: true,
      customSiteTitle: "KajPabo AI API Documentation",
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        docExpansion: "list",
      },
    }),
  );
}
