import { FileCheck, FileText, MessagesSquare, Target } from "lucide-react";
import { container, section, SectionHeading } from "./HomeUI.tsx";
const benefits = [
  {
    title: "Simple applications",
    description: "Discover relevant jobs and apply from one place.",
    icon: FileCheck,
  },
  {
    title: "Professional CV tools",
    description: "Prepare a resume that highlights your strengths.",
    icon: FileText,
  },
  {
    title: "Direct communication",
    description: "Connect with employers and professionals.",
    icon: MessagesSquare,
  },
  {
    title: "Skill-based opportunities",
    description: "Showcase your abilities and find relevant work.",
    icon: Target,
  },
];
export default function BenefitsSection() {
  return (
    <section className={section + " border-y border-slate-100 bg-slate-50/70"}>
      <div className={container}>
        <SectionHeading
          title="Built for the way you work."
          description="The tools you need to take your next step."
        />
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {benefits.map(({ title, description, icon: Icon }) => (
            <div key={title}>
              <span className="flex size-11 items-center justify-center rounded-xl border border-violet-100 bg-white text-violet-700">
                <Icon size={23} />
              </span>
              <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
