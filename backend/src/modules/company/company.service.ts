import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import type {
  CreateCompanyInput,
  UpdateCompanyInput,
} from "./company.validation";

// ==========================================
// HELPERS
// ==========================================

function makeSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return slug || "company";
}

function createLogoUrl(filename: string): string {
  const safeFilename = path.basename(filename);

  if (
    !filename ||
    safeFilename !== filename ||
    safeFilename === "." ||
    safeFilename === ".."
  ) {
    throw new ApiError(400, "Invalid company logo filename");
  }

  return `/uploads/company-logos/${safeFilename}`;
}

function getLogoPath(logoUrl: string): string | null {
  const prefix = "/uploads/company-logos/";

  if (!logoUrl.startsWith(prefix)) return null;

  const filename = logoUrl.slice(prefix.length);

  if (
    !filename ||
    filename !== path.basename(filename) ||
    filename === "." ||
    filename === ".."
  ) {
    return null;
  }

  return path.join(process.cwd(), "uploads", "company-logos", filename);
}

async function deleteLogoFile(logoUrl: string | null): Promise<void> {
  if (!logoUrl) return;

  const filePath = getLogoPath(logoUrl);
  if (!filePath) return;

  try {
    await fs.unlink(filePath);
  } catch (error) {
    const fileError = error as NodeJS.ErrnoException;

    if (fileError.code !== "ENOENT") throw error;
  }
}

export async function removeUploadedLogo(filename: string): Promise<void> {
  const safeFilename = path.basename(filename);

  if (
    !filename ||
    safeFilename !== filename ||
    safeFilename === "." ||
    safeFilename === ".."
  ) {
    return;
  }

  const filePath = path.join(
    process.cwd(),
    "uploads",
    "company-logos",
    safeFilename,
  );

  try {
    await fs.unlink(filePath);
  } catch (error) {
    const fileError = error as NodeJS.ErrnoException;

    if (fileError.code !== "ENOENT") throw error;
  }
}

// ==========================================
// GET ALL COMPANIES OF LOGGED-IN CLIENT
// ==========================================

export async function getMyCompanies(userId: string) {
  return prisma.company.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

// ==========================================
// GET SINGLE COMPANY BY ID
// ==========================================

export async function getCompanyById(userId: string, companyId: string) {
  const company = await prisma.company.findFirst({
    where: {
      id: companyId,
      userId,
    },
  });

  if (!company) {
    throw new ApiError(404, "Company profile not found");
  }

  return company;
}

// ==========================================
// CREATE COMPANY
// ==========================================

export async function createCompany(
  userId: string,
  data: CreateCompanyInput,
  logoFilename?: string,
) {
  const slug = `${makeSlug(data.name)}-${crypto.randomUUID().slice(0, 8)}`;

  const logoUrl = logoFilename ? createLogoUrl(logoFilename) : null;

  return prisma.company.create({
    data: {
      userId,
      name: data.name,
      slug,
      description: data.description || null,
      website: data.website || null,
      industry: data.industry || null,
      size: data.size || null,
      address: data.address || null,
      district: data.district || null,
      logoUrl,
    },
  });
}

// ==========================================
// UPDATE COMPANY BY ID
// ==========================================

export async function updateCompany(
  userId: string,
  companyId: string,
  data: UpdateCompanyInput,
) {
  const existingCompany = await prisma.company.findFirst({
    where: {
      id: companyId,
      userId,
    },
  });

  if (!existingCompany) {
    throw new ApiError(404, "Company profile not found");
  }

  return prisma.company.update({
    where: {
      id: companyId,
    },
    data: {
      ...data,
      ...(data.name !== undefined && {
        name: data.name,
        slug: `${makeSlug(data.name)}-${crypto.randomUUID().slice(0, 8)}`,
      }),
      description: data.description === "" ? null : data.description,
      website: data.website === "" ? null : data.website,
      industry: data.industry === "" ? null : data.industry,
      size: data.size === "" ? null : data.size,
      address: data.address === "" ? null : data.address,
      district: data.district === "" ? null : data.district,
    },
  });
}

// ==========================================
// DELETE COMPANY BY ID
// ==========================================

export async function deleteCompany(userId: string, companyId: string) {
  const existingCompany = await prisma.company.findFirst({
    where: {
      id: companyId,
      userId,
    },
  });

  if (!existingCompany) {
    throw new ApiError(404, "Company profile not found");
  }

  // Delete database record first.
  const deletedCompany = await prisma.company.delete({
    where: {
      id: companyId,
    },
  });

  // Remove logo file after successful deletion.
  await deleteLogoFile(existingCompany.logoUrl).catch(() => undefined);

  return deletedCompany;
}

// ==========================================
// UPLOAD / REPLACE COMPANY LOGO BY ID
// ==========================================

export async function uploadCompanyLogo(
  userId: string,
  companyId: string,
  filename: string,
) {
  const company = await prisma.company.findFirst({
    where: {
      id: companyId,
      userId,
    },
  });

  if (!company) {
    throw new ApiError(404, "Company profile not found");
  }

  const newLogoUrl = createLogoUrl(filename);

  const updatedCompany = await prisma.company.update({
    where: { id: companyId },
    data: { logoUrl: newLogoUrl },
  });

  if (company.logoUrl && company.logoUrl !== newLogoUrl) {
    await deleteLogoFile(company.logoUrl).catch(() => undefined);
  }

  return updatedCompany;
}

// ==========================================
// DELETE COMPANY LOGO BY ID
// ==========================================

export async function deleteCompanyLogo(userId: string, companyId: string) {
  const company = await prisma.company.findFirst({
    where: {
      id: companyId,
      userId,
    },
  });

  if (!company) {
    throw new ApiError(404, "Company profile not found");
  }

  if (!company.logoUrl) {
    throw new ApiError(404, "Company logo not found");
  }

  const oldLogoUrl = company.logoUrl;

  const updatedCompany = await prisma.company.update({
    where: { id: companyId },
    data: { logoUrl: null },
  });

  await deleteLogoFile(oldLogoUrl).catch(() => undefined);

  return updatedCompany;
}
