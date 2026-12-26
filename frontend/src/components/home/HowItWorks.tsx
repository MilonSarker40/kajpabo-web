import Link from "next/link";
import { UserPlus, Search, Handshake } from "lucide-react";
import { container, section, primary } from "./HomeUI";
const steps = [
  {
    title: "Create your profile",
    description:
      "Register as an employee or client and introduce your skills or business.",
    icon: UserPlus,
  },
  {
    title: "Find opportunities",
    description:
      "Browse jobs, discover projects or connect with talented professionals.",
    icon: Search,
  },
  {
    title: "Start working",
    description: "Apply for jobs, submit proposals or find the right team.",
    icon: Handshake,
  },
];
export default function HowItWorks() {
  return (
    <section id="how-it-works" className={section + " scroll-mt-24 bg-white"}>
      <div className={container}>
        <div className="mx-auto mb-10 max-w-xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Your next chapter in three steps.
          </h2>
          <p className="mt-2 text-slate-600">Getting started is simple.</p>
        </div>
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map(({ title, description, icon: Icon }, i) => (
            <li
              key={title}
              className="relative rounded-2xl border border-slate-200 p-6 text-center"
            >
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <Icon size={27} />
              </div>
              <p className="mt-5 text-xs font-semibold text-violet-700">
                Step {i + 1}
              </p>
              <h3 className="mt-2 text-lg font-bold text-slate-950">{title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-600">
                {description}
              </p>
            </li>
          ))}
        </ol>
        <div className="mt-8 text-center">
          <Link href="/register" className={primary}>
            Get started
          </Link>
        </div>
      </div>
    </section>
  );
}
