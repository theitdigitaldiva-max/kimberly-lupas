import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ImageManager from "@/components/admin/image-manager";
import { getAdminProperty } from "@/lib/data";

export const metadata: Metadata = { title: "Property media", robots: { index: false, follow: false } };

export default async function PropertyImagesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await getAdminProperty(id);
  if (!property) notFound();

  return (
    <div className="mx-auto max-w-5xl">
      <Link href={`/admin/properties/${property.id}/edit`} className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold">
        <ArrowLeft className="size-3.5" /> Back to property details
      </Link>
      <div className="mt-8">
        <p className="eyebrow">Photography & video</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">{property.title}</h1>
        <p className="mt-4 text-sm text-muted">Manage the images and videos visitors see, archive media, and choose the cover for listings and search results.</p>
      </div>
      <ImageManager propertyId={property.id} images={property.images} videos={property.videos} />
    </div>
  );
}
