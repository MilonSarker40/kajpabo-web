"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicProfile = exports.updateProfileProgress = exports.updateMyProfile = exports.getMyProfile = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
const getEmployeeProfile = async (userId) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            role: true,
            status: true,
        },
    });
    if (!user) {
        throw new api_error_1.ApiError(404, "User not found");
    }
    if (user.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Only employees can manage employee profiles");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    return user;
};
// Server-side profile completion calculation
function calculateProfileCompletion(profile) {
    const hasEducation = Array.isArray(profile.education) && profile.education.length > 0;
    const hasExperience = Array.isArray(profile.experience) && profile.experience.length > 0;
    return Boolean(profile.headline?.trim() &&
        profile.summary?.trim() &&
        profile.district?.trim() &&
        profile.skills.length > 0 &&
        (hasEducation || hasExperience));
}
// Get logged-in user's profile
const getMyProfile = async (userId) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            avatarUrl: true,
            status: true,
            profile: true,
            resumes: {
                orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
            },
        },
    });
    if (!user) {
        throw new api_error_1.ApiError(404, "User not found");
    }
    if (user.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Employee profile not available");
    }
    return user;
};
exports.getMyProfile = getMyProfile;
// Update logged-in user's profile
const updateMyProfile = async (userId, input) => {
    await getEmployeeProfile(userId);
    const { headline, summary, dateOfBirth, district, address, skills, education, experience, portfolioUrl, availability, draftData, } = input;
    const data = {
        userId,
    };
    if (headline !== undefined)
        data.headline = headline;
    if (summary !== undefined)
        data.summary = summary;
    if (dateOfBirth !== undefined)
        data.dateOfBirth = dateOfBirth;
    if (district !== undefined)
        data.district = district;
    if (address !== undefined)
        data.address = address;
    if (skills !== undefined)
        data.skills = skills;
    if (portfolioUrl !== undefined)
        data.portfolioUrl = portfolioUrl;
    if (availability !== undefined)
        data.availability = availability;
    if (education !== undefined) {
        data.education =
            education === null ? client_1.Prisma.DbNull : education;
    }
    if (experience !== undefined) {
        data.experience =
            experience === null
                ? client_1.Prisma.DbNull
                : experience;
    }
    if (draftData !== undefined) {
        data.draftData =
            draftData === null ? client_1.Prisma.DbNull : draftData;
    }
    const profile = await prisma_1.prisma.profile.upsert({
        where: { userId },
        create: data,
        update: data,
    });
    const profileCompleted = calculateProfileCompletion(profile);
    const updatedProfile = await prisma_1.prisma.profile.update({
        where: { userId },
        data: {
            profileCompleted,
        },
    });
    return updatedProfile;
};
exports.updateMyProfile = updateMyProfile;
// Update profile progress
const updateProfileProgress = async (userId, input) => {
    await getEmployeeProfile(userId);
    const profile = await prisma_1.prisma.profile.upsert({
        where: { userId },
        create: {
            userId,
            completedSteps: input.completedSteps,
            profileCompleted: false,
        },
        update: {
            completedSteps: input.completedSteps,
        },
    });
    const profileCompleted = calculateProfileCompletion(profile);
    return prisma_1.prisma.profile.update({
        where: { userId },
        data: {
            profileCompleted,
        },
    });
};
exports.updateProfileProgress = updateProfileProgress;
// Get public employee profile
const getPublicProfile = async (userId) => {
    const user = await prisma_1.prisma.user.findFirst({
        where: {
            id: userId,
            role: "EMPLOYEE",
            status: "ACTIVE",
        },
        select: {
            id: true,
            name: true,
            avatarUrl: true,
            createdAt: true,
            profile: {
                select: {
                    headline: true,
                    summary: true,
                    district: true,
                    address: true,
                    skills: true,
                    education: true,
                    experience: true,
                    portfolioUrl: true,
                    availability: true,
                    profileCompleted: true,
                },
            },
        },
    });
    if (!user || !user.profile) {
        throw new api_error_1.ApiError(404, "Employee profile not found");
    }
    return user;
};
exports.getPublicProfile = getPublicProfile;
//# sourceMappingURL=profile.service.js.map