import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ImagePlus } from "lucide-react";
import PropertyForm from "@/components/admin/property-form";
import { saveProperty } from "@/app/admin/actions/properties";
import { getAdminProperty, getPropertyTypes } from "@/lib/data";

export const metadata: Metadata = { title: "Edit property", robots: { index: false, follow: false } };

export default async function EditPropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [property, propertyTypes] = await Promise.all([getAdminProperty(id), getPropertyTypes()]);
  if (!property) notFound();

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/properties" className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold"><ArrowLeft className="size-3.5" /> Back to properties</Link>
      <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Edit listing</p>
          <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">{property.title}</h1>
          {query.saved && <p className="mt-4 inline-flex items-center gap-2 text-sm text-[#286044]"><CheckCircle2 className="size-4" /> Changes saved.</p>}
        </div>
        <Link href={`/admin/properties/${property.id}/images`} className="btn-outline self-start sm:self-auto"><ImagePlus className="size-4" /> Manage media</Link>
      </div>
      <div className="mt-9"><PropertyForm property={property} action={saveProperty} propertyTypes={propertyTypes} /></div>
    </div>
  );
}
