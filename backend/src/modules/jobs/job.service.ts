import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import type {
  EmploymentType,
  JobEmploymentType,
  JobWorkMode,
} from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import {
  createAdminNotifications,
  emitNotifications,
} from "../notifications/notification.events";
import { REQUIRED_JOB_POSTING_STEPS } from "./job.validation";
import {
  hasEmploymentChange,
  readEmploymentState,
  resolveEmployment,
} from "./job-employment";
import type {
  CreateJobInput,
  UpdateJobInput,
  JobSearchInput,
  CreateJobPostingDraftInput,
  SaveJobPostingStepInput,
} from "./job.validation";

// ==========================================
// GENERATE UNIQUE JOB SLUG
// ==========================================

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);

  return `${base || "job"}-${randomUUID().slice(0, 8)}`;
}

// ==========================================
// CLIENT SELECT
// ==========================================

const clientSelect = {
  id: true,
  name: true,
  email: true,
} satisfies Prisma.UserSelect;

// ==========================================
// COMPANY SELECT
// ==========================================

const companySelect = {
  id: true,
  name: true,
  logoUrl: true,
  website: true,
  industry: true,
  size: true,
  district: true,
  verified: true,
} satisfies Prisma.CompanySelect;

// ==========================================
// JOB INCLUDE
// ==========================================

const jobInclude = {
  client: {
    select: clientSelect,
  },

  company: {
    select: companySelect,
  },

  category: true,
} satisfies Prisma.JobInclude;

// ==========================================
// JOB WITH RELATIONS TYPE
// ==========================================

type JobWithRelations = Prisma.JobGetPayload<{
  include: typeof jobInclude;
}>;

// ==========================================
// VALIDATE CLIENT COMPANY OWNERSHIP
// ==========================================

async function validateClientCompany(
  companyId: string | null | undefined,
  clientId: string,
): Promise<string | null> {
  if (!companyId) {
    return null;
  }

  const company = await prisma.company.findFirst({
    where: {
      id: companyId,
      userId: clientId,
    },

    select: {
      id: true,
    },
  });

  if (!company) {
    throw new ApiError(403, "Company not found or you do not own this company");
  }

  return company.id;
}

// ==========================================
// FIND ACTIVE JOB CATEGORY
// ==========================================

async function resolveCategoryId(
  category: string | undefined,
): Promise<string | undefined> {
  if (category === undefined) {
    return undefined;
  }

  const value = category.trim();

  if (!value) {
    throw new ApiError(400, "Job category is required");
  }

  const normalizedSlug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const existingCategory = await prisma.jobCategory.findFirst({
    where: {
      isActive: true,

      OR: [
        {
          slug: {
            equals: normalizedSlug,
            mode: "insensitive",
          },
        },
        {
          name: {
            equals: value,
            mode: "insensitive",
          },
        },
      ],
    },

    select: {
      id: true,
    },
  });

  if (!existingCategory) {
    throw new ApiError(400, "Invalid or inactive job category");
  }

  return existingCategory.id;
}

// ==========================================
// TYPE-SAFE JSON INPUT CONVERSION
// ==========================================

function toJsonValue(
  value: Prisma.InputJsonValue | null,
): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput {
  if (value === null) {
    return Prisma.DbNull;
  }

  return value;
}

// ==========================================
// NORMALIZE LEGACY JSON DATA
// ==========================================

function normalizeJobJson(value: Prisma.JsonValue): Prisma.JsonValue {
  // Support old string-based records without losing data.
  if (typeof value === "string") {
    return [value];
  }
  // Preserve existing arrays, objects and null values.
  return value;
}

// ==========================================
// FORMAT JOB RESPONSE
// ==========================================

function formatJobResponse(job: JobWithRelations) {
  return {
    ...job,
    ...readEmploymentState(job),
    education: normalizeJobJson(job.education),
    experience: normalizeJobJson(job.experience),
  };
}

// ==========================================
// VALIDATE SALARY RANGE
// ==========================================

function validateSalaryRange(
  salaryMin: Prisma.Decimal | null,
  salaryMax: Prisma.Decimal | null,
) {
  if (salaryMin !== null && salaryMax !== null && salaryMin.gt(salaryMax)) {
    throw new ApiError(400, "Minimum salary cannot exceed maximum salary");
  }
}

// ==========================================
// VALIDATE EXISTING + UPDATED SALARY
// ==========================================

