import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import path from "path";

// ==========================================
// CONFIG
// ==========================================

import { env } from "./config/env";
import { setupSwagger } from "./config/swagger";

// ==========================================
// MODULE ROUTES
// ==========================================

import authRoutes from "./modules/auth/auth.routes";
import profileRoutes from "./modules/profiles/profile.routes";
import jobRoutes from "./modules/jobs/job.routes";
import applicationRoutes from "./modules/applications/application.routes";
import projectRoutes from "./modules/projects/project.routes";
import adminRoutes from "./modules/admin/admin.routes";
import skillRoutes from "./modules/skills/skill.routes";
import hireRequestRoutes from "./modules/hire-requests/hire-request.routes";
import notificationRoutes from "./modules/notifications/notification.routes";
import conversationRoutes from "./modules/messaging/conversation.routes";
import resumeRoutes from "./modules/resumes/resume.routes";
import companyRoutes from "./modules/company/company.routes";
import jobCategoryRoutes from "./modules/job-categories/job-category.routes";

import publicRoutes from "./modules/public/public.routes";
import cvRoutes from "./modules/cvs/cv.routes";

// ==========================================
// EMPLOYEE REVIEW ROUTES
// ==========================================

import employeeReviewRoutes from "./modules/employee-reviews/employee-review.routes";

// ==========================================
// MIDDLEWARE
// ==========================================

import { notFound } from "./middleware/not-found";
import { errorHandler } from "./middleware/error.middleware";

// ==========================================
// EXPRESS APP
// ==========================================

const app = express();

app.disable("x-powered-by");

// ==========================================
// SECURITY
// ==========================================

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

// ==========================================
// CORS
// ==========================================

app.use(
  cors({
    origin: env.FRONTEND_URL,

    credentials: true,

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// ==========================================
// COOKIE PARSER
// ==========================================

// Required for HttpOnly Cookie Authentication.
// Makes req.cookies available in controllers
// and middleware.

app.use(cookieParser());

// ==========================================
// BODY PARSER
// ==========================================

app.use(
  express.json({
    limit: "100kb",
  }),
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "100kb",
  }),
);

// ==========================================
// STATIC FILE SERVING
// ==========================================

// All uploaded files are publicly accessible.
//
// Resume:
// GET /uploads/resumes/filename.pdf
//
// Application Resume:
// GET /uploads/application-resumes/filename.pdf
//
// Company Logo:
// GET /uploads/company-logos/filename.webp
//
// Skill Thumbnail:
// GET /uploads/skill-thumbnails/filename.webp
//
// Profile Avatar:
// GET /uploads/profile-avatars/filename.webp

const UPLOADS_DIRECTORY = path.resolve(process.cwd(), "uploads");

app.use(
  "/uploads",
  express.static(UPLOADS_DIRECTORY, {
    index: false,

    dotfiles: "deny",

    maxAge: "1h",

    fallthrough: true,

    setHeaders: (res, filePath) => {
      // Prevent browsers from MIME-sniffing
      // uploaded files.

      res.setHeader("X-Content-Type-Options", "nosniff");

      // Serve SVG files as attachments.

      if (path.extname(filePath).toLowerCase() === ".svg") {
        res.setHeader("Content-Disposition", "attachment");
      }
    },
  }),
);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (_req, res) => {
  return res.status(200).json({
    success: true,

    message: "KajPabo AI API is running",

    timestamp: new Date().toISOString(),

    environment: env.NODE_ENV,
  });
});

// ==========================================
// SWAGGER DOCUMENTATION
// ==========================================

setupSwagger(app);

// ==========================================
// API V1 ROUTES
// ==========================================

// ==========================================
// AUTHENTICATION
// ==========================================

app.use("/api/v1/auth", authRoutes);

// ==========================================
// EMPLOYEE PROFILE
// ==========================================

app.use("/api/v1/profiles", profileRoutes);

// ==========================================
// JOBS
// ==========================================

app.use("/api/v1/jobs", jobRoutes);

// ==========================================
// APPLICATIONS
// ==========================================

app.use("/api/v1/applications", applicationRoutes);

// ==========================================
// PROJECTS
// ==========================================

app.use("/api/v1/projects", projectRoutes);

// ==========================================
// ADMIN
// ==========================================

app.use("/api/v1/admin", adminRoutes);

// ==========================================
// SKILLS
// ==========================================

app.use("/api/v1/skills", skillRoutes);

// ==========================================
// HIRE REQUESTS
// ==========================================

app.use("/api/v1/hire-requests", hireRequestRoutes);

// ==========================================
// NOTIFICATIONS
// ==========================================

app.use("/api/v1/notifications", notificationRoutes);

// ==========================================
// CONVERSATIONS
// ==========================================

app.use("/api/v1/conversations", conversationRoutes);

// ==========================================
// RESUMES
// ==========================================

app.use("/api/v1/resumes", resumeRoutes);

// ==========================================
// COMPANY
// ==========================================

app.use("/api/v1/company", companyRoutes);

// ==========================================
// JOB CATEGORIES
// ==========================================

app.use("/api/v1/job-categories", jobCategoryRoutes);

// ==========================================
// PUBLIC APIS
// ==========================================

app.use("/api/v1/public", publicRoutes);

// ==========================================
// CV BUILDER APIS
// ==========================================

app.use("/api/v1/cvs", cvRoutes);

// ==========================================
// EMPLOYEE RATING & REVIEW APIS
// ==========================================

// Supports:
// - Create employee review
// - Update employee review
// - Get client's submitted reviews
// - Get application review
// - Get public employee reviews
// - Get employee rating summary

app.use("/api/v1/employee-reviews", employeeReviewRoutes);

// ==========================================
// 404 NOT FOUND
// ==========================================

app.use(notFound);

// ==========================================
// GLOBAL ERROR HANDLER
// MUST BE LAST
// ==========================================

app.use(errorHandler);

// ==========================================
// EXPORT APP
// ==========================================

export default app;
