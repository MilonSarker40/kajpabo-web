import HeroSection from "@/components/home/HeroSection";
import StatsSection from "@/components/home/StatsSection";
import OpportunitySection from "@/components/home/OpportunitySection";
import CategorySection from "@/components/home/CategorySection";
import FeaturedJobs from "@/components/home/FeaturedJobs";
import FeaturedProjects from "@/components/home/FeaturedProjects";
import FeaturedSkillServices from "@/components/home/FeaturedSkillServices";
import BenefitsSection from "@/components/home/BenefitsSection";
import HowItWorks from "@/components/home/HowItWorks";
import CTASection from "@/components/home/CTASection";
import { fetchPublicApi } from "@/lib/server-api";

export const dynamic = "force-dynamic";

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
  _count?: { jobs?: number };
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
  category?: { id: string; name: string; slug: string } | null;
  client?: { name?: string | null } | null;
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
  _count?: { proposals?: number };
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
    profile?: { headline?: string | null } | null;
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

function toNullableNumber(
  value: string | number | null | undefined,
): number | null {
  if (value == null || (typeof value === "string" && !value.trim()))
    return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
function formatMoneyRange(
  min: string | number | null | undefined,
  max: string | number | null | undefined,
  currency = "BDT",
): string {
  const format = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 });
  const symbol = currency === "BDT" ? "৳" : currency + " ";
  const minimum = toNullableNumber(min),
    maximum = toNullableNumber(max);
  if (minimum == null && maximum == null) return "Negotiable";
  if (minimum != null && maximum != null)
    return minimum === maximum
      ? symbol + format.format(minimum)
      : symbol +
          format.format(minimum) +
          " – " +
          symbol +
          format.format(maximum);
  if (minimum != null) return "From " + symbol + format.format(minimum);
  return "Up to " + symbol + format.format(maximum!);
}
function formatRelativeDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently posted";
  const days = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 86_400_000),
  );
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return days + " days ago";
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? "1 week ago" : weeks + " weeks ago";
  }
  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function HomePage() {
  const [stats, categories, jobsResult, projectsResult, skillsResult] =
    await Promise.all([
      fetchPublicApi<HomeStats>("/public/stats", {
        totalJobs: 0,
        totalEmployees: 0,
        totalClients: 0,
        totalProjects: 0,
      }),
      fetchPublicApi<ApiCategory[]>("/job-categories/active", []),
      fetchPublicApi<Paginated<ApiJob>>("/jobs?page=1&limit=4", { items: [] }),
      fetchPublicApi<Paginated<ApiProject>>("/projects?page=1&limit=3", {
        items: [],
      }),
      fetchPublicApi<Paginated<ApiSkillService>>("/skills?page=1&limit=8", {
        items: [],
      }),
    ]);
  const categoryItems = categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    jobsCount: category._count?.jobs ?? 0,
  }));
  const jobItems = jobsResult.items.map((job) => ({
    id: job.id,
    slug: job.slug || job.id,
    title: job.title,
    description:
      job.description?.trim() ||
      "Explore this job opportunity and apply today.",
    companyId: job.companyId,
    company: job.company ?? null,
    companyName: job.company?.name || job.client?.name || "Employer",
    categoryName: job.category?.name || null,
    location: job.district || "Bangladesh",
    jobType: job.employmentType.replaceAll("_", " "),
    salary: formatMoneyRange(job.salaryMin, job.salaryMax, job.salaryCurrency),
    createdAt: formatRelativeDate(job.publishedAt || job.createdAt),
    skills: Array.isArray(job.skills) ? job.skills : [],
  }));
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
    skills: Array.isArray(project.skills) ? project.skills : [],
  }));
  const skillItems = skillsResult.items.map((skill) => ({
    id: skill.id,
    title: skill.title,
    slug: skill.slug || skill.id,
    category: skill.category,
    description:
      skill.description || "Professional service available on KajPabo.",
    skills: Array.isArray(skill.skills) ? skill.skills : [],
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
  return (
    <>
      <HeroSection />
      <StatsSection stats={stats} />
      <OpportunitySection />
      <CategorySection categories={categoryItems} />
      <FeaturedJobs jobs={jobItems} />
      <FeaturedProjects projects={projectItems} />
      <FeaturedSkillServices services={skillItems} />
      <BenefitsSection />
      <HowItWorks />
      <CTASection />
    </>
  );
}
