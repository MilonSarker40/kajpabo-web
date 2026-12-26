import Link from "next/link";

import { BriefcaseBusiness, Mail, MapPin, Phone } from "lucide-react";

import { FaFacebookF, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";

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
    { label: "How It Works", href: "/how-it-works" },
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

const socialLinks = [
  {
    label: "Facebook",
    icon: FaFacebookF,
    href: "#",
  },
  {
    label: "LinkedIn",
    icon: FaLinkedinIn,
    href: "#",
  },
  {
    label: "X",
    icon: FaXTwitter,
    href: "#",
  },
];

export default function Footer() {
  return (
    <footer className="bg-primary text-gray-300">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="mb-5 inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo text-white">
                <BriefcaseBusiness size={22} />
              </span>

              <span className="text-xl font-extrabold text-white">KajPabo</span>
            </Link>

            <p className="max-w-sm text-sm leading-7 text-white/60">
              Connect with the right opportunities, discover talented
              professionals, and grow your career with KajPabo AI.
            </p>

            {/* Social Links */}
            <div className="mt-6 flex items-center gap-3">
              {socialLinks.map((social) => {
                const Icon = social.icon;

                return (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:border-indigo hover:bg-indigo hover:text-white"
                  >
                    <Icon size={18} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Link Groups */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h3 className="mb-5 text-sm font-bold text-white">{title}</h3>

              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/60 transition hover:text-indigo-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Contact */}
        <div className="mt-12 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-3">
          <div className="flex items-center gap-3 text-sm text-white/60">
            <Mail size={17} className="text-indigo-300" />
            support@kajpabo.com
          </div>

          <div className="flex items-center gap-3 text-sm text-white/60">
            <Phone size={17} className="text-indigo-300" />
            Contact Support
          </div>

          <div className="flex items-center gap-3 text-sm text-white/60">
            <MapPin size={17} className="text-indigo-300" />
            Bangladesh
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-sm text-white/50 sm:flex-row">
          <p>© {new Date().getFullYear()} KajPabo AI. All rights reserved.</p>

          <p>Built for better opportunities.</p>
        </div>
      </div>
    </footer>
  );
}
