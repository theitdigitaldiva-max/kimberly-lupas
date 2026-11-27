import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, House, ImagePlus, PencilLine, Plus } from "lucide-react";
import DeletePropertyButton from "@/components/admin/delete-property-button";
import { togglePublished } from "@/app/admin/actions/properties";
import { getAdminProperties } from "@/lib/data";
import { formatPrice, propertyStatusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Properties", robots: { index: false, follow: false } };

export default async function AdminPropertiesPage() {
  const properties = await getAdminProperties();

  return (
    <div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Collection</p>
          <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Properties.</h1>
          <p className="mt-4 text-sm text-muted">Create listings, manage details, and control what appears publicly.</p>
        </div>
        <Link href="/admin/properties/new" className="btn-primary self-start sm:self-auto"><Plus className="size-4" /> Add property</Link>
      </div>

      {properties.length === 0 ? (
        <div className="surface-card mt-10 px-6 py-20 text-center">
          <House className="mx-auto size-12 stroke-1 text-gold" />
          <h2 className="mt-6 font-serif text-3xl text-navy">Your collection is ready for its first listing.</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted">Add a property, upload its images, then publish it when the details are ready.</p>
          <Link href="/admin/properties/new" className="btn-primary mt-7"><Plus className="size-4" /> Create your first property</Link>
        </div>
      ) : (
        <div className="surface-card admin-table-wrap mt-10">
          <table className="admin-table">
            <thead><tr><th>Property</th><th>Status</th><th>Price</th><th>Visibility</th><th>Actions</th></tr></thead>
            <tbody>
              {properties.map((property) => {
                const cover = property.images.find((image) => image.is_cover && image.url) ?? property.images.find((image) => image.url);
                return (
                  <tr key={property.id}>
                    <td>
                      <div className="flex items-center gap-4">
                        <span className="relative size-16 shrink-0 overflow-hidden bg-ivory">
                          {cover ? <Image src={cover.url} alt="" fill unoptimized sizes="64px" className="object-cover" /> : <House className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-gold" />}
                        </span>
                        <div>
                          <Link href={`/admin/properties/${property.id}/edit`} className="font-semibold text-navy hover:text-gold">{property.title}</Link>
                          <p className="mt-1 text-xs text-muted">{property.location}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="status-pill bg-ivory text-navy">{propertyStatusLabel(property.status)}</span></td>
                    <td className="whitespace-nowrap font-semibold text-navy">{formatPrice(property.price, property.currency)}</td>
                    <td>
                      <form action={togglePublished}>
                        <input type="hidden" name="id" value={property.id} />
                        <input type="hidden" name="published" value={property.published ? "false" : "true"} />
                        <button type="submit" className={`inline-flex items-center gap-1.5 text-xs font-semibold ${property.published ? "text-[#286044] hover:text-navy" : "text-muted hover:text-navy"}`}>
                          {property.published ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                          {property.published ? "Published" : "Draft"}
                        </button>
                      </form>
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-4">
                        <Link href={`/admin/properties/${property.id}/edit`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-gold"><PencilLine className="size-3.5" /> Edit</Link>
                        <Link href={`/admin/properties/${property.id}/images`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-gold"><ImagePlus className="size-3.5" /> Images</Link>
                        <DeletePropertyButton id={property.id} title={property.title} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
