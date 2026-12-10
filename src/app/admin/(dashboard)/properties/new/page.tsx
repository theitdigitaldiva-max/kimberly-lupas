import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PropertyForm from "@/components/admin/property-form";
import { saveProperty } from "@/app/admin/actions/properties";
import { getPropertyTypes } from "@/lib/data";

export const metadata: Metadata = { title: "Add property", robots: { index: false, follow: false } };

export default async function NewPropertyPage() {
  const propertyTypes = await getPropertyTypes();

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/admin/properties" className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold"><ArrowLeft className="size-3.5" /> Back to properties</Link>
      <div className="mt-8 mb-9">
        <p className="eyebrow">New listing</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Add a property.</h1>
        <p className="mt-3 text-sm text-muted">Start as a draft. You can add images and publish when everything is ready.</p>
      </div>
      <PropertyForm action={saveProperty} propertyTypes={propertyTypes} />
    </div>
  );
}
