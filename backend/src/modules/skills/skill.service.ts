import { Prisma } from "@prisma/client";
import type { SkillService } from "@prisma/client";
import { randomUUID } from "node:crypto";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import {
  createAdminNotifications,
  emitNotifications,
} from "../notifications/notification.events";

import {
  createSkillSchema,
  type CreateSkillInput,
  type CreateSkillDraftInput,
  type UpdateSkillInput,
  type SkillQueryInput,
  type WorkLocation,
  workLocationSchema,
} from "./skill.validation";

// ==========================================
// GENERATE UNIQUE SLUG
// ==========================================

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/, "");

  return `${base || "service"}-${randomUUID().slice(0, 8)}`;
}

// ==========================================
// SKILL INCLUDE
// ==========================================

const skillInclude = {
  user: {
    select: {
      id: true,
      name: true,
      avatarUrl: true,

      profile: {
        select: {
          headline: true,
          district: true,
          skills: true,
          portfolioUrl: true,
          availability: true,
        },
      },
    },
  },

  portfolioItems: {
    orderBy: {
      createdAt: "desc" as const,
    },
  },
} satisfies Prisma.SkillServiceInclude;

// ==========================================
// VALIDATE ACTIVE ADMIN CATEGORY
// ==========================================

async function requireActiveCategory(
  tx: Prisma.TransactionClient,
  categoryName: string,
): Promise<string> {
  const name = categoryName.trim();

  if (!name) {
    throw new ApiError(400, "Please select a category.");
  }

  const category = await tx.jobCategory.findFirst({
    where: {
      name: {
        equals: name,
        mode: "insensitive",
      },

      isActive: true,
    },

    select: {
      name: true,
    },
  });

  if (!category) {
    throw new ApiError(
      400,
      "The selected category is invalid or inactive. Please select an active category.",
    );
  }

  // Always use the official category name
  // created by the admin.

  return category.name;
}

// ==========================================
// CATEGORY-SAFE TRANSACTION
// ==========================================

async function runCategoryTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  try {
    return await prisma.$transaction(operation, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new ApiError(
        409,
        "Service or category information has changed. Please refresh and try again.",
      );
    }

    throw error;
  }
}

// ==========================================
// NORMALIZE PRICING
// ==========================================

function normalizePricing(
  pricingType: SkillService["pricingType"] | undefined,
): Pick<UpdateSkillInput, "hourlyRate" | "fixedPrice" | "isNegotiable"> {
  switch (pricingType) {
    case "HOURLY":
      return {
        fixedPrice: null,
        isNegotiable: false,
      };

    case "FIXED":
      return {
        hourlyRate: null,
        isNegotiable: false,
      };

    case "NEGOTIABLE":
      return {
        hourlyRate: null,
        fixedPrice: null,
        isNegotiable: true,
      };

    default:
      return {};
  }
}

// ==========================================
// NORMALIZE WORK LOCATIONS
// ==========================================

type WorkLocationInput = {
  district?: string;
  location?: string;
  workLocations?: WorkLocation[];
};

function normalizeWorkLocations(
  input: WorkLocationInput,
  existing?: SkillService,
): {
  workLocations?: WorkLocation[];
  district?: string | null;
  location?: string | null;
} {
  let locations: WorkLocation[];

  if (input.workLocations !== undefined) {
    locations = input.workLocations;
  } else if (input.district !== undefined || input.location !== undefined) {
    const district = (input.district ?? existing?.district ?? "").trim();
    const location = (input.location ?? existing?.location ?? "").trim();
    const previous = Array.isArray(existing?.workLocations)
      ? existing.workLocations.map((item) => {
          const parsed = workLocationSchema.safeParse(item);
          if (!parsed.success) {
            throw new ApiError(400, "Existing work locations are invalid.");
          }
          return parsed.data;
        })
      : [];
    locations = [
      ...(district || location ? [{ district, location }] : []),
      ...previous.slice(1),
    ];
  } else {
    return {};
  }

  const unique = Array.from(
    new Map(
      locations.map((item) => [
        JSON.stringify([
          item.district.toLowerCase(),
          item.location.toLowerCase(),
        ]),
        item,
      ]),
    ).values(),
  );

  return {
    workLocations: unique,
    district: unique[0]?.district || null,
    location: unique[0]?.location || null,
  };
}