function validateUpdatedSalary(
  existingJob: {
    salaryMin: Prisma.Decimal | null;
    salaryMax: Prisma.Decimal | null;
  },
  input: UpdateJobInput,
) {
  const salaryMin =
    input.salaryMin === undefined
      ? existingJob.salaryMin
      : input.salaryMin === null
        ? null
        : new Prisma.Decimal(input.salaryMin);

  const salaryMax =
    input.salaryMax === undefined
      ? existingJob.salaryMax
      : input.salaryMax === null
        ? null
        : new Prisma.Decimal(input.salaryMax);

  validateSalaryRange(salaryMin, salaryMax);
}

// ==========================================
// CONVERT INPUT TO PRISMA DATA
// ==========================================

function toJobData(data: CreateJobInput | UpdateJobInput) {
  return {
    // Basic Information
    ...(data.title !== undefined && {
      title: data.title,
    }),

    ...(data.description !== undefined && {
      description: data.description,
    }),

    // Vacancies
    ...(data.vacancies !== undefined && {
      vacancies: data.vacancies,
    }),

    // Location
    ...(data.district !== undefined && {
      district: data.district,
    }),

    // Multiple Education Entries
    ...(data.education !== undefined && {
      education: toJsonValue(data.education),
    }),

    // Multiple Experience Entries
    ...(data.experience !== undefined && {
      experience: toJsonValue(data.experience),
    }),

    // Minimum Salary
    ...(data.salaryMin !== undefined && {
      salaryMin:
        data.salaryMin === null ? null : new Prisma.Decimal(data.salaryMin),
    }),

    // Maximum Salary
    ...(data.salaryMax !== undefined && {
      salaryMax:
        data.salaryMax === null ? null : new Prisma.Decimal(data.salaryMax),
    }),

    // Application Deadline
    ...(data.applicationDeadline !== undefined && {
      applicationDeadline: data.applicationDeadline
        ? new Date(data.applicationDeadline)
        : null,
    }),

    // Required Skills
    ...(data.skills !== undefined && {
      skills: data.skills,
    }),

    // Job Requirements
    ...(data.requirements !== undefined && {
      requirements: data.requirements,
    }),

    // Employee Benefits
    ...(data.benefits !== undefined && {
      benefits: data.benefits,
    }),
  };
}

// ==========================================
// LIST PUBLISHED JOBS
// PUBLIC
// ==========================================

function employmentTypeFilter(
  types: JobEmploymentType[],
): Prisma.JobWhereInput {
  const legacyTypes: EmploymentType[] = types.filter(
    (type): type is Exclude<JobEmploymentType, "TEMPORARY"> =>
      type !== "TEMPORARY",
  );

  return {
    OR: [
      { employmentTypes: { hasSome: types } },
      // Only fall back to the scalar when the new list is empty.
      ...(legacyTypes.length
        ? [
            {
              employmentTypes: { isEmpty: true },
              employmentType: { in: legacyTypes },
            },
          ]
        : []),
    ],
  };
}

function workModeFilter(workMode: JobWorkMode): Prisma.JobWhereInput {
  return workMode === "REMOTE"
    ? { OR: [{ workMode }, { workMode: null, employmentType: "REMOTE" }] }
    : { workMode };
}

