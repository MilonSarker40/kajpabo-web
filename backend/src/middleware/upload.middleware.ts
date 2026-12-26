import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

import type { Request, Response, NextFunction } from "express";

import { ApiError } from "../utils/api-error";

// ==========================================
// UPLOAD DIRECTORIES
// ==========================================

const RESUME_UPLOAD_DIR = path.join(process.cwd(), "uploads", "resumes");

const APPLICATION_RESUME_UPLOAD_DIR = path.join(
  process.cwd(),
  "uploads",
  "application-resumes",
);

const COMPANY_LOGO_UPLOAD_DIR = path.join(
  process.cwd(),
  "uploads",
  "company-logos",
);

const SKILL_THUMBNAIL_UPLOAD_DIR = path.join(
  process.cwd(),
  "uploads",
  "skill-thumbnails",
);

const PROFILE_AVATAR_UPLOAD_DIR = path.join(
  process.cwd(),
  "uploads",
  "profile-avatars",
);

// ==========================================
// CREATE ALL UPLOAD DIRECTORIES
// ==========================================

const UPLOAD_DIRECTORIES = [
  RESUME_UPLOAD_DIR,
  APPLICATION_RESUME_UPLOAD_DIR,
  COMPANY_LOGO_UPLOAD_DIR,
  SKILL_THUMBNAIL_UPLOAD_DIR,
  PROFILE_AVATAR_UPLOAD_DIR,
];

for (const directory of UPLOAD_DIRECTORIES) {
  fs.mkdirSync(directory, {
    recursive: true,
  });
}

// ==========================================
// COMMON IMAGE FILE VALIDATION
// ==========================================

const IMAGE_ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

const IMAGE_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

// ==========================================
// RESUME UPLOAD CONFIG
// ==========================================

const RESUME_MAX_FILE_SIZE = 5 * 1024 * 1024;

const RESUME_ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];

const RESUME_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

// ==========================================
// RESUME STORAGE
// ==========================================

const resumeStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, RESUME_UPLOAD_DIR);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

// ==========================================
// RESUME FILE FILTER
// ==========================================

const resumeFileFilter: multer.Options["fileFilter"] = (
  _req: Request,
  file,
  callback,
) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const isValidExtension = RESUME_ALLOWED_EXTENSIONS.includes(extension);

  const isValidMimeType = RESUME_ALLOWED_MIME_TYPES.includes(file.mimetype);

  if (!isValidExtension || !isValidMimeType) {
    return callback(
      new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname),
    );
  }

  callback(null, true);
};

// ==========================================
// RESUME UPLOAD MIDDLEWARE
// ==========================================

export const uploadResume = multer({
  storage: resumeStorage,

  fileFilter: resumeFileFilter,

  limits: {
    fileSize: RESUME_MAX_FILE_SIZE,
    files: 1,
    fields: 10,
    parts: 11,
  },
}).single("resume");

// ==========================================
// APPLICATION-ONLY RESUME UPLOAD CONFIG
// ==========================================

const APPLICATION_RESUME_MAX_FILE_SIZE = 5 * 1024 * 1024;

const APPLICATION_RESUME_ALLOWED_EXTENSIONS = [".pdf"];

const APPLICATION_RESUME_ALLOWED_MIME_TYPES = ["application/pdf"];

// ==========================================
// APPLICATION RESUME STORAGE
// ==========================================

const applicationResumeStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, APPLICATION_RESUME_UPLOAD_DIR);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

// ==========================================
// APPLICATION RESUME FILE FILTER
// ==========================================

const applicationResumeFileFilter: multer.Options["fileFilter"] = (
  _req: Request,
  file,
  callback,
) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const isValidExtension =
    APPLICATION_RESUME_ALLOWED_EXTENSIONS.includes(extension);

  const isValidMimeType = APPLICATION_RESUME_ALLOWED_MIME_TYPES.includes(
    file.mimetype,
  );

  if (!isValidExtension || !isValidMimeType) {
    return callback(
      new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname),
    );
  }

  callback(null, true);
};

// ==========================================
// APPLICATION RESUME UPLOAD MIDDLEWARE
// ==========================================

export const uploadApplicationResume = multer({
  storage: applicationResumeStorage,

  fileFilter: applicationResumeFileFilter,

  limits: {
    fileSize: APPLICATION_RESUME_MAX_FILE_SIZE,
    files: 1,
    fields: 5,
    parts: 6,
  },
}).single("resume");

// ==========================================
// COMPANY LOGO UPLOAD CONFIG
// ==========================================

const LOGO_MAX_FILE_SIZE = 2 * 1024 * 1024;

// ==========================================
// COMPANY LOGO STORAGE
// ==========================================

const logoStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, COMPANY_LOGO_UPLOAD_DIR);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

// ==========================================
// COMPANY LOGO FILE FILTER
// ==========================================

const logoFileFilter: multer.Options["fileFilter"] = (
  _req: Request,
  file,
  callback,
) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const isValidExtension = IMAGE_ALLOWED_EXTENSIONS.includes(extension);

  const isValidMimeType = IMAGE_ALLOWED_MIME_TYPES.includes(file.mimetype);

  if (!isValidExtension || !isValidMimeType) {
    return callback(
      new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname),
    );
  }

  callback(null, true);
};

// ==========================================
// COMPANY LOGO UPLOAD MIDDLEWARE
// ==========================================

