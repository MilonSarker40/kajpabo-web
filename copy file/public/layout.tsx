import type { ReactNode } from "react";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";

// ==========================================
// PUBLIC LAYOUT
// ==========================================

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="min-w-0 flex-1">{children}</main>
      <Footer />
    </div>
  );
}
