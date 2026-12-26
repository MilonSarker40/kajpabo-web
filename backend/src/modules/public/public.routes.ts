import { Router } from "express";
import { prisma } from "../../config/prisma";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// Public, aggregate-only homepage statistics. No personal user data is exposed.
router.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    const [totalJobs, totalEmployees, totalClients, totalProjects] =
      await prisma.$transaction([
        prisma.job.count({ where: { status: "PUBLISHED" } }),
        prisma.user.count({ where: { role: "EMPLOYEE", status: "ACTIVE" } }),
        prisma.user.count({ where: { role: "CLIENT", status: "ACTIVE" } }),
        prisma.project.count({ where: { status: "OPEN" } }),
      ]);

    return res.status(200).json({
      success: true,
      message: "Public homepage statistics fetched successfully",
      data: { totalJobs, totalEmployees, totalClients, totalProjects },
    });
  }),
);

export default router;
