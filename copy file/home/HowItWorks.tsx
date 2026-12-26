import Link from "next/link";
import { UserPlus, Search, Handshake, ArrowRight } from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Create Your Account",
    description: "Register as an Employee or Client and complete your profile.",
    icon: UserPlus,
  },
  {
    number: "02",
    title: "Find Opportunities",
    description:
      "Browse jobs, discover projects, or find talented professionals.",
    icon: Search,
  },
  {
    number: "03",
    title: "Start Working",
    description:
      "Apply for jobs, submit proposals, hire professionals and grow.",
    icon: Handshake,
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-surface-muted py-16">
      <div className="container-main">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="section-heading">How KajPabo AI Works</h2>
          <p className="section-description mt-3">
            Get started in three simple steps.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;

            return (
              <div key={step.number} className="card p-7 text-center">
                <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-light text-indigo">
                  <Icon size={28} />
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-indigo text-xs font-bold text-white">
                    {step.number}
                  </span>
                </div>

                <h3 className="mt-6 text-lg font-bold text-primary">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-muted">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Link href="/register" className="btn-primary">
            Get Started <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