// ==========================================
// BUILD VALIDATION PAYLOAD
// ==========================================

function validationPayload(skill: SkillService) {
  return {
    title: skill.title ?? "",

    category: skill.category ?? "",

    description: skill.description ?? "",

    skills: skill.skills,

    experience: skill.experience ?? undefined,

    education: skill.education ?? undefined,

    pricingType: skill.pricingType ?? undefined,

    hourlyRate: skill.hourlyRate?.toNumber() ?? null,

    fixedPrice: skill.fixedPrice?.toNumber() ?? null,

    isNegotiable: skill.isNegotiable,

    currency: skill.currency,

    workMode: skill.workMode ?? undefined,

    district: skill.district ?? undefined,

    location: skill.location ?? undefined,

    workLocations: skill.workLocations ?? undefined,

    coverImageUrl: skill.coverImageUrl,

    requirements: skill.requirements,

    deliverables: skill.deliverables,

    includedItems: skill.includedItems,

    languages: skill.languages,

    deliveryDays: skill.deliveryDays,

    availability: skill.availability ?? undefined,
  };
}

// ==========================================
// VALIDATE COMPLETE SERVICE
// ==========================================

function validateCompleteService(payload: unknown) {
  const result = createSkillSchema.safeParse(payload);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) =>
        issue.path.length
          ? `${issue.path.join(".")}: ${issue.message}`
          : issue.message,
      )
      .join("; ");

    throw new ApiError(
      400,
      `Please complete the required service information: ${errors}`,
    );
  }

  return result.data;
}

// ==========================================
// GET USER-OWNED SKILL
// ==========================================

async function getOwnedSkill(
  tx: Prisma.TransactionClient,
  userId: string,
  id: string,
) {
  const skill = await tx.skillService.findFirst({
    where: {
      id,
      userId,
    },
  });

  if (!skill) {
    throw new ApiError(404, "Skill service not found");
  }

  return skill;
}

// ==========================================
// SAFELY UPDATE USER-OWNED SKILL
// ==========================================

async function updateOwnedSkill(
  tx: Prisma.TransactionClient,
  skill: SkillService,
  data: Prisma.SkillServiceUpdateManyMutationInput,
) {
  // Prevent accidental overwrite if another
  // request changed the service.

  const result = await tx.skillService.updateMany({
    where: {
      id: skill.id,
      userId: skill.userId,
      status: skill.status,
      updatedAt: skill.updatedAt,
    },

    data,
  });

  if (!result.count) {
    throw new ApiError(409, "This service has changed. Refresh and try again.");
  }

  const updated = await tx.skillService.findUnique({
    where: {
      id: skill.id,
    },

    include: skillInclude,
  });

  if (!updated) {
    throw new ApiError(404, "Skill service not found");
  }

  return updated;
}

// ==========================================
// CREATE COMPLETE SERVICE
// ==========================================

export async function createSkill(userId: string, input: CreateSkillInput) {
  const result = await runCategoryTransaction(async (tx) => {
    // Validate admin-created active category.

    const category = await requireActiveCategory(tx, input.category);

    // Create service for admin review.

    const service = await tx.skillService.create({
      data: {
        ...input,

        category,

        ...normalizeWorkLocations(input),

        ...normalizePricing(input.pricingType),

        slug: generateSlug(input.title),

        userId,

        status: "PENDING",

        publishedAt: null,

        pausedAt: null,
      },

      include: skillInclude,
    });

    // Store the notification in the same category-safe transaction.
    const serviceTitle = service.title?.trim() || "Untitled skill service";

    const notifications = await createAdminNotifications(tx, {
      type: "SERVICE_UPDATE",
      title: "New Skill Service Awaiting Review",
      body: `"${serviceTitle}" is awaiting your review and approval.`,
      data: {
        event: "SERVICE_SUBMITTED",
        skillServiceId: service.id,
        serviceTitle,
        userId,
        status: service.status,
      },
    });

    return { service, notifications };
  });

  // Emit only after the service and notification records commit.
  emitNotifications(result.notifications);

  return result.service;
}

// ==========================================
// CREATE DRAFT
// ==========================================

