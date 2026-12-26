import { z } from "zod";
import { CVTemplate } from "@prisma/client";

// ==========================================
// HELPERS
// ==========================================

const optionalText = (maxLength: number) =>
  z.string().trim().max(maxLength).nullish();

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    if (!value) return true;

    try {
      const url = new URL(value);

      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }, "Please provide a valid HTTP or HTTPS URL")
  .nullish();

const dateSchema = z.string().trim().max(30).nullish();

// ==========================================
// CV CONTENT VALIDATION
// ==========================================

const personalInfoSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),

  email: z.string().trim().email("Invalid email address"),

  phone: optionalText(30),
  address: optionalText(255),
  city: optionalText(100),
  country: optionalText(100),

  professionalTitle: optionalText(150),
  summary: optionalText(2000),

  photoUrl: optionalUrl,
});

const educationSchema = z.object({
  institution: z.string().trim().min(2).max(200),
  degree: z.string().trim().min(2).max(150),

  fieldOfStudy: optionalText(150),
  startDate: dateSchema,
  endDate: dateSchema,
  description: optionalText(1000),
});

const experienceSchema = z.object({
  company: z.string().trim().min(2).max(200),
  position: z.string().trim().min(2).max(150),

  employmentType: optionalText(100),
  location: optionalText(150),

  startDate: dateSchema,
  endDate: dateSchema,

  currentlyWorking: z.boolean().nullish(),
  description: optionalText(2000),
});

const projectSchema = z.object({
  name: z.string().trim().min(2).max(150),

  description: optionalText(1500),

  technologies: z.array(z.string().trim().min(1).max(50)).max(30).nullish(),

  projectUrl: optionalUrl,
});

const certificationSchema = z.object({
  name: z.string().trim().min(2).max(200),

  issuingOrganization: optionalText(200),
  issueDate: dateSchema,

  credentialUrl: optionalUrl,
});

const languageSchema = z.object({
  name: z.string().trim().min(2).max(100),
  proficiency: optionalText(50),
});

// ==========================================
// CV CONTENT
// ==========================================

export const cvContentSchema = z.object({
  personalInfo: personalInfoSchema,

  education: z.array(educationSchema).max(20),
  experience: z.array(experienceSchema).max(20),

  skills: z.array(z.string().trim().min(1).max(100)).max(50),

  projects: z.array(projectSchema).max(20),

  certifications: z.array(certificationSchema).max(20),

  languages: z.array(languageSchema).max(20).nullish(),

  references: optionalText(1000),
});

// ==========================================
// CREATE CV VALIDATION
// ==========================================

export const createCVSchema = z.object({
  title: z.string().trim().min(2, "CV title is required").max(150),

  template: z.nativeEnum(CVTemplate),

  content: cvContentSchema,
});

// ==========================================
// UPDATE CV VALIDATION
// ==========================================

export const updateCVSchema = z
  .object({
    title: z.string().trim().min(2).max(150).optional(),

    template: z.nativeEnum(CVTemplate).optional(),

    content: cvContentSchema.optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.template !== undefined ||
      data.content !== undefined,
    {
      message: "At least one field is required to update CV",
    },
  );