export const uploadCompanyLogo = multer({
  storage: logoStorage,

  fileFilter: logoFileFilter,

  limits: {
    fileSize: LOGO_MAX_FILE_SIZE,
    files: 1,
    fields: 10,
    parts: 11,
  },
}).single("logo");

// ==========================================
// SKILL SERVICE THUMBNAIL UPLOAD CONFIG
// ==========================================

const SKILL_THUMBNAIL_MAX_FILE_SIZE = 2 * 1024 * 1024;

// ==========================================
// SKILL THUMBNAIL STORAGE
// ==========================================

const skillThumbnailStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, SKILL_THUMBNAIL_UPLOAD_DIR);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

// ==========================================
// SKILL THUMBNAIL FILE FILTER
// ==========================================

const skillThumbnailFileFilter: multer.Options["fileFilter"] = (
  _req: Request,
  file,
  callback,
) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const isValidExtension = IMAGE_ALLOWED_EXTENSIONS.includes(extension);

  const isValidMimeType = IMAGE_ALLOWED_MIME_TYPES.includes(file.mimetype);

  // Reject unsupported image formats.
  if (!isValidExtension || !isValidMimeType) {
    return callback(
      new ApiError(
        400,
        "Invalid image format. Please upload a JPG, JPEG, PNG or WebP image.",
      ),
    );
  }

  callback(null, true);
};

// ==========================================
// SKILL THUMBNAIL MULTER CONFIGURATION
// ==========================================

const skillThumbnailUpload = multer({
  storage: skillThumbnailStorage,

  fileFilter: skillThumbnailFileFilter,

  limits: {
    fileSize: SKILL_THUMBNAIL_MAX_FILE_SIZE,
    files: 1,
    fields: 5,
    parts: 6,
  },
}).single("thumbnail");

// ==========================================
// SKILL THUMBNAIL UPLOAD MIDDLEWARE
// CUSTOM ERROR HANDLING
// ==========================================

export function uploadSkillThumbnail(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  skillThumbnailUpload(req, res, (error: unknown) => {
    // ======================================
    // UPLOAD SUCCESS
    // ======================================

    if (!error) {
      return next();
    }

    // ======================================
    // HANDLE MULTER ERRORS
    // ======================================

    if (error instanceof multer.MulterError) {
      switch (error.code) {
        // ==================================
        // FILE SIZE EXCEEDED
        // ==================================

        case "LIMIT_FILE_SIZE":
          return next(
            new ApiError(413, "Thumbnail image size must not exceed 2 MB."),
          );

        // ==================================
        // TOO MANY FILES
        // ==================================

        case "LIMIT_FILE_COUNT":
          return next(
            new ApiError(400, "You can upload only one thumbnail image."),
          );

        // ==================================
        // INVALID FILE FIELD
        // ==================================

        case "LIMIT_UNEXPECTED_FILE":
          return next(
            new ApiError(
              400,
              "Please upload a single image using the thumbnail field.",
            ),
          );

        // ==================================
        // TOO MANY FORM FIELDS
        // ==================================

        case "LIMIT_FIELD_COUNT":
          return next(new ApiError(400, "Too many upload form fields."));

        // ==================================
        // FORM FIELD NAME TOO LONG
        // ==================================

        case "LIMIT_FIELD_KEY":
          return next(new ApiError(400, "Invalid upload form field name."));

        // ==================================
        // FORM FIELD VALUE TOO LARGE
        // ==================================

        case "LIMIT_FIELD_VALUE":
          return next(
            new ApiError(400, "Upload form field value is too large."),
          );

        // ==================================
        // TOO MANY MULTIPART SECTIONS
        // ==================================

        case "LIMIT_PART_COUNT":
          return next(new ApiError(400, "Invalid thumbnail upload request."));

        // ==================================
        // OTHER MULTER ERRORS
        // ==================================

        default:
          return next(
            new ApiError(400, "Thumbnail upload failed. Please try again."),
          );
      }
    }

    // ======================================
    // PRESERVE OTHER ERRORS
    // ======================================

    // Preserve custom ApiError and unexpected
    // server errors for the global error handler.

    return next(error);
  });
}

// ==========================================
// PROFILE AVATAR UPLOAD CONFIG
// ==========================================

const PROFILE_AVATAR_MAX_FILE_SIZE = 2 * 1024 * 1024;

// ==========================================
// PROFILE AVATAR STORAGE
// ==========================================

const profileAvatarStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, PROFILE_AVATAR_UPLOAD_DIR);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

// ==========================================
// PROFILE AVATAR FILE FILTER
// ==========================================

const profileAvatarFileFilter: multer.Options["fileFilter"] = (
  _req: Request,
  file,
  callback,
) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const isValidExtension = IMAGE_ALLOWED_EXTENSIONS.includes(extension);

  const isValidMimeType = IMAGE_ALLOWED_MIME_TYPES.includes(file.mimetype);

  if (!isValidExtension || !isValidMimeType) {
    return callback(
      new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname),
    );
  }

  callback(null, true);
};

// ==========================================
// PROFILE AVATAR UPLOAD MIDDLEWARE
// ==========================================

export const uploadProfileAvatar = multer({
  storage: profileAvatarStorage,

  fileFilter: profileAvatarFileFilter,

  limits: {
    fileSize: PROFILE_AVATAR_MAX_FILE_SIZE,
    files: 1,
    fields: 5,
    parts: 6,
  },
}).single("avatar");