export async function createSkillDraft(
  userId: string,
  input: CreateSkillDraftInput,
) {
  return runCategoryTransaction(async (tx) => {
    // Category may be omitted for an incomplete draft.
    // If supplied, it must be an active category.

    const category =
      input.category !== undefined
        ? await requireActiveCategory(tx, input.category)
        : undefined;

    return tx.skillService.create({
      data: {
        ...input,

        ...(category !== undefined && {
          category,
        }),

        ...normalizeWorkLocations(input),

        ...normalizePricing(input.pricingType),

        slug: generateSlug(input.title ?? "draft"),

        userId,

        status: "DRAFT",

        publishedAt: null,

        pausedAt: null,
      },

      include: skillInclude,
    });
  });
}

// ==========================================
// GET PUBLIC MARKETPLACE SERVICES
// ==========================================

export async function getSkills(
  page: number,
  limit: number,
  q?: string,
  category?: string,
  filters?: Pick<SkillQueryInput, "district" | "workMode" | "pricingType">,
) {
  // ========================================
  // VALIDATE PAGINATION
  // ========================================

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50 ||
    (page - 1) * limit > 2147483647
  ) {
    throw new ApiError(400, "Invalid pagination parameters");
  }

  // ========================================
  // NORMALIZE SEARCH INPUT
  // ========================================

  const search = q?.trim();

  const categoryName = category?.trim();

  const district = filters?.district?.trim();

  // ========================================
  // BUILD FILTERS
  // ========================================

  const where: Prisma.SkillServiceWhereInput = {
    status: "APPROVED",

    // Search services and service providers.

    ...(search && {
      OR: [
        {
          title: {
            contains: search,
            mode: "insensitive",
          },
        },

        {
          description: {
            contains: search,
            mode: "insensitive",
          },
        },

        {
          skills: {
            has: search,
          },
        },

        {
          user: {
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      ],
    }),

    // Category filter.

    ...(categoryName && {
      category: {
        equals: categoryName,
        mode: "insensitive",
      },
    }),

    // District filter.

    ...(district && {
      AND: [
        {
          OR: [
            { district: { equals: district, mode: "insensitive" } },
            { workLocations: { array_contains: [{ district }] } },
          ],
        },
      ],
    }),

    // Work mode filter.

    ...(filters?.workMode && {
      workMode: filters.workMode,
    }),

    // Pricing type filter.

    ...(filters?.pricingType && {
      pricingType: filters.pricingType,
    }),
  };

  // ========================================
  // FETCH SERVICES AND TOTAL COUNT
  // ========================================

  const [items, total] = await prisma.$transaction(
    [
      prisma.skillService.findMany({
        where,

        include: skillInclude,

        orderBy: [
          {
            createdAt: "desc",
          },
          {
            id: "desc",
          },
        ],

        skip: (page - 1) * limit,

        take: limit,
      }),

      prisma.skillService.count({
        where,
      }),
    ],

    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  );

  // ========================================
  // RETURN PAGINATED RESPONSE
  // ========================================

  return {
    items,

    pagination: {
      page,

      limit,

      total,

      totalPages: Math.ceil(total / limit),
    },
  };
}

// ==========================================
// GET PUBLIC SKILL DETAILS
// ==========================================

export async function getSkillById(id: string) {
  const skill = await prisma.skillService.findFirst({
    where: {
      OR: [
        {
          id,
        },
        {
          slug: id,
        },
      ],

      status: "APPROVED",
    },

    include: skillInclude,
  });

  if (!skill) {
    throw new ApiError(404, "Skill service not found");
  }

  return skill;
}

// ==========================================
// UPDATE USER-OWNED SERVICE
// ==========================================

export async function updateSkill(
  userId: string,
  id: string,
  input: UpdateSkillInput,
) {
  return runCategoryTransaction(async (tx) => {
    // ======================================
    // GET OWNED SERVICE
    // ======================================

    const skill = await getOwnedSkill(tx, userId, id);

    // ======================================
    // CHECK SERVICE STATUS
    // ======================================

    if (skill.status === "PAUSED") {
      throw new ApiError(
        400,
        "Paused service cannot be edited. Resume it first.",
      );
    }

    // ======================================
    // VALIDATE CATEGORY
    // ======================================

    // Only validate the supplied category field.
    // Unrelated partial updates preserve old data.

    const categoryUpdate =
      input.category !== undefined
        ? {
            category: await requireActiveCategory(tx, input.category),
          }
        : {};

    // ======================================
    // NORMALIZE PRICING
    // ======================================

    const pricing = normalizePricing(input.pricingType ?? skill.pricingType);

    // ======================================
    // PREPARE UPDATE DATA
    // ======================================

    const updateData = {
      ...input,

      ...categoryUpdate,

      ...pricing,

      ...normalizeWorkLocations(input, skill),
    };

    // ======================================
    // VALIDATE APPROVED OR PENDING SERVICE
    // ======================================

    if (skill.status === "APPROVED" || skill.status === "PENDING") {
      const payload = { ...validationPayload(skill), ...updateData };
      validateCompleteService({
        ...payload,
        district: payload.district ?? undefined,
        location: payload.location ?? undefined,
      });
    }

    // ======================================
    // SAVE UPDATED SERVICE
    // ======================================

    // Existing publication status and slug
    // remain unchanged.

    return updateOwnedSkill(tx, skill, updateData);
  });
}

// ==========================================
// SUBMIT / RESUBMIT SERVICE
// ==========================================

export async function submitSkill(userId: string, id: string) {
  const result = await runCategoryTransaction(async (tx) => {
    // ======================================
    // GET OWNED SERVICE
    // ======================================

    const skill = await getOwnedSkill(tx, userId, id);

    // ======================================
    // VALIDATE STATUS
    // ======================================

    if (skill.status !== "DRAFT" && skill.status !== "REJECTED") {
      throw new ApiError(
        400,
        "Only draft or rejected services can be submitted for review.",
      );
    }

    // ======================================
    // VALIDATE CATEGORY
    // ======================================
    const category = await requireActiveCategory(tx, skill.category ?? "");

    // ======================================
    // VALIDATE COMPLETE SERVICE
    // ======================================
    const pricing = normalizePricing(skill.pricingType);
    const complete = validateCompleteService({
      ...validationPayload(skill),
      category,
      ...pricing,
    });

    // ======================================
    // SUBMIT FOR ADMIN REVIEW
    // ======================================
    const service = await updateOwnedSkill(tx, skill, {
      category,
      ...normalizePricing(complete.pricingType),
      status: "PENDING",
      rejectionReason: null,
      publishedAt: null,
      pausedAt: null,
    });

    // Store the notification in the same category-safe transaction.
    const serviceTitle = service.title?.trim() || "Untitled skill service";
    const notifications = await createAdminNotifications(tx, {
      type: "SERVICE_UPDATE",
      title:
        skill.status === "REJECTED"
          ? "Skill Service Resubmitted for Review"
          : "Skill Service Awaiting Review",
      body: `"${serviceTitle}" is awaiting your review and approval.`,
      data: {
        event: "SERVICE_SUBMITTED",
        skillServiceId: service.id,
        serviceTitle,
        userId,
        status: service.status,
        previousStatus: skill.status,
      },
    });

    return { service, notifications };
  });
  // Emit only after the service and notification records commit.
  emitNotifications(result.notifications);
  return result.service;
}

// ==========================================
// PAUSE SERVICE
// ==========================================

export async function pauseSkill(userId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const skill = await getOwnedSkill(tx, userId, id);

    if (skill.status !== "APPROVED") {
      throw new ApiError(400, "Only approved services can be paused.");
    }

    return updateOwnedSkill(tx, skill, {
      status: "PAUSED",
      pausedAt: new Date(),
    });
  });
}

// ==========================================
// RESUME SERVICE
// ==========================================

export async function resumeSkill(userId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const skill = await getOwnedSkill(tx, userId, id);

    if (skill.status !== "PAUSED") {
      throw new ApiError(400, "Only paused services can be resumed.");
    }

    return updateOwnedSkill(tx, skill, {
      status: "APPROVED",
      pausedAt: null,
    });
  });
}

// ==========================================
// DELETE USER-OWNED SERVICE
// ==========================================

export async function deleteSkill(userId: string, id: string) {
  const result = await prisma.skillService.deleteMany({
    where: {
      id,
      userId,
    },
  });

  if (!result.count) {
    throw new ApiError(404, "Skill service not found");
  }

  return {
    message: "Skill service deleted successfully",
  };
}

// ==========================================
// GET MY SKILL SERVICES
// ==========================================

export async function getMySkills(userId: string) {
  return prisma.skillService.findMany({
    where: {
      userId,
    },
    include: skillInclude,
    orderBy: [
      {
        createdAt: "desc",
      },
      {
        id: "desc",
      },
    ],
  });
}
