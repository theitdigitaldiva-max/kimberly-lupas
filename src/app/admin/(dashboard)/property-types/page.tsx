import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Tags } from "lucide-react";
import PropertyTypeManager from "@/components/admin/property-type-manager";
import { getPropertyTypesWithUsage } from "@/lib/data";

export const metadata: Metadata = { title: "Property types", robots: { index: false, follow: false } };

export default async function AdminPropertyTypesPage() {
  const types = await getPropertyTypesWithUsage();
  const activeCount = types.filter((type) => !type.archived_at).length;

  return (
    <div>
      <Link href="/admin/properties" className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold">
        <ArrowLeft className="size-3.5" /> Back to properties
      </Link>
      <div className="mt-8 mb-9">
        <p className="eyebrow">Listing options</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Property types.</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          Add the kinds of properties you list so they appear alphabetically in visitor search filters and new listings.
          <span className="ml-1 font-semibold text-navy">{activeCount} active.</span>
        </p>
      </div>
      <PropertyTypeManager types={types} />
      <p className="mt-7 inline-flex items-start gap-2 max-w-3xl text-xs leading-6 text-muted">
        <Tags className="mt-0.5 size-4 shrink-0 text-gold" />
        Archiving a type keeps its existing listings public and preserves its name on the listing. Archived types are
        hidden from search and cannot be selected for a new property unless restored.
      </p>
    </div>
  );
}
