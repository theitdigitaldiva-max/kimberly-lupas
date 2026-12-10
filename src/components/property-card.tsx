import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Bath, BedDouble, House, Maximize, MapPin } from "lucide-react";
import { formatNumber, formatPrice, propertyStatusLabel, propertyTypeLabel } from "@/lib/format";
import type { PropertyWithImages } from "@/lib/types";

export default function PropertyCard({ property }: { property: PropertyWithImages }) {
  const cover = property.images.find((image) => image.is_cover && image.url) ?? property.images.find((image) => image.url);
  const isRental = property.status === "for-rent";

  return (
    <article className="surface-card group flex h-full flex-col">
      <Link
        href={`/properties/${property.slug}`}
        className="image-zoom relative block aspect-[4/3] bg-ivory"
        aria-label={`View ${property.title}`}
      >
        {cover ? (
          <Image
            src={cover.url}
            alt={cover.alt_text || property.title}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-3 text-muted">
            <House className="size-10 stroke-1" aria-hidden="true" />
            <span className="text-xs tracking-wide">Photography coming soon</span>
          </span>
        )}
        <span className="absolute top-4 left-4 flex flex-wrap gap-2">
          <span className="status-pill bg-navy text-white">{propertyStatusLabel(property.status)}</span>
          {property.featured && <span className="status-pill bg-gold text-white">Featured</span>}
        </span>
        <span className="absolute right-4 bottom-4 grid size-11 place-items-center bg-white text-navy opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <ArrowUpRight className="size-5" />
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.62rem] font-bold tracking-[0.16em] text-gold uppercase">
              {propertyTypeLabel(property.property_type, property.property_type_label)}
            </p>
            <h3 className="mt-2 font-serif text-[1.7rem] leading-tight font-medium text-navy">
              <Link href={`/properties/${property.slug}`} className="hover:text-gold">
                {property.title}
              </Link>
            </h3>
          </div>
          <p className="shrink-0 text-right text-sm font-bold text-navy">
            {formatPrice(property.price, property.currency)}
            {isRental && <span className="block text-[0.6rem] font-medium text-muted">/ month</span>}
          </p>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-muted">
          <MapPin className="size-3.5 shrink-0 text-gold" />
          {property.location}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-sand pt-4 text-xs text-muted">
          {property.bedrooms !== null && (
            <span className="flex items-center gap-1.5">
              <BedDouble className="size-4 text-gold" /> {property.bedrooms} beds
            </span>
          )}
          {property.bathrooms !== null && (
            <span className="flex items-center gap-1.5">
              <Bath className="size-4 text-gold" /> {property.bathrooms} baths
            </span>
          )}
          {property.floor_area !== null && (
            <span className="flex items-center gap-1.5">
              <Maximize className="size-4 text-gold" /> {formatNumber(property.floor_area)} m²
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
