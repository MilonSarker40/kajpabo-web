import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import {
  createNotification,
  emitNotification,
} from "../notifications/notification.events";

import type {
  CreateApplicationInput,
  UpdateApplicationStatusInput,
} from "./application.validation";

// ==========================================
// APPLICATION STATUS NOTIFICATION CONTENT
// ==========================================

function getApplicationNotification(status: string, jobTitle: string) {
  const notifications: Record<string, { title: string; body: string }> = {
    PENDING: {
      title: "Application Submitted",
      body: `Your application for "${jobTitle}" has been submitted.`,
    },

    REVIEWING: {
      title: "Application Under Review",
      body: `Your application for "${jobTitle}" is now under review.`,
    },

    SHORTLISTED: {
      title: "You Have Been Shortlisted",
      body: `Congratulations! You have been shortlisted for "${jobTitle}".`,
    },

    INTERVIEW: {
      title: "Interview Invitation",
      body: `You have been selected for an interview for "${jobTitle}".`,
    },

    ACCEPTED: {
      title: "Application Accepted",
      body: `Congratulations! Your application for "${jobTitle}" has been accepted.`,
    },

    REJECTED: {
      title: "Application Update",
      body: `Your application for "${jobTitle}" was not selected.`,
    },

    WITHDRAWN: {
      title: "Application Withdrawn",
      body: `Your application for "${jobTitle}" has been withdrawn.`,
    },
  };

  return (
    notifications[status] ?? {
      title: "Application Status Updated",
      body: `Your application status for "${jobTitle}" has been updated.`,
    }
  );
}

// ==========================================
// RESOLVE EMPLOYEE RESUME
// Only attach the resume explicitly selected by the employee.
// ==========================================

function isPdfResumeUrl(fileUrl: string): boolean {
  try {
    // The base is only for parsing relative upload paths. No request is made.
    const url = new URL(fileUrl, "http://localhost");

    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.pathname.toLowerCase().endsWith(".pdf")
    );
  } catch {
    return false;
  }
}

async function resolveApplicationResume(
  employeeId: string,
  selectedResumeUrl?: string,
): Promise<string | null> {
  const fileUrl = selectedResumeUrl?.trim();

  // An omitted resume is intentional. The frontend sends the default
  // profile PDF explicitly when it is selected.
  if (!fileUrl) {
    return null;
  }

  // Keep the exact database fileUrl for ownership checks.
  // Never accept a URL just because its path resembles an uploaded file.
  const profileResume = await prisma.resume.findFirst({
    where: {
      userId: employeeId,
      fileUrl,
    },
    select: {
      fileUrl: true,
    },
  });

  if (profileResume) {
    if (!isPdfResumeUrl(profileResume.fileUrl)) {
      throw new ApiError(
        400,
        "Only PDF resumes can be attached to applications",
      );
    }

    return profileResume.fileUrl;
  }

  // Manually uploaded and generated CV PDFs use the same application-only
  // upload endpoint and are stored in ApplicationResumeUpload.
  const applicationResume = await prisma.applicationResumeUpload.findFirst({
    where: {
      userId: employeeId,
      fileUrl,
    },
    select: {
      fileUrl: true,
    },
  });

  if (applicationResume) {
    if (!isPdfResumeUrl(applicationResume.fileUrl)) {
      throw new ApiError(
        400,
        "Only PDF resumes can be attached to applications",
      );
    }

    return applicationResume.fileUrl;
  }

  throw new ApiError(
    400,
    "The selected resume does not belong to your account or is no longer available",
  );
}

// ==========================================
// CREATE JOB APPLICATION
// EMPLOYEE ONLY
// PROFILE COMPLETION NOT REQUIRED
// ==========================================

export async function createApplication(
  employeeId: string,
  input: CreateApplicationInput,
) {
  // ========================================
  // STEP 1: CHECK EMPLOYEE
  // ========================================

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
    throw new ApiError(403, "Only employees can apply for jobs");
  }

  // ========================================
  // STEP 2: CHECK ACCOUNT STATUS
  // ========================================

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  // ========================================
  // STEP 3: CHECK PHONE VERIFICATION
  // ========================================

  if (!user.phoneVerified) {
    throw new ApiError(403, "Please verify your phone number before applying");
  }

  // Profile completion is NOT required.

  // ========================================
  // STEP 4: CHECK JOB
  // ========================================

  const job = await prisma.job.findFirst({
    where: {
      id: input.jobId,
      status: "PUBLISHED",
      OR: [
        {
          applicationDeadline: null,
        },
        {
          applicationDeadline: {
            gt: new Date(),
          },
        },
      ],
    },
    select: {
      id: true,
    },
  });

  if (!job) {
    throw new ApiError(
      404,
      "Published job not found or application deadline has passed",
    );
  }

  // ========================================
  // STEP 5: CHECK EXISTING APPLICATION
  // ========================================

  const existing = await prisma.application.findUnique({
    where: {
      jobId_employeeId: {
        jobId: input.jobId,
        employeeId,
      },
    },
    select: {
      id: true,
    },
  });

  if (existing) {
    throw new ApiError(409, "You have already applied for this job");
  }

  // ========================================
  // STEP 6: RESOLVE RESUME
  // ========================================

  // No default fallback: undefined means the employee selected no PDF.
  const resumeUrl = await resolveApplicationResume(employeeId, input.resumeUrl);

  // ========================================
  // STEP 7: CREATE APPLICATION + DELETE DRAFT + NOTIFICATION
  // ATOMIC TRANSACTION
  // ========================================

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Create application.
      const application = await tx.application.create({
        data: {
          jobId: input.jobId,
          employeeId,
          coverLetter: input.coverLetter,
          resumeUrl,
          status: "PENDING",
        },
        include: {
          job: {
            select: {
              id: true,
              title: true,
              slug: true,
              client: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      // Delete the saved draft only after application creation.
      await tx.applicationDraft.deleteMany({
        where: {
          jobId: input.jobId,
          employeeId,
        },
      });

      // Notify only the client who owns this job.
      const notification = await createNotification(
        tx,
        application.job.client.id,
        {
          type: "APPLICATION_UPDATE",
          title: "New Job Application",
          body: `A candidate applied for "${application.job.title}".`,
          data: {
            event: "NEW_APPLICATION",
            applicationId: application.id,
            jobId: application.job.id,
            jobTitle: application.job.title,
            status: application.status,
          },
        },
      );

      return { application, notification };
    });

    // Deliver only after the database transaction commits.
    emitNotification(result.notification);

    return result.application;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "You have already applied for this job");
    }

    throw error;
  }
}

