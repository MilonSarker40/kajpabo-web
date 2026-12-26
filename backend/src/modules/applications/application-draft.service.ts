import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import type { SaveApplicationDraftInput } from "./application-draft.validation";

// ==========================================
// VERIFY EMPLOYEE
// ==========================================

async function verifyEmployee(employeeId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: employeeId,
    },
    select: {
      id: true,
      role: true,
      status: true,
      phoneVerified: true,
    },
  });

  if (!user || user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Only employees can manage application drafts");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  if (!user.phoneVerified) {
    throw new ApiError(403, "Please verify your phone number first");
  }

  return user;
}

// ==========================================
// VERIFY JOB
// ==========================================

async function verifyJob(jobId: string) {
  const job = await prisma.job.findUnique({
    where: {
      id: jobId,
    },
    select: {
      id: true,
      title: true,
      status: true,
      applicationDeadline: true,
    },
  });

  if (!job || job.status !== "PUBLISHED") {
    throw new ApiError(404, "Job not found or no longer available");
  }

  if (
    job.applicationDeadline &&
    job.applicationDeadline.getTime() <= Date.now()
  ) {
    throw new ApiError(400, "Application deadline has passed");
  }

  return job;
}

// ==========================================
// CHECK EXISTING APPLICATION
// ==========================================

async function checkExistingApplication(jobId: string, employeeId: string) {
  const application = await prisma.application.findUnique({
    where: {
      jobId_employeeId: {
        jobId,
        employeeId,
      },
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (application) {
    throw new ApiError(409, "You have already applied for this job");
  }
}

// ==========================================
// VERIFY DRAFT ACCESS
// ==========================================

async function verifyDraftAccess(employeeId: string, jobId: string) {
  await verifyEmployee(employeeId);
  await verifyJob(jobId);
  await checkExistingApplication(jobId, employeeId);
}

// ==========================================
// GET APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================

export async function getApplicationDraft(employeeId: string, jobId: string) {
  await verifyDraftAccess(employeeId, jobId);

  const draft = await prisma.applicationDraft.findUnique({
    where: {
      jobId_employeeId: {
        jobId,
        employeeId,
      },
    },
    select: {
      id: true,
      jobId: true,
      employeeId: true,
      formData: true,
      currentStep: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return draft;
}

// ==========================================
// SAVE / UPDATE APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================

export async function saveApplicationDraft(
  employeeId: string,
  jobId: string,
  input: SaveApplicationDraftInput,
) {
  await verifyDraftAccess(employeeId, jobId);

  const formData = input.formData as Prisma.InputJsonObject;

  const draft = await prisma.applicationDraft.upsert({
    where: {
      jobId_employeeId: {
        jobId,
        employeeId,
      },
    },
    create: {
      jobId,
      employeeId,
      formData,
      currentStep: input.currentStep,
    },
    update: {
      formData,
      currentStep: input.currentStep,
    },
    select: {
      id: true,
      jobId: true,
      employeeId: true,
      formData: true,
      currentStep: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return draft;
}

// ==========================================
// DELETE APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================

export async function deleteApplicationDraft(
  employeeId: string,
  jobId: string,
) {
  await verifyEmployee(employeeId);

  const result = await prisma.applicationDraft.deleteMany({
    where: {
      jobId,
      employeeId,
    },
  });

  return {
    deleted: result.count > 0,
  };
}
