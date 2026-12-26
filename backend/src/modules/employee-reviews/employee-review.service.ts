import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import type {
  CreateEmployeeReviewInput,
  UpdateEmployeeReviewInput,
  EmployeeReviewQuery,
} from "./employee-review.validation";

// ==========================================
// PRIVATE REVIEW SELECT
// CLIENT ONLY
// ==========================================

const privateReviewSelect = {
  id: true,

  applicationId: true,

  rating: true,
  comment: true,

  createdAt: true,
  updatedAt: true,

  application: {
    select: {
      id: true,
      status: true,

      employee: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
        },
      },

      job: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  },
} satisfies Prisma.EmployeeReviewSelect;

// ==========================================
// PUBLIC REVIEW SELECT
// ==========================================

const publicReviewSelect = {
  id: true,

  rating: true,
  comment: true,

  createdAt: true,
  updatedAt: true,

  application: {
    select: {
      job: {
        select: {
          client: {
            select: {
              name: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.EmployeeReviewSelect;

// ==========================================
// VERIFY CLIENT ACCOUNT
// ==========================================

async function verifyClient(clientId: string) {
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

  if (!client) {
    throw new ApiError(401, "Authentication required");
  }

  if (client.role !== "CLIENT") {
    throw new ApiError(403, "Only clients can manage employee reviews");
  }

  if (client.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  return client;
}

// ==========================================
// VERIFY PUBLIC EMPLOYEE
// ==========================================

async function verifyEmployee(employeeId: string) {
  const employee = await prisma.user.findFirst({
    where: {
      id: employeeId,
      role: "EMPLOYEE",
      status: "ACTIVE",
    },

    select: {
      id: true,
      name: true,
      avatarUrl: true,
    },
  });

  if (!employee) {
    throw new ApiError(404, "Employee not found");
  }

  return employee;
}

// ==========================================
// VERIFY APPLICATION OWNERSHIP
// ==========================================

async function verifyApplicationOwnership(
  clientId: string,
  applicationId: string,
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

      jobId: true,
      employeeId: true,

      status: true,

      review: {
        select: {
          id: true,
        },
      },

      job: {
        select: {
          id: true,
          title: true,
          clientId: true,
        },
      },

      employee: {
        select: {
          id: true,
          name: true,
          role: true,
          status: true,
        },
      },
    },
  });

  if (!application) {
    throw new ApiError(404, "Application not found or access denied");
  }

  return application;
}

// ==========================================
// VERIFY APPLICATION REVIEW ELIGIBILITY
// ==========================================

function verifyReviewEligibility(application: {
  status: string;

  employee: {
    role: string;
  };
}) {
  if (application.status !== "ACCEPTED") {
    throw new ApiError(
      400,
      "You can only review employees with accepted applications",
    );
  }

  if (application.employee.role !== "EMPLOYEE") {
    throw new ApiError(400, "Invalid employee account");
  }
}

// ==========================================
// PAGINATION HELPER
// ==========================================

function getPagination(query: EmployeeReviewQuery) {
  const page = query.page;
  const limit = query.limit;

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    throw new ApiError(400, "Invalid pagination parameters");
  }

  const skip = (page - 1) * limit;

  if (!Number.isSafeInteger(skip) || skip > 2_147_483_647) {
    throw new ApiError(400, "Requested page is too large");
  }

  return {
    page,
    limit,
    skip,
  };
}

// ==========================================
// PAGINATION RESPONSE HELPER
// ==========================================

function createPagination(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,

    totalPages: Math.ceil(total / limit),

    hasNextPage: page * limit < total,

    hasPreviousPage: page > 1 && total > 0,
  };
}

// ==========================================
// PUBLIC REVIEW FILTER
// ==========================================

function getPublicReviewWhere(
  employeeId: string,
): Prisma.EmployeeReviewWhereInput {
  return {
    application: {
      employeeId,

      status: "ACCEPTED",

      employee: {
        role: "EMPLOYEE",
        status: "ACTIVE",
      },

      job: {
        client: {
          role: "CLIENT",
          status: "ACTIVE",
        },
      },
    },
  };
}

// ==========================================
// CREATE EMPLOYEE REVIEW
// ACCESS: CLIENT ONLY
// ==========================================

export async function createEmployeeReview(
  clientId: string,
  input: CreateEmployeeReviewInput,
) {
  // Verify authenticated client.

  await verifyClient(clientId);

  // Verify ownership of application.

  const application = await verifyApplicationOwnership(
    clientId,
    input.applicationId,
  );

  // Only accepted applications can be reviewed.

  verifyReviewEligibility(application);

  // Prevent duplicate review.

  if (application.review) {
    throw new ApiError(409, "You have already reviewed this application");
  }

  try {
    const review = await prisma.employeeReview.create({
      data: {
        applicationId: application.id,

        rating: input.rating,

        comment: input.comment ?? null,
      },

      select: privateReviewSelect,
    });

    return review;
  } catch (error) {
    // Handle duplicate submissions,
    // including simultaneous API requests.

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "You have already reviewed this application");
    }

    // Application may have been deleted.

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw new ApiError(404, "Application no longer exists");
    }

    throw error;
  }
}

// ==========================================
// UPDATE EMPLOYEE REVIEW
// ACCESS: ORIGINAL CLIENT ONLY
// ==========================================