// ==========================================
// LIST EMPLOYEE APPLICATIONS
// ==========================================

export async function listMyApplications(employeeId: string) {
  return prisma.application.findMany({
    where: {
      employeeId,
    },
    orderBy: {
      appliedAt: "desc",
    },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          slug: true,
          district: true,
          employmentType: true,
          status: true,
          client: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });
}

// ==========================================
// LIST APPLICATIONS FOR CLIENT'S JOB
// ==========================================

export async function listApplicationsForEmployer(
  clientId: string,
  jobId: string,
) {
  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      clientId,
    },
    select: {
      id: true,
    },
  });

  if (!job) {
    throw new ApiError(404, "Job not found");
  }

  return prisma.application.findMany({
    where: {
      jobId,
    },
    orderBy: {
      appliedAt: "desc",
    },
    include: {
      employee: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          profile: {
            select: {
              headline: true,
              district: true,
              skills: true,
              education: true,
              experience: true,
              profileCompleted: true,
            },
          },
          // Do not include employee.resumes here. An employer should only
          // receive the resume selected for this particular application.
          // The Application.resumeUrl scalar is included by Prisma.
        },
      },
    },
  });
}

// ==========================================
// UPDATE APPLICATION STATUS
// CLIENT ONLY
// ==========================================

export async function updateApplicationStatus(
  clientId: string,
  applicationId: string,
  input: UpdateApplicationStatusInput,
) {
  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      job: {
        clientId,
      },
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  const terminalStatuses = ["ACCEPTED", "REJECTED", "WITHDRAWN"];

  if (terminalStatuses.includes(application.status)) {
    throw new ApiError(
      400,
      "This application is already closed and cannot be updated",
    );
  }

  if (application.status === input.status) {
    throw new ApiError(400, "Application already has this status");
  }

  // ========================================
  // UPDATE + NOTIFICATION TRANSACTION
  // ========================================

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.application.updateMany({
      where: {
        id: applicationId,
        job: {
          clientId,
        },
        status: application.status,
      },
      data: {
        status: input.status,
      },
    });

    if (updated.count !== 1) {
      throw new ApiError(
        409,
        "Application status has changed. Please refresh and try again",
      );
    }

    const updatedApplication = await tx.application.findUniqueOrThrow({
      where: {
        id: applicationId,
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
          },
        },
        employee: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const notificationContent = getApplicationNotification(
      updatedApplication.status,
      updatedApplication.job.title,
    );

    const notification = await createNotification(
      tx,
      updatedApplication.employee.id,
      {
        type: "APPLICATION_UPDATE",
        title: notificationContent.title,
        body: notificationContent.body,
        data: {
          event: "APPLICATION_STATUS_UPDATED",
          applicationId: updatedApplication.id,
          jobId: updatedApplication.job.id,
          jobTitle: updatedApplication.job.title,
          status: updatedApplication.status,
        },
      },
    );

    return {
      application: updatedApplication,
      notification,
    };
  });

  // ========================================
  // REALTIME NOTIFICATION
  // ========================================

  emitNotification(result.notification);

  return result.application;
}

// ==========================================
// WITHDRAW APPLICATION
// EMPLOYEE ONLY
// ==========================================

export async function withdrawApplication(
  employeeId: string,
  applicationId: string,
) {
  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      employeeId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!application) {
    throw new ApiError(404, "Application not found");
  }

  if (["ACCEPTED", "REJECTED", "WITHDRAWN"].includes(application.status)) {
    throw new ApiError(400, "This application cannot be withdrawn");
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.application.updateMany({
      where: {
        id: applicationId,
        employeeId,
        status: application.status,
      },
      data: {
        status: "WITHDRAWN",
      },
    });

    if (updated.count !== 1) {
      throw new ApiError(
        409,
        "Application status has changed. Please refresh and try again",
      );
    }

    const updatedApplication = await tx.application.findUniqueOrThrow({
      where: {
        id: applicationId,
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            clientId: true,
          },
        },
      },
    });

    // Preserve the original application-only API response.
    const { job, ...withdrawnApplication } = updatedApplication;
    const notification = await createNotification(tx, job.clientId, {
      type: "APPLICATION_UPDATE",
      title: "Application Withdrawn",
      body: `A candidate withdrew their application for "${job.title}".`,
      data: {
        event: "APPLICATION_WITHDRAWN",
        applicationId: withdrawnApplication.id,
        jobId: job.id,
        jobTitle: job.title,
        status: withdrawnApplication.status,
      },
    });

    return { application: withdrawnApplication, notification };
  });
  emitNotification(result.notification);
  return result.application;
}
