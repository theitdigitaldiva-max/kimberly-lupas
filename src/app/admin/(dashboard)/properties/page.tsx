import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Archive, Eye, EyeOff, House, ImagePlus, PencilLine, Plus, Tags } from "lucide-react";
import PropertyArchiveButton from "@/components/admin/property-archive-button";
import { togglePublished } from "@/app/admin/actions/properties";
import { getAdminProperties } from "@/lib/data";
import { formatDate, formatPrice, propertyStatusLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Properties", robots: { index: false, follow: false } };

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const [query, properties] = await Promise.all([searchParams, getAdminProperties()]);
  const activeProperties = properties.filter((property) => !property.archived_at);
  const archivedProperties = properties.filter((property) => property.archived_at);
  const showArchived = query.view === "archived";
  const visibleProperties = showArchived ? archivedProperties : activeProperties;

  return (
    <div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Collection</p>
          <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Properties.</h1>
          <p className="mt-4 text-sm text-muted">Create listings, manage details, and control what appears publicly.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <Link href="/admin/property-types" className="btn-outline"><Tags className="size-4" /> Property types</Link>
          <Link href="/admin/properties/new" className="btn-primary"><Plus className="size-4" /> Add property</Link>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3" aria-label="Property collections">
        <Link
          href="/admin/properties"
          aria-current={!showArchived ? "page" : undefined}
          className={`inline-flex items-center gap-2 border px-4 py-2.5 text-[0.66rem] font-bold tracking-[0.08em] uppercase ${!showArchived ? "border-navy bg-navy text-white" : "border-sand bg-white text-navy hover:border-gold"}`}
        >
          Active <span className={!showArchived ? "text-gold-light" : "text-gold"}>{activeProperties.length}</span>
        </Link>
        <Link
          href="/admin/properties?view=archived"
          aria-current={showArchived ? "page" : undefined}
          className={`inline-flex items-center gap-2 border px-4 py-2.5 text-[0.66rem] font-bold tracking-[0.08em] uppercase ${showArchived ? "border-navy bg-navy text-white" : "border-sand bg-white text-navy hover:border-gold"}`}
        >
          <Archive className="size-3.5" /> Archived <span className={showArchived ? "text-gold-light" : "text-gold"}>{archivedProperties.length}</span>
        </Link>
      </div>

      {visibleProperties.length === 0 ? (
        <div className="surface-card mt-8 px-6 py-20 text-center">
          <House className="mx-auto size-12 stroke-1 text-gold" />
          <h2 className="mt-6 font-serif text-3xl text-navy">
            {showArchived
              ? "No archived properties."
              : properties.length === 0
                ? "Your collection is ready for its first listing."
                : "No active properties."}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted">
            {showArchived
              ? "Properties you archive will stay here so you can restore them whenever you need."
              : properties.length === 0
                ? "Add a property, upload its images and videos, then publish it when the details are ready."
                : "Restore a property from Archived or create a new listing."}
          </p>
          {showArchived ? (
            <Link href="/admin/properties" className="btn-outline mt-7">View active properties</Link>
          ) : properties.length > 0 ? (
            <Link href="/admin/properties?view=archived" className="btn-outline mt-7">View archived properties</Link>
          ) : (
            <Link href="/admin/properties/new" className="btn-primary mt-7"><Plus className="size-4" /> Create a property</Link>
          )}
        </div>
      ) : (
        <div className="surface-card admin-table-wrap mt-8">
          <table className="admin-table">
            <thead><tr><th>Property</th><th>Status</th><th>Price</th><th>Visibility</th><th>Actions</th></tr></thead>
            <tbody>
              {visibleProperties.map((property) => {
                const activeImages = property.images.filter((image) => !image.archived_at);
                const cover = activeImages.find((image) => image.is_cover && image.url) ?? activeImages.find((image) => image.url);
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
                      {property.archived_at ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#a23d32]"><Archive className="size-3.5" /> Archived</span>
                          <p className="mt-1 text-[0.65rem] text-muted">{formatDate(property.archived_at)}</p>
                        </div>
                      ) : (
                        <form action={togglePublished}>
                          <input type="hidden" name="id" value={property.id} />
                          <input type="hidden" name="published" value={property.published ? "false" : "true"} />
                          <button type="submit" className={`inline-flex items-center gap-1.5 text-xs font-semibold ${property.published ? "text-[#286044] hover:text-navy" : "text-muted hover:text-navy"}`}>
                            {property.published ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                            {property.published ? "Published" : "Draft"}
                          </button>
                        </form>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center gap-4">
                        <Link href={`/admin/properties/${property.id}/edit`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-gold"><PencilLine className="size-3.5" /> Edit</Link>
                        <Link href={`/admin/properties/${property.id}/images`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-gold"><ImagePlus className="size-3.5" /> Media</Link>
                        <PropertyArchiveButton id={property.id} title={property.title} archived={Boolean(property.archived_at)} />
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