export async function listPublishedJobs(query: JobSearchInput) {
  const {
    q,
    category,
    district,
    employmentType,
    employmentTypes,
    workMode,
    page,
    limit,
  } = query;
  const employmentFilters: Prisma.JobWhereInput[] = [];

  if (employmentType === "REMOTE") {
    employmentFilters.push(workModeFilter("REMOTE"));
  } else if (employmentType) {
    employmentFilters.push(employmentTypeFilter([employmentType]));
  }

  if (employmentTypes?.length) {
    employmentFilters.push(employmentTypeFilter(employmentTypes));
  }

  if (workMode) {
    employmentFilters.push(workModeFilter(workMode));
  }

  const where: Prisma.JobWhereInput = {
    status: "PUBLISHED",

    // Search
    ...(q && {
      OR: [
        {
          title: {
            contains: q,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: q,
            mode: "insensitive",
          },
        },
      ],
    }),

    // Category Filter
    ...(category && {
      category: {
        is: {
          isActive: true,

          OR: [
            {
              slug: {
                equals: category,
                mode: "insensitive",
              },
            },
            {
              name: {
                equals: category,
                mode: "insensitive",
              },
            },
          ],
        },
      },
    }),

    // District Filter
    ...(district && {
      district: {
        equals: district,
        mode: "insensitive",
      },
    }),

    // Use AND so employment filtering does not replace keyword-search OR.
    ...(employmentFilters.length && { AND: employmentFilters }),
  };

  const [jobs, total] = await prisma.$transaction([
    prisma.job.findMany({
      where,

      orderBy: [
        {
          publishedAt: "desc",
        },
        {
          id: "desc",
        },
      ],
      skip: (page - 1) * limit,
      take: limit,
      include: jobInclude,
    }),

    prisma.job.count({
      where,
    }),
  ]);

  return {
    items: jobs.map(formatJobResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// ==========================================
// GET PUBLISHED JOB BY ID OR SLUG
// PUBLIC
// ==========================================

export async function getPublishedJob(id: string) {
  const job = await prisma.job.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
      status: "PUBLISHED",
    },

    include: jobInclude,
  });

  if (!job) {
    throw new ApiError(404, "Published job not found");
  }

  return formatJobResponse(job);
}

// ==========================================
// CREATE JOB
// CLIENT ONLY
// ==========================================

export async function createJob(
  clientId: string,
  input: CreateJobInput,
  completedSteps: number = REQUIRED_JOB_POSTING_STEPS,
) {
  // Validate Client
  const client = await prisma.user.findUnique({
    where: {
      id: clientId,
    },
    select: {
      id: true,
      role: true,
      status: true,
    },
  });

  if (!client || client.role !== "CLIENT") {
    throw new ApiError(403, "Only clients can create jobs");
  }

  if (client.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  // Validate Company Ownership
  const companyId = await validateClientCompany(input.companyId, clientId);
  // Validate Job Category
  const categoryId = await resolveCategoryId(input.category);

  if (!categoryId) {
    throw new ApiError(400, "A valid job category is required");
  }

  // Validate Salary Range
  validateSalaryRange(
    input.salaryMin == null ? null : new Prisma.Decimal(input.salaryMin),
    input.salaryMax == null ? null : new Prisma.Decimal(input.salaryMax),
  );

  // Create Draft Job
  const job = await prisma.job.create({
    data: {
      ...toJobData(input),
      title: input.title,
      description: input.description,
      ...resolveEmployment(input),
      vacancies: input.vacancies ?? 1,
      slug: makeSlug(input.title),
      clientId,
      companyId,
      categoryId,
      // Job Posting Progress
      completedSteps,
      status: "DRAFT",
      salaryCurrency: "BDT",
    },

    include: jobInclude,
  });

  return formatJobResponse(job);
}

// ==========================================
// FIND CLIENT-OWNED JOB
// ==========================================

async function findOwnedJob(jobId: string, clientId: string) {
  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      clientId,
    },
  });

  if (!job) {
    throw new ApiError(404, "Job not found");
  }

  return job;
}

// ==========================================
// UPDATE JOB
// CLIENT ONLY
// ==========================================

