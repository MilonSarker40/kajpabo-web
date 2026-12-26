import Link from "next/link";
import { BriefcaseBusiness, Mail, MapPin } from "lucide-react";
const footerLinks = {
  Platform: [
    { label: "Find Jobs", href: "/jobs" },
    { label: "Find Projects", href: "/projects" },
    { label: "Find Employees", href: "/employees" },
    { label: "Browse Skills", href: "/skills" },
    { label: "Companies", href: "/companies" },
  ],
  Company: [
    { label: "About Us", href: "/about" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "Contact", href: "/contact" },
    { label: "Blog", href: "/blog" },
  ],
  Support: [
    { label: "Help Center", href: "/help" },
    { label: "FAQs", href: "/faqs" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms & Conditions", href: "/terms" },
  ],
};
export default function Footer() {
  return (
    <footer className="bg-[#19172b] text-white">
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-6 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.65fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-lg bg-violet-700 text-white">
                <BriefcaseBusiness size={22} />
              </span>
              <span className="text-2xl font-extrabold tracking-tight">
                Kaj<span className="text-violet-300">Pabo</span>
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-7 text-slate-300">
              Find work, discover talented professionals and grow your career
              with KajPabo AI.
            </p>
            <a
              href="mailto:support@kajpabo.com"
              className="mt-5 flex items-center gap-2 text-sm text-slate-300 hover:text-white"
            >
              <Mail size={16} className="text-violet-300" />
              support@kajpabo.com
            </a>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-300">
              <MapPin size={16} className="text-violet-300" />
              Bangladesh
            </p>
          </div>
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h3 className="mb-4 font-semibold">{title}</h3>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-slate-300 transition hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-5 text-xs text-slate-400 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} KajPabo AI. All rights reserved.</p>
          <p>Built for better opportunities.</p>
        </div>
      </div>
    </footer>
  );
}
