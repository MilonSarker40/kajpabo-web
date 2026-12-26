"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
  Upload,
} from "lucide-react";

import { useCompanyStore } from "@/modules/company/company.store";
import type { Company, CompanyPayload } from "@/modules/company/company.types";

interface CompanyFormProps {
  company?: Company | null;
}

const initialForm: CompanyPayload = {
  name: "",
  description: "",
  website: "",
  industry: "",
  size: "",
  address: "",
  district: "",
};

export default function CompanyForm({ company = null }: CompanyFormProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    createCompany,
    updateCompany,
    uploadLogo,
    deleteLogo,
    updating,
    uploadingLogo,
    error,
    clearError,
  } = useCompanyStore();

  const [form, setForm] = useState<CompanyPayload>(initialForm);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!company) {
      setForm(initialForm);
      setLogoPreview(null);
      return;
    }

    setForm({
      name: company.name ?? "",
      description: company.description ?? "",
      website: company.website ?? "",
      industry: company.industry ?? "",
      size: company.size ?? "",
      address: company.address ?? "",
      district: company.district ?? "",
    });

    setLogoPreview(company.logoUrl);
  }, [company]);

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage("Logo size must not exceed 2 MB.");
      event.target.value = "";
      return;
    }

    setMessage("");
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    clearError();
    setMessage("");

    if (!form.name.trim()) {
      setMessage("Company name is required.");
      return;
    }

    try {
      const payload: CompanyPayload = {
        name: form.name.trim(),
        description: form.description?.trim() || null,
        website: form.website?.trim() || null,
        industry: form.industry?.trim() || null,
        size: form.size?.trim() || null,
        address: form.address?.trim() || null,
        district: form.district?.trim() || null,
      };

      let savedCompany: Company;

      if (company?.id) {
        savedCompany = await updateCompany(company.id, payload);

        if (logoFile) {
          savedCompany = await uploadLogo(company.id, logoFile);
        }
      } else {
        const formData = new FormData();

        Object.entries(payload).forEach(([key, value]) => {
          formData.append(key, value == null ? "" : String(value));
        });

        if (logoFile) {
          formData.append("logo", logoFile);
        }

        savedCompany = await createCompany(formData);
      }

      setMessage("Company profile saved successfully.");

      router.push("/dashboard/company-profile");
      router.refresh();
    } catch {
      // Zustand store keeps the API error.
    }
  };

  const handleDeleteLogo = async () => {
    if (!company?.id) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this company logo?",
    );

    if (!confirmed) return;

    try {
      await deleteLogo(company.id);
      setLogoPreview(null);
      setLogoFile(null);
      setMessage("Company logo deleted successfully.");
    } catch {
      // Zustand store keeps the API error.
    }
  };

  const removeSelectedLogo = () => {
    setLogoFile(null);
    setLogoPreview(company?.logoUrl ?? null);

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

  const labelClass = "text-sm font-semibold text-slate-700";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {company ? "Edit Company Profile" : "Create Company Profile"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {company
              ? "Update your company information."
              : "Add a new company to your account."}
          </p>
        </div>

        <Link
          href="/dashboard/company-profile"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to Companies
        </Link>
      </div>

      {(error || message) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-green-200 bg-green-50 text-green-700"
          }`}
        >
          {error || message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Building2 size={21} />
            </div>
            <div>
              <h2 className="font-bold text-slate-900">Company Information</h2>
              <p className="text-xs text-slate-500">
                Basic details about your business
              </p>
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Company Name <span className="text-red-500">*</span>
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              maxLength={150}
              placeholder="Enter company name"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              name="description"
              value={form.description ?? ""}
              onChange={handleChange}
              rows={5}
              maxLength={5000}
              placeholder="Describe your company..."
              className={inputClass}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Website</label>
              <input
                type="url"
                name="website"
                value={form.website ?? ""}
                onChange={handleChange}
                placeholder="https://example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Industry</label>
              <input
                name="industry"
                value={form.industry ?? ""}
                onChange={handleChange}
                placeholder="e.g. Software, IT"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Company Size</label>
              <select
                name="size"
                value={form.size ?? ""}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select company size</option>
                <option value="1-10">1-10 Employees</option>
                <option value="11-50">11-50 Employees</option>
                <option value="51-200">51-200 Employees</option>
                <option value="201-500">201-500 Employees</option>
                <option value="501-1000">501-1000 Employees</option>
                <option value="1000+">1000+ Employees</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>District</label>
              <input
                name="district"
                value={form.district ?? ""}
                onChange={handleChange}
                placeholder="e.g. Dhaka"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Address</label>
            <input
              name="address"
              value={form.address ?? ""}
              onChange={handleChange}
              placeholder="Company address"
              className={inputClass}
            />
          </div>
        </div>

        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Company Logo</h2>
          <p className="mt-1 text-xs text-slate-500">
            JPG, PNG or WEBP. Maximum 2 MB.
          </p>

          <div className="mt-5 flex min-h-44 items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-4">
            {logoPreview ? (
              <img
                src={
                  logoPreview.startsWith("blob:") ? logoPreview : logoPreview
                }
                alt="Company logo preview"
                className="max-h-36 max-w-full rounded-xl object-contain"
              />
            ) : (
              <div className="text-center text-slate-400">
                <ImagePlus size={38} className="mx-auto" />
                <p className="mt-2 text-sm">No logo selected</p>
              </div>
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleLogoChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload size={16} />
            Choose Logo
          </button>

          {logoFile && (
            <button
              type="button"
              onClick={removeSelectedLogo}
              className="mt-2 w-full rounded-xl px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Remove selected image
            </button>
          )}

          {company?.logoUrl && !logoFile && (
            <button
              type="button"
              onClick={handleDeleteLogo}
              disabled={uploadingLogo}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={15} />
              Delete current logo
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        <Link
          href="/dashboard/company-profile"
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={updating || uploadingLogo}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {updating || uploadingLogo ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}
          {company ? "Update Company" : "Create Company"}
        </button>
      </div>
    </form>
  );
}
