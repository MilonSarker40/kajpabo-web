import Link from "next/link";
import ProjectList from "@/components/projects/ProjectList";

export default function ProjectsPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="mb-8 rounded-3xl bg-gradient-to-r from-blue-700 to-indigo-600 px-6 py-10 text-white sm:px-10">
          <p className="text-sm font-semibold text-blue-100">
            KAJPABO AI PROJECT MARKETPLACE
          </p>

          <h1 className="mt-3 max-w-2xl text-3xl font-bold sm:text-4xl">
            Find projects that match your skills
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100">
            Explore open projects, submit proposals and work with clients.
          </p>

          <Link
            href="/dashboard/employee/projects/proposals"
            className="mt-6 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50"
          >
            My Proposals
          </Link>
        </section>

        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Browse Open Projects
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Projects approved by the admin are listed here.
          </p>
        </div>

        <ProjectList />
      </div>
    </main>
  );
}