export async function updateJob(
  jobId: string,
  clientId: string,
  input: UpdateJobInput,
) {
  await requireActiveJobPostingClient(clientId);

  // Validate Job Ownership
  const job = await findOwnedJob(jobId, clientId);

  // Incomplete posting drafts must use the job wizard.
  if (
    job.status === "DRAFT" &&
    job.completedSteps < REQUIRED_JOB_POSTING_STEPS
  ) {
    throw new ApiError(400, "Please complete the job posting wizard first");
  }

  // Validate Editable Status
  if (
    job.status !== "DRAFT" &&
    job.status !== "REJECTED" &&
    job.status !== "PUBLISHED"
  ) {
    throw new ApiError(
      400,
      "Only draft, rejected or published jobs can be edited",
    );
  }

  // Validate Existing and Updated Salary
  validateUpdatedSalary(job, input);

  // Validate Company
  const companyId =
    input.companyId !== undefined
      ? await validateClientCompany(input.companyId, clientId)
      : undefined;

  // Validate Category
  const categoryId = await resolveCategoryId(input.category);

  // Determine Job Status
  let updatedStatus: "DRAFT" | "PENDING" | "PUBLISHED" | "REJECTED" =
    job.status;

  // Rejected jobs return to draft after editing.
  if (job.status === "REJECTED") {
    updatedStatus = "DRAFT";
  }

  // Published jobs require fresh admin approval.
  if (job.status === "PUBLISHED") {
    updatedStatus = "PENDING";
  }

  const employment = hasEmploymentChange(input)
    ? resolveEmployment(input, job)
    : undefined;

  if (input.employmentTypes?.length && !employment?.workMode) {
    throw new ApiError(400, "Please select a workplace type");
  }

  // Protect the validated status and data against concurrent changes.
  const updateData: Prisma.JobUncheckedUpdateManyInput = {
    ...toJobData(input),

    ...(employment ?? {}),

    ...(companyId !== undefined && {
      companyId,
    }),

    ...(categoryId !== undefined && {
      categoryId,
    }),

    // Update slug only if title has changed.
    ...(input.title !== undefined &&
      input.title !== job.title && {
        slug: makeSlug(input.title),
      }),

    status: updatedStatus,

    // Remove previous rejection reason after editing.
    ...(job.status === "REJECTED" && {
      rejectionReason: null,
    }),

    // Published job requires fresh admin review.
    ...(job.status === "PUBLISHED" && {
      publishedAt: null,
    }),
  };

  const reviewResult = await prisma.$transaction(async (tx) => {
    const result = await tx.job.updateMany({
      where: {
        id: jobId,
        clientId,
        status: job.status,
        completedSteps: job.completedSteps,
        updatedAt: job.updatedAt,
      },
      data: updateData,
    });

    if (result.count !== 1) {
      throw new ApiError(
        409,
        "Job information has changed. Please refresh and try again",
      );
    }

    const updatedJob = await tx.job.findUniqueOrThrow({
      where: { id: jobId },
      include: jobInclude,
    });
    // Only published jobs returning to PENDING need another review.
    // Draft edits do not notify administrators.
    const notifications =
      job.status === "PUBLISHED" && updatedJob.status === "PENDING"
        ? await createAdminNotifications(tx, {
            type: "JOB_UPDATE",
            title: "Updated Job Awaiting Review",
            body: `"${updatedJob.title}" has been edited and requires admin approval again.`,
            data: {
              event: "JOB_SUBMITTED",
              jobId: updatedJob.id,
              jobTitle: updatedJob.title,
              clientId,
              status: updatedJob.status,
              previousStatus: job.status,
            },
          })
        : [];

    return { job: updatedJob, notifications };
  });

  // Emit only after the database transaction commits.
  emitNotifications(reviewResult.notifications);

  return formatJobResponse(reviewResult.job);
}

// ==========================================
// SUBMIT JOB FOR ADMIN REVIEW
// CLIENT ONLY
// ==========================================

