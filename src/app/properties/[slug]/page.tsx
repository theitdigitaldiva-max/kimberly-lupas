import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Bath, BedDouble, Building2, Check, MapPin, Maximize, LandPlot } from "lucide-react";
import InquiryForm from "@/components/inquiry-form";
import PropertyCard from "@/components/property-card";
import PropertyGallery from "@/components/property-gallery";
import SiteShell from "@/components/site-shell";
import { getPublicPropertySlugs, getPropertyBySlug, getRelatedProperties } from "@/lib/data";
import { formatNumber, formatPrice, propertyStatusLabel, propertyTypeLabel } from "@/lib/format";

export const revalidate = 600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const pages = await getPublicPropertySlugs();
    return pages.map(({ slug }) => ({ slug }));
  } catch {
    // A paused database must not fail the deploy; the pages then render on demand.
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return { title: "Property not found" };
  const description = property.description.slice(0, 155);
  return {
    title: property.title,
    description,
    alternates: { canonical: `/properties/${slug}` },
    openGraph: {
      type: "article",
      title: property.title,
      description,
      url: `/properties/${slug}`,
    },
    twitter: { card: "summary_large_image", title: property.title, description },
  };
}

export default async function PropertyDetailPage({ params }: Props) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();

  const related = await getRelatedProperties(property);
  const cover = property.images.find((image) => image.is_cover) ?? property.images[0];
  const facts = [
    { icon: BedDouble, label: "Bedrooms", value: property.bedrooms === null ? "—" : property.bedrooms },
    { icon: Bath, label: "Bathrooms", value: property.bathrooms === null ? "—" : property.bathrooms },
    { icon: Maximize, label: "Floor area", value: property.floor_area === null ? "—" : `${formatNumber(property.floor_area)} m²` },
    { icon: LandPlot, label: "Lot area", value: property.lot_area === null ? "—" : `${formatNumber(property.lot_area)} m²` },
    { icon: Building2, label: "Property type", value: propertyTypeLabel(property.property_type, property.property_type_label) },
  ];

  return (
    <SiteShell>
      <div className="container-wide pt-8 md:pt-12">
        <Link href="/properties" className="inline-flex items-center gap-2 text-[0.68rem] font-bold tracking-[0.12em] text-navy uppercase hover:text-gold">
          <ArrowLeft className="size-4" /> Back to properties
        </Link>
        <div className="mt-9 flex flex-col gap-7 pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="status-pill bg-navy text-white">{propertyStatusLabel(property.status)}</span>
              <span className="text-[0.65rem] font-bold tracking-[0.15em] text-gold uppercase">
                {propertyTypeLabel(property.property_type, property.property_type_label)}
              </span>
            </div>
            <h1 className="display-title mt-5 max-w-4xl text-balance text-[3.2rem] text-navy md:text-[5rem]">{property.title}</h1>
            <p className="mt-5 flex items-center gap-2 text-sm text-muted">
              <MapPin className="size-4 text-gold" /> {property.location}
            </p>
          </div>
          <div className="shrink-0 border-l-2 border-gold pl-5">
            <p className="text-3xl font-semibold tracking-tight text-navy">{formatPrice(property.price, property.currency)}</p>
            {property.status === "for-rent" && <p className="mt-1 text-xs text-muted">per month</p>}
          </div>
        </div>
      </div>

      <div className="container-wide grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
        <div>
          <PropertyGallery images={property.images} title={property.title} />
          {property.videos.length > 0 && (
            <section className="mt-8">
              <p className="eyebrow">Property tour</p>
              <h2 className="mt-3 font-serif text-3xl text-navy">Watch the video.</h2>
              <div className="mt-6 grid gap-6">
                {property.videos.map((video) => (
                  <figure key={video.id} className="border border-sand bg-white p-3">
                    <video controls preload="metadata" poster={cover?.url} className="aspect-video w-full bg-navy object-contain">
                      <source src={video.url} type={video.mime_type} />
                      Your browser does not support embedded videos.
                    </video>
                    {video.title && <figcaption className="px-2 py-3 text-xs font-semibold text-navy">{video.title}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          )}
          <div className="mt-8 grid grid-cols-2 border border-sand bg-white sm:grid-cols-3 lg:grid-cols-5">
            {facts.map((fact) => (
              <div key={fact.label} className="border-b border-r border-sand p-4 last:border-r-0 sm:[&:nth-child(3n)]:border-r-0 lg:[&:nth-child(3n)]:border-r lg:[&:nth-child(5n)]:border-r-0">
                <fact.icon className="size-5 stroke-1.5 text-gold" />
                <p className="mt-3 text-[0.58rem] font-bold tracking-[0.12em] text-muted uppercase">{fact.label}</p>
                <p className="mt-1 text-sm font-semibold text-navy">{fact.value}</p>
              </div>
            ))}
          </div>

          <section className="py-14 md:py-20">
            <p className="eyebrow">The property</p>
            <h2 className="display-title mt-5 text-[2.7rem] text-navy md:text-[3.6rem]">A closer look.</h2>
            <p className="mt-7 max-w-3xl whitespace-pre-line text-[0.95rem] leading-8 text-muted">{property.description}</p>
            {property.amenities.length > 0 && (
              <div className="mt-10 border-t border-sand pt-9">
                <h3 className="font-serif text-3xl text-navy">Features & amenities</h3>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {property.amenities.map((amenity) => (
                    <li key={amenity} className="flex items-center gap-3 text-sm text-navy">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ivory text-gold"><Check className="size-3.5" /></span>
                      {amenity}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="border-t border-sand py-12">
            <p className="eyebrow">Location</p>
            <h2 className="mt-5 font-serif text-3xl text-navy">Where you’ll be</h2>
            <div className="mt-6 flex items-start gap-4 bg-ivory p-6">
              <MapPin className="mt-1 size-5 shrink-0 text-gold" />
              <div>
                <p className="text-sm font-semibold text-navy">{property.address}</p>
                <p className="mt-1 text-sm text-muted">{property.location}</p>
              </div>
            </div>
          </section>
        </div>

        <aside className="surface-card top-32 p-6 lg:sticky md:p-7">
          <p className="eyebrow">Arrange a viewing</p>
          <h2 className="mt-5 font-serif text-[2.2rem] leading-tight text-navy">Interested in this property?</h2>
          <p className="mt-3 text-sm leading-6 text-muted">Send an inquiry and our team will help with availability, details, and next steps.</p>
          <div className="mt-7">
            <InquiryForm propertyId={property.id} propertyTitle={property.title} />
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-16 bg-ivory py-24 md:mt-24 md:py-28">
          <div className="container-wide">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Keep exploring</p>
                <h2 className="display-title mt-5 text-[2.8rem] text-navy md:text-[3.8rem]">You may also like.</h2>
              </div>
              <Link href="/properties" className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-navy uppercase hover:text-gold">
                All properties <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="mt-11 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => <PropertyCard key={item.id} property={item} />)}
            </div>
          </div>
        </section>
      )}
    </SiteShell>
  );
}
