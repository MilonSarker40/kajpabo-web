import HeroSection from "@/components/home/HeroSection";
import StatsSection from "@/components/home/StatsSection";
import CategorySection from "@/components/home/CategorySection";
import FeaturedJobs from "@/components/home/FeaturedJobs";
import FeaturedProjects from "@/components/home/FeaturedProjects";
import FeaturedSkillServices from "@/components/home/FeaturedSkillServices";
import PopularSkills from "@/components/home/PopularSkills";
import HowItWorks from "@/components/home/HowItWorks";
import CTASection from "@/components/home/CTASection";

import { fetchPublicApi } from "@/lib/server-api";

export const dynamic = "force-dynamic";

// ==========================================
// TYPES
// ==========================================

interface HomeStats {
  totalJobs: number;
  totalEmployees: number;
  totalClients: number;
  totalProjects: number;
}

interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  _count?: {
    jobs?: number;
  };
}

interface ApiCompany {
  id: string;
  name: string;
  logoUrl?: string | null;
  website?: string | null;
  industry?: string | null;
  size?: string | null;
  district?: string | null;
  verified?: boolean;
}

interface ApiJob {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  companyId?: string | null;
  district?: string | null;
  employmentType: string;
  salaryMin?: string | number | null;
  salaryMax?: string | number | null;
  salaryCurrency?: string;
  publishedAt?: string | null;
  createdAt: string;
  skills?: string[];

  company?: ApiCompany | null;

  category?: {
    id: string;
    name: string;
    slug: string;
  } | null;

  client?: {
    name?: string | null;
  } | null;
}

interface ApiProject {
  id: string;
  title: string;
  description: string;
  category?: string | null;
  skills: string[];
  budgetMin?: string | number | null;
  budgetMax?: string | number | null;
  currency?: string;
  _count?: {
    proposals?: number;
  };
}

interface ApiSkillService {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  skills: string[];

  experience?: string | null;

  hourlyRate?: string | number | null;
  fixedPrice?: string | number | null;

  currency?: string;
  pricingType?: string | null;
  isNegotiable?: boolean;

  workMode?: string | null;
  district?: string | null;
  deliveryDays?: number | null;

  coverImageUrl?: string | null;

  user?: {
    name?: string | null;
    profile?: {
      headline?: string | null;
    } | null;
  } | null;
}

interface Paginated<T> {
  items: T[];

  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ==========================================
// HELPERS
// ==========================================

function toNullableNumber(
  value: string | number | null | undefined,
): number | null {
  if (value == null || value === "") {
    return null;
  }

  const parsedValue = Number(value);

  return Number.isFinite(parsedValue) ? parsedValue : null;
}

function formatMoneyRange(
  min: string | number | null | undefined,
  max: string | number | null | undefined,
  currency = "BDT",
): string {
  const formatter = new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 0,
  });

  const symbol = currency === "BDT" ? "৳" : `${currency} `;

  const minimum = min == null ? null : Number(min);
  const maximum = max == null ? null : Number(max);

  if (minimum == null && maximum == null) {
    return "Negotiable";
  }

  if (minimum != null && maximum != null) {
    return `${symbol}${formatter.format(minimum)} - ${symbol}${formatter.format(maximum)}`;
  }

  if (minimum != null) {
    return `From ${symbol}${formatter.format(minimum)}`;
  }

  return `Up to ${symbol}${formatter.format(maximum as number)}`;
}

function formatRelativeDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recently posted";
  }

  const days = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 86_400_000),
  );

  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ==========================================
// HOME PAGE
// ==========================================

export default async function HomePage() {
  // Fetch homepage data
  const [stats, categories, jobsResult, projectsResult, skillsResult] =
    await Promise.all([
      fetchPublicApi<HomeStats>("/public/stats", {
        totalJobs: 0,
        totalEmployees: 0,
        totalClients: 0,
        totalProjects: 0,
      }),

      fetchPublicApi<ApiCategory[]>("/job-categories/active", []),

      fetchPublicApi<Paginated<ApiJob>>("/jobs?page=1&limit=4", {
        items: [],
      }),

      fetchPublicApi<Paginated<ApiProject>>("/projects?page=1&limit=3", {
        items: [],
      }),

      fetchPublicApi<Paginated<ApiSkillService>>("/skills?page=1&limit=8", {
        items: [],
      }),
    ]);

  // ==========================================
  // CATEGORY DATA
  // ==========================================

  const categoryItems = categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    jobsCount: category._count?.jobs ?? 0,
  }));

  // ==========================================
  // JOB DATA
  // ==========================================

  const jobItems = jobsResult.items.map((job) => ({
    id: job.id,
    slug: job.slug || job.id,
    title: job.title,

    description:
      job.description?.trim() ||
      "Explore this job opportunity and apply today.",

    companyId: job.companyId,

    company: job.company
      ? {
          id: job.company.id,
          name: job.company.name,
          logoUrl: job.company.logoUrl,
          website: job.company.website,
          industry: job.company.industry,
          size: job.company.size,
          district: job.company.district,
          verified: job.company.verified,
        }
      : null,

    companyName: job.company?.name || job.client?.name || "Verified employer",

    categoryName: job.category?.name || null,

    location: job.district || "Bangladesh",

    jobType: job.employmentType.replaceAll("_", " "),

    salary: formatMoneyRange(job.salaryMin, job.salaryMax, job.salaryCurrency),

    createdAt: formatRelativeDate(job.publishedAt || job.createdAt),

    skills: Array.isArray(job.skills) ? job.skills : [],
  }));

  // ==========================================
  // PROJECT DATA
  // ==========================================

  const projectItems = projectsResult.items.map((project) => ({
    id: project.id,
    slug: project.id,
    title: project.title,
    description: project.description,

    budget: formatMoneyRange(
      project.budgetMin,
      project.budgetMax,
      project.currency,
    ),

    proposalsCount: project._count?.proposals ?? 0,

    skills: project.skills || [],
  }));

  // ==========================================
  // SKILL SERVICE DATA
  // ==========================================

  const skillItems = skillsResult.items.map((skill) => ({
    id: skill.id,
    title: skill.title,
    slug: skill.slug || skill.id,
    category: skill.category,

    description:
      skill.description || "Professional service available on KajPabo.",

    skills: skill.skills || [],

    providerName: skill.user?.name || "KajPabo professional",

    headline: skill.user?.profile?.headline || "Professional service",

    district: skill.district || null,

    workMode: skill.workMode || null,

    pricingType: skill.pricingType || null,

    hourlyRate: toNullableNumber(skill.hourlyRate),

    fixedPrice: toNullableNumber(skill.fixedPrice),

    currency: skill.currency || "BDT",

    isNegotiable: skill.isNegotiable ?? false,

    deliveryDays: skill.deliveryDays ?? null,

    coverImageUrl: skill.coverImageUrl || null,
  }));

  // ==========================================
  // POPULAR SKILLS DATA
  // ==========================================

  const popularSkillItems = skillsResult.items.map((skill) => ({
    id: skill.id,
    name: skill.title,
    slug: skill.slug || skill.id,
    category: skill.category,

    providerName: skill.user?.name || "KajPabo professional",

    headline: skill.user?.profile?.headline || "Professional service",
  }));

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <>
      <HeroSection />

      <StatsSection stats={stats} />

      <CategorySection categories={categoryItems} />

      <FeaturedJobs jobs={jobItems} />

      <FeaturedProjects projects={projectItems} />

      <FeaturedSkillServices services={skillItems} />

      <PopularSkills skills={popularSkillItems} />

      <HowItWorks />

      <CTASection />
    </>
  );
}
