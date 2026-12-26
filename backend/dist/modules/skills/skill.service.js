"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSkill = createSkill;
exports.getSkills = getSkills;
exports.getSkillById = getSkillById;
exports.updateSkill = updateSkill;
exports.deleteSkill = deleteSkill;
exports.getMySkills = getMySkills;
const node_crypto_1 = require("node:crypto");
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
async function createSkill(userId, input) {
    const slug = `${input.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${(0, node_crypto_1.randomUUID)().slice(0, 8)}`;
    return prisma_1.prisma.skillService.create({
        data: {
            ...input,
            slug,
            userId,
            status: "PENDING",
        },
    });
}
async function getSkills(page, limit, q, category) {
    const where = {
        status: "APPROVED",
        ...(q && {
            OR: [
                { title: { contains: q, mode: "insensitive" } },
                { description: { contains: q, mode: "insensitive" } },
            ],
        }),
        ...(category && {
            category: { equals: category, mode: "insensitive" },
        }),
    };
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.skillService.findMany({
            where,
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        profile: {
                            select: {
                                headline: true,
                                district: true,
                                skills: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma_1.prisma.skillService.count({ where }),
    ]);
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
async function getSkillById(id) {
    const skill = await prisma_1.prisma.skillService.findFirst({
        where: {
            OR: [{ id }, { slug: id }],
            status: "APPROVED",
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    profile: {
                        select: {
                            headline: true,
                            district: true,
                            skills: true,
                        },
                    },
                },
            },
        },
    });
    if (!skill) {
        throw new api_error_1.ApiError(404, "Skill service not found");
    }
    return skill;
}
async function updateSkill(userId, id, input) {
    const skill = await prisma_1.prisma.skillService.findFirst({
        where: { id, userId },
    });
    if (!skill) {
        throw new api_error_1.ApiError(404, "Skill service not found");
    }
    if (skill.status === "APPROVED") {
        return prisma_1.prisma.skillService.update({
            where: { id },
            data: {
                ...input,
                status: "PENDING",
            },
        });
    }
    return prisma_1.prisma.skillService.update({
        where: { id },
        data: input,
    });
}
async function deleteSkill(userId, id) {
    const result = await prisma_1.prisma.skillService.deleteMany({
        where: { id, userId },
    });
    if (result.count === 0) {
        throw new api_error_1.ApiError(404, "Skill service not found");
    }
    return { message: "Skill service deleted successfully" };
}
async function getMySkills(userId) {
    return prisma_1.prisma.skillService.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
    });
}
//# sourceMappingURL=skill.service.js.map