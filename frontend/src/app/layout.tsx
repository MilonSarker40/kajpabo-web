import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Hind_Siliguri } from "next/font/google";
import { Toaster } from "sonner";
import AuthProvider from "@/modules/auth/AuthProvider";
import "./globals.css";

// ==========================================
// ENGLISH FONT
// ==========================================

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// ==========================================
// BANGLA FONT
// ==========================================

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  variable: "--font-hind-siliguri",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

// ==========================================
// WEBSITE METADATA
// ==========================================

export const metadata: Metadata = {
  title: {
    default: "KajPabo | Jobs & Freelance Marketplace",
    template: "%s | KajPabo",
  },

  description:
    "Find jobs, hire talented employees, build your career and discover freelance opportunities with KajPabo.",
};

// ==========================================
// ROOT LAYOUT
// ==========================================

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${hindSiliguri.variable}`}
    >
      <body className="min-h-screen antialiased">
        <AuthProvider>
          {children}

          <Toaster
            position="top-right"
            richColors
            closeButton
            duration={3000}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