export async function submitJob(jobId: string, clientId: string) {
  // ========================================
  // VALIDATE ACTIVE CLIENT
  // ========================================

  await requireActiveJobPostingClient(clientId);

  // ========================================
  // VALIDATE JOB OWNERSHIP
  // ========================================

  const job = await findOwnedJob(jobId, clientId);

  // ========================================
  // VALIDATE JOB STATUS
  // ========================================

  if (job.status !== "DRAFT" && job.status !== "REJECTED") {
    throw new ApiError(400, "Only draft or rejected jobs can be submitted");
  }

  // ========================================
  // VALIDATE JOB POSTING PROGRESS
  // ========================================

  if (job.completedSteps < REQUIRED_JOB_POSTING_STEPS) {
    throw new ApiError(
      400,
      "Please complete all job posting steps before submitting",
    );
  }

  // ========================================
  // VALIDATE REQUIRED JOB INFORMATION
  // ========================================

  if (
    job.title.trim().length < 5 ||
    job.description.trim().length < 30 ||
    !job.categoryId
  ) {
    throw new ApiError(400, "Complete all required job fields first");
  }

  // ========================================
  // VALIDATE VACANCIES
  // ========================================

  if (job.vacancies < 1 || job.vacancies > 10000) {
    throw new ApiError(400, "Number of vacancies must be between 1 and 10000");
  }

  // ========================================
  // VALIDATE SALARY
  // ========================================

  validateSalaryRange(job.salaryMin, job.salaryMax);

  // ========================================
  // VALIDATE APPLICATION DEADLINE
  // ========================================

  if (
    job.applicationDeadline &&
    job.applicationDeadline.getTime() <= Date.now()
  ) {
    throw new ApiError(
      400,
      "Application deadline has passed. Please update the deadline",
    );
  }

  // ========================================
  // VALIDATE ACTIVE CATEGORY
  // ========================================

  const category = await prisma.jobCategory.findFirst({
    where: {
      id: job.categoryId,
      isActive: true,
    },

    select: {
      id: true,
    },
  });

  if (!category) {
    throw new ApiError(400, "Please select a valid active job category");
  }

  // ========================================
  // VALIDATE COMPANY OWNERSHIP
  // ========================================

  if (job.companyId) {
    await validateClientCompany(job.companyId, clientId);
  }

  // ========================================
  // SUBMIT JOB FOR ADMIN REVIEW
  // ========================================

  const reviewResult = await prisma.$transaction(async (tx) => {
    const result = await tx.job.updateMany({
      where: {
        id: jobId,
        clientId,
        status: job.status,
        completedSteps: {
          gte: REQUIRED_JOB_POSTING_STEPS,
        },
        updatedAt: job.updatedAt,
      },

      data: {
        status: "PENDING",
        rejectionReason: null,
        publishedAt: null,
      },
    });

    if (result.count !== 1) {
      throw new ApiError(
        409,
        "Job information has changed. Please refresh and try again",
      );
    }

    const updatedJob = await tx.job.findUniqueOrThrow({
      where: {
        id: jobId,
      },

      include: jobInclude,
    });
    // Save one notification for each active administrator in the
    // same transaction as the successful final submission.
    const notifications = await createAdminNotifications(tx, {
      type: "JOB_UPDATE",
      title:
        job.status === "REJECTED"
          ? "Job Resubmitted for Review"
          : "New Job Awaiting Review",
      body: `"${updatedJob.title}" is awaiting your review and approval.`,
      data: {
        event: "JOB_SUBMITTED",
        jobId: updatedJob.id,
        jobTitle: updatedJob.title,
        clientId,
        status: updatedJob.status,
        previousStatus: job.status,
      },
    });
    return { job: updatedJob, notifications };
  });

  // Offline administrators can retrieve the saved notification later.
  emitNotifications(reviewResult.notifications);
  return formatJobResponse(reviewResult.job);
}

// ==========================================
// CLOSE JOB
// CLIENT ONLY
// ==========================================

export async function closeJob(jobId: string, clientId: string) {
  await requireActiveJobPostingClient(clientId);
  const job = await findOwnedJob(jobId, clientId);

  if (job.status !== "PUBLISHED" && job.status !== "PENDING") {
    throw new ApiError(400, "This job cannot be closed in its current status");
  }

  const updatedJob = await prisma.job.update({
    where: {
      id: jobId,
    },

    data: {
      status: "CLOSED",
    },

    include: jobInclude,
  });

  return formatJobResponse(updatedJob);
}

// ==========================================
// GET CLIENT'S JOBS
// CLIENT ONLY
// ==========================================

export async function listMyJobs(clientId: string) {
  const jobs = await prisma.job.findMany({
    where: {
      clientId,
    },

    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],

    include: jobInclude,
  });

  return jobs.map(formatJobResponse);
}

// ==========================================
// VALIDATE ACTIVE JOB POSTING CLIENT
// ==========================================

async function requireActiveJobPostingClient(clientId: string) {
  const client = await prisma.user.findUnique({
    where: {
      id: clientId,
    },

    select: {
      id: true,
      role: true,
      status: true,
    },
  });

  if (!client || client.role !== "CLIENT") {
    throw new ApiError(403, "Only clients can manage job postings");
  }

  if (client.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }
  return client;
}

// ==========================================
// CREATE JOB POSTING DRAFT
// STEP 1: BASIC INFORMATION
// ==========================================

export async function createJobPostingDraft(
  clientId: string,
  input: CreateJobPostingDraftInput,
) {
  // Create the first step using existing service logic.
  const job = await createJob(
    clientId,
    {
      ...input,
      skills: [],
      requirements: [],
      benefits: [],
    },
    // First step completed.
    1,
  );

  return job;
}

// ==========================================
// GET EXISTING JOB POSTING DRAFT
// CLIENT ONLY
// ==========================================
export async function getJobPostingDraft(jobId: string, clientId: string) {
  await requireActiveJobPostingClient(clientId);

  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      clientId,
      status: "DRAFT",
    },

    include: jobInclude,
  });

  if (!job) {
    throw new ApiError(404, "Job posting draft not found");
  }
  return formatJobResponse(job);
}