export async function updateEmployeeReview(
  clientId: string,
  reviewId: string,
  input: UpdateEmployeeReviewInput,
) {
  await verifyClient(clientId);

  // Verify review ownership.

  const existingReview = await prisma.employeeReview.findFirst({
    where: {
      id: reviewId,

      application: {
        job: {
          clientId,
        },
      },
    },

    select: {
      id: true,

      application: {
        select: {
          status: true,

          employee: {
            select: {
              role: true,
            },
          },
        },
      },
    },
  });

  if (!existingReview) {
    throw new ApiError(404, "Review not found or access denied");
  }

  verifyReviewEligibility(existingReview.application);

  // Update only fields provided by client.

  const data: Prisma.EmployeeReviewUpdateInput = {};

  if (input.rating !== undefined) {
    data.rating = input.rating;
  }

  if (input.comment !== undefined) {
    data.comment = input.comment;
  }

  if (Object.keys(data).length === 0) {
    throw new ApiError(400, "No review changes provided");
  }

  try {
    const updatedReview = await prisma.employeeReview.update({
      where: {
        id: existingReview.id,

        application: {
          status: "ACCEPTED",

          job: {
            clientId,
          },
        },
      },

      data,

      select: privateReviewSelect,
    });

    return updatedReview;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new ApiError(404, "Review is no longer available for editing");
    }

    throw error;
  }
}

// ==========================================
// GET REVIEW BY APPLICATION ID
// ACCESS: CLIENT ONLY
// ==========================================

export async function getReviewByApplication(
  clientId: string,
  applicationId: string,
) {
  await verifyClient(clientId);

  await verifyApplicationOwnership(clientId, applicationId);

  const review = await prisma.employeeReview.findFirst({
    where: {
      applicationId,

      application: {
        job: {
          clientId,
        },
      },
    },

    select: privateReviewSelect,
  });

  return review;
}

// ==========================================
// GET MY REVIEWS
// ACCESS: CLIENT ONLY
// ==========================================

export async function getMyReviews(
  clientId: string,
  query: EmployeeReviewQuery,
) {
  await verifyClient(clientId);

  const { page, limit, skip } = getPagination(query);

  const where: Prisma.EmployeeReviewWhereInput = {
    application: {
      job: {
        clientId,
      },
    },
  };

  const [reviews, total] = await prisma.$transaction([
    prisma.employeeReview.findMany({
      where,

      select: privateReviewSelect,

      orderBy: [
        {
          createdAt: "desc",
        },
        {
          id: "desc",
        },
      ],

      skip,
      take: limit,
    }),

    prisma.employeeReview.count({
      where,
    }),
  ]);

  return {
    items: reviews,

    pagination: createPagination(page, limit, total),
  };
}

// ==========================================
// GET PUBLIC EMPLOYEE REVIEWS
// ACCESS: PUBLIC
// ==========================================

export async function getEmployeeReviews(
  employeeId: string,
  query: EmployeeReviewQuery,
) {
  await verifyEmployee(employeeId);

  const { page, limit, skip } = getPagination(query);

  const where = getPublicReviewWhere(employeeId);

  const [reviews, total] = await prisma.$transaction([
    prisma.employeeReview.findMany({
      where,

      select: publicReviewSelect,

      orderBy: [
        {
          createdAt: "desc",
        },
        {
          id: "desc",
        },
      ],

      skip,
      take: limit,
    }),

    prisma.employeeReview.count({
      where,
    }),
  ]);

  // Return public-safe review information.
  // Do not expose private application data.

  const items = reviews.map((review) => ({
    id: review.id,

    rating: review.rating,
    comment: review.comment,

    createdAt: review.createdAt,
    updatedAt: review.updatedAt,

    reviewer: {
      name: review.application.job.client.name,

      avatarUrl: review.application.job.client.avatarUrl,
    },
  }));

  return {
    items,

    pagination: createPagination(page, limit, total),
  };
}

// ==========================================
// GET EMPLOYEE RATING SUMMARY
// ACCESS: PUBLIC
// ==========================================

export async function getEmployeeReviewSummary(employeeId: string) {
  const employee = await verifyEmployee(employeeId);

  const where = getPublicReviewWhere(employeeId);

  // Group reviews by star rating.

  const groupedRatings = await prisma.employeeReview.groupBy({
    by: ["rating"],

    where,

    _count: {
      _all: true,
    },

    orderBy: {
      rating: "desc",
    },
  });

  // Initialize all rating values.

  const ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  let totalReviews = 0;
  let totalRating = 0;

  for (const item of groupedRatings) {
    const rating = item.rating;
    const count = item._count._all;

    if (
      rating === 1 ||
      rating === 2 ||
      rating === 3 ||
      rating === 4 ||
      rating === 5
    ) {
      ratingDistribution[rating] = count;

      totalReviews += count;

      totalRating += rating * count;
    }
  }

  // Calculate average rating.

  const averageRating =
    totalReviews > 0 ? Number((totalRating / totalReviews).toFixed(1)) : 0;

  // Calculate percentage for each rating.

  const ratingPercentages = {
    5: getRatingPercentage(ratingDistribution[5], totalReviews),

    4: getRatingPercentage(ratingDistribution[4], totalReviews),

    3: getRatingPercentage(ratingDistribution[3], totalReviews),

    2: getRatingPercentage(ratingDistribution[2], totalReviews),

    1: getRatingPercentage(ratingDistribution[1], totalReviews),
  };

  return {
    employee,

    averageRating,

    totalReviews,

    ratingDistribution,

    ratingPercentages,

    hasReviews: totalReviews > 0,
  };
}

// ==========================================
// RATING PERCENTAGE HELPER
// ==========================================

function getRatingPercentage(count: number, total: number): number {
  if (total === 0) {
    return 0;
  }

  return Number(((count / total) * 100).toFixed(1));
}
