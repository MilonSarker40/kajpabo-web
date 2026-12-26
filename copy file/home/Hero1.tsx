import {
  BriefcaseBusiness,
  Search,
  MapPin,
  Code2,
  Palette,
  BarChart3,
  Users,
  Award,
} from "lucide-react";

/* Hero visual */
<div className="relative hidden min-h-[470px] items-center justify-center lg:flex">
  {/* Background circles */}
  <div className="absolute size-[420px] rounded-full border border-white/10" />
  <div className="absolute size-[330px] rounded-full border border-white/10" />
  <div className="absolute size-[230px] rounded-full bg-indigo/10 blur-3xl" />

  {/* Floating Job Badge */}
  <div className="absolute left-0 top-16 z-20 rounded-2xl border border-white/20 bg-white/10 p-4 shadow-xl backdrop-blur-xl">
    <div className="flex items-center gap-3">
      <div className="flex size-11 items-center justify-center rounded-xl bg-green-500/20 text-green-300">
        <BriefcaseBusiness size={22} />
      </div>
      <div>
        <p className="text-sm font-bold text-white">5,000+ Jobs</p>
        <p className="text-xs text-slate-300">Available Opportunities</p>
      </div>
    </div>
  </div>

  {/* Main Job Search Card */}
  <div className="relative z-10 w-full max-w-[390px] rounded-3xl border border-white/20 bg-white p-6 shadow-2xl">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">
          Find Your Dream Job
        </p>
        <h3 className="mt-1 text-2xl font-extrabold text-slate-900">
          Explore Jobs
        </h3>
      </div>

      <div className="flex size-12 items-center justify-center rounded-xl bg-indigo text-white">
        <Search size={23} />
      </div>
    </div>

    {/* Search Box */}
    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-3">
        <Search size={19} className="text-indigo" />
        <span className="text-sm text-slate-500">
          Job title, skills or company...
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3 border-t border-slate-200 pt-3">
        <MapPin size={18} className="text-indigo" />
        <span className="text-sm text-slate-500">Location: Bangladesh</span>
      </div>

      <button className="mt-4 w-full rounded-lg bg-indigo py-3 text-sm font-bold text-white transition hover:bg-indigo-700">
        Search Jobs
      </button>
    </div>

    {/* Job Listings */}
    <div className="mt-6">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="font-bold text-slate-900">Featured Jobs</h4>
        <span className="text-xs font-semibold text-indigo">View All</span>
      </div>

      <div className="space-y-3">
        {/* Job 1 */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo/30">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <Code2 size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">
              Frontend Developer
            </p>
            <p className="mt-1 text-xs text-slate-500">Tech Company · Remote</p>
          </div>

          <span className="rounded-lg bg-green-50 px-2 py-1 text-xs font-semibold text-green-600">
            Full-time
          </span>
        </div>

        {/* Job 2 */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo/30">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <Palette size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">
              UI/UX Designer
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Creative Studio · Dhaka
            </p>
          </div>

          <span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-600">
            Remote
          </span>
        </div>

        {/* Job 3 */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-indigo/30">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
            <BarChart3 size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">
              Digital Marketing
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Marketing Agency · Dhaka
            </p>
          </div>

          <span className="rounded-lg bg-purple-50 px-2 py-1 text-xs font-semibold text-purple-600">
            Part-time
          </span>
        </div>
      </div>
    </div>

    {/* Footer */}
    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
      <div>
        <p className="text-lg font-extrabold text-slate-900">1,200+</p>
        <p className="text-xs text-slate-500">Companies Hiring</p>
      </div>

      <div className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-2">
        <span className="size-2 rounded-full bg-green-500" />
        <span className="text-xs font-semibold text-green-700">Hiring Now</span>
      </div>
    </div>
  </div>

  {/* Floating Candidate Badge */}
  <div className="absolute -right-2 top-28 z-20 rounded-2xl border border-white/20 bg-white/10 p-4 shadow-xl backdrop-blur-xl">
    <div className="flex items-center gap-3">
      <div className="flex size-10 items-center justify-center rounded-full bg-green-500/20 text-green-300">
        <Users size={20} />
      </div>
      <div>
        <p className="text-sm font-bold text-white">For Everyone</p>
        <p className="text-xs text-slate-300">Build Your Career</p>
      </div>
    </div>
  </div>

  {/* Floating Success Badge */}
  <div className="absolute -bottom-1 left-2 z-20 flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 p-4 shadow-xl backdrop-blur-xl">
    <div className="flex size-10 items-center justify-center rounded-xl bg-yellow-400/20 text-yellow-300">
      <Award size={21} />
    </div>
    <div>
      <p className="text-sm font-bold text-white">Your Career Starts Here</p>
      <p className="text-xs text-slate-300">Discover New Opportunities</p>
    </div>
  </div>
</div>;