// ==========================================
// SAVE INDIVIDUAL JOB POSTING STEP
// CLIENT ONLY
// ==========================================
export async function saveJobPostingStep(
  jobId: string,
  clientId: string,
  input: SaveJobPostingStepInput,
) {
  // ========================================
  // STEP 1: VALIDATE CLIENT
  // ========================================
  await requireActiveJobPostingClient(clientId);

  // ========================================
  // STEP 2: VALIDATE JOB OWNERSHIP
  // ========================================
  const job = await findOwnedJob(jobId, clientId);

  // ========================================
  // STEP 3: VALIDATE DRAFT STATUS
  // ========================================
  if (job.status !== "DRAFT") {
    throw new ApiError(
      400,
      "Only draft jobs can be updated through the posting wizard",
    );
  }

  // ========================================
  // STEP 4: PREVENT STEP SKIPPING
  // ========================================
  if (input.step > job.completedSteps + 1) {
    throw new ApiError(400, "Please complete the previous steps first");
  }

  // ========================================
  // STEP 5: PREPARE UPDATE DATA
  // ========================================
  const updateData: Prisma.JobUncheckedUpdateManyInput = {
    completedSteps: Math.max(job.completedSteps, input.step),
  };

  // ========================================
  // SAVE STEP-SPECIFIC INFORMATION
  // ========================================

  switch (input.step) {
    // ======================================
    // STEP 1: BASIC INFORMATION
    // ======================================

    case 1: {
      const data = input.data;
      const companyId = await validateClientCompany(data.companyId, clientId);

      if (!companyId) {
        throw new ApiError(400, "Please select a valid company");
      }
      const categoryId = await resolveCategoryId(data.category);
      if (!categoryId) {
        throw new ApiError(400, "Please select a valid job category");
      }

      Object.assign(updateData, {
        title: data.title,

        description: data.description,
        companyId,
        categoryId,
        ...resolveEmployment(data, job),
        vacancies: data.vacancies,
        district: data.district ?? null,

        // Regenerate slug only when title changes.
        ...(data.title !== job.title && {
          slug: makeSlug(data.title),
        }),
      });

      break;
    }

    // ======================================
    // STEP 2: EDUCATION & EXPERIENCE
    // ======================================

    case 2: {
      const data = input.data;
      Object.assign(updateData, {
        education: toJsonValue(data.education),
        experience: toJsonValue(data.experience),
      });

      break;
    }

    // ======================================
    // STEP 3: SALARY & DEADLINE
    // ======================================

    case 3: {
      const data = input.data;
      const salaryMin =
        data.salaryMin === null ? null : new Prisma.Decimal(data.salaryMin);
      const salaryMax =
        data.salaryMax === null ? null : new Prisma.Decimal(data.salaryMax);
      validateSalaryRange(salaryMin, salaryMax);

      const applicationDeadline = data.applicationDeadline
        ? new Date(data.applicationDeadline)
        : null;

      if (applicationDeadline && applicationDeadline.getTime() <= Date.now()) {
        throw new ApiError(400, "Application deadline must be in the future");
      }

      Object.assign(updateData, {
        salaryMin,
        salaryMax,
        applicationDeadline,
      });

      break;
    }

    // ======================================
    // STEP 4: SKILLS & BENEFITS
    // ======================================

    case 4: {
      const data = input.data;
      Object.assign(updateData, {
        skills: data.skills,
        requirements: data.requirements,
        benefits: data.benefits,
      });

      break;
    }

    default: {
      throw new ApiError(400, "Invalid job posting step");
    }
  }

  // ========================================
  // STEP 6: SAVE JOB DRAFT
  // ========================================

  const updatedJob = await prisma.$transaction(async (tx) => {
    const result = await tx.job.updateMany({
      where: {
        id: jobId,
        clientId,
        status: "DRAFT",
        // Prevent concurrent requests from
        // overwriting a more recent draft.
        completedSteps: job.completedSteps,
        updatedAt: job.updatedAt,
      },

      data: updateData,
    });

    if (result.count !== 1) {
      throw new ApiError(
        409,
        "Job draft has changed. Please refresh and try again",
      );
    }

    return tx.job.findUniqueOrThrow({
      where: {
        id: jobId,
      },

      include: jobInclude,
    });
  });
  return formatJobResponse(updatedJob);
}
