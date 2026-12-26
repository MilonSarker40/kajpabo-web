"use client";

import { useEffect, use } from "react";
import { useCompanyStore } from "@/modules/company/company.store";
import CompanyForm from "@/components/company-profile/CompanyForm";
import { Loader2 } from "lucide-react";

interface EditCompanyPageProps {
  params: Promise<{ id: string }>;
}

export default function EditCompanyPage({ params }: EditCompanyPageProps) {
  const { id } = use(params);

  const { selectedCompany, loading, error, fetchCompany } = useCompanyStore();

  useEffect(() => {
    void fetchCompany(id).catch(() => {
      // Error is available from Zustand.
    });
  }, [id, fetchCompany]);

  if (loading || selectedCompany?.id !== id) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (error || !selectedCompany) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {error || "Company not found."}
      </div>
    );
  }

  return <CompanyForm company={selectedCompany} />;
}
