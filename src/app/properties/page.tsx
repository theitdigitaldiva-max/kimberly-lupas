import type { Metadata } from "next";
import Link from "next/link";
import { House, RotateCcw } from "lucide-react";
import PropertyCard from "@/components/property-card";
import SearchForm, { type SearchValues } from "@/components/search-form";
import SiteShell from "@/components/site-shell";
import { getPublicProperties, getPropertyTypes, type PropertyFilters } from "@/lib/data";
import { normalizeNumberText } from "@/lib/format";
import { brandOgImages } from "@/lib/seo";

// Reading searchParams keeps this page request-time. Do not add `force-dynamic`
// here: it would also bypass the cached listing query.

const description = "Browse homes and properties for sale or rent. Filter by location, property type, price, and bedrooms.";

export const metadata: Metadata = {
  title: "Property collection",
  description,
  alternates: { canonical: "/properties" },
  openGraph: { title: "Property collection", description, url: "/properties", images: brandOgImages },
  twitter: { card: "summary_large_image", title: "Property collection", description, images: brandOgImages },
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function numberParam(value: string | undefined) {
  if (!value) return undefined;
  const parsed = Number(normalizeNumberText(value));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const values: SearchValues = {
    q: first(params.q)?.slice(0, 100),
    type: first(params.type),
    status: first(params.status),
    minPrice: first(params.minPrice),
    maxPrice: first(params.maxPrice),
    beds: first(params.beds),
  };
  const filters: PropertyFilters = {
    q: values.q,
    type: values.type,
    status: values.status,
    minPrice: numberParam(values.minPrice),
    maxPrice: numberParam(values.maxPrice),
    beds: numberParam(values.beds),
  };
  const [properties, propertyTypes] = await Promise.all([
    getPublicProperties(filters, { coverOnly: true }),
    getPropertyTypes(),
  ]);
  const hasFilters = Object.values(filters).some((value) => value !== undefined && value !== "");

  const chips = [
    { label: "All properties", params: {} },
    { label: "For sale", params: { status: "for-sale" } },
    { label: "For rent", params: { status: "for-rent" } },
    ...propertyTypes.slice(0, 4).map((type) => ({ label: type.label, params: { type: type.value } })),
  ];

  return (
    <SiteShell>
      <section className="bg-navy py-20 text-white md:py-28">
        <div className="container-wide">
          <p className="eyebrow text-gold-light">The collection</p>
          <h1 className="display-title mt-6 text-[3.4rem] md:text-[5.4rem]">Find your place.</h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-white/68 md:text-base">
            Explore a considered selection of homes, each with its own character and possibilities.
          </p>
        </div>
      </section>
      <section className="container-wide relative z-10 -mt-9">
        <SearchForm initialValues={values} compact propertyTypes={propertyTypes} />
      </section>
      <section className="container-wide py-14 md:py-20">
        <div className="flex flex-col gap-7 border-b border-sand pb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[0.65rem] font-bold tracking-[0.14em] text-gold uppercase">Available now</p>
              <h2 className="mt-2 font-serif text-3xl text-navy">
                {properties.length} {properties.length === 1 ? "property" : "properties"}
              </h2>
            </div>
            {hasFilters && (
              <Link href="/properties" className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-navy uppercase hover:text-gold">
                <RotateCcw className="size-3.5" /> Reset filters
              </Link>
            )}
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Quick property filters">
            {chips.map((chip) => {
              const query = new URLSearchParams();
              Object.entries(values).forEach(([key, value]) => {
                if (value) query.set(key, value);
              });
              Object.entries(chip.params).forEach(([key, value]) => query.set(key, value));
              const isActive = JSON.stringify(chip.params) === JSON.stringify({
                ...(values.type ? { type: values.type } : {}),
                ...(values.status ? { status: values.status } : {}),
              });
              return (
                <Link
                  key={chip.label}
                  href={`/properties${query.size ? `?${query.toString()}` : ""}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`border px-4 py-2 text-[0.66rem] font-bold tracking-[0.08em] uppercase ${
                    isActive ? "border-navy bg-navy text-white" : "border-sand bg-white text-navy hover:border-gold"
                  }`}
                >
                  {chip.label}
                </Link>
              );
            })}
          </div>
        </div>
        {properties.length > 0 ? (
          <div className="mt-10 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => <PropertyCard key={property.id} property={property} />)}
          </div>
        ) : (
          <div className="mt-10 border border-sand bg-ivory px-6 py-20 text-center">
            <House className="mx-auto size-12 stroke-1 text-gold" />
            <h3 className="mt-6 font-serif text-3xl text-navy">
              {hasFilters ? "No properties match those filters." : "New listings are on their way."}
            </h3>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted">
              {hasFilters
                ? "Try a wider price range, another location, or reset the filters to see the full collection."
                : "Our collection is being prepared. Contact our team and tell us what you’re looking for."}
            </p>
            <Link href={hasFilters ? "/properties" : "/contact"} className="btn-primary mt-7">
              {hasFilters ? "View all properties" : "Talk to our team"}
            </Link>
          </div>
        )}
      </section>
    </SiteShell>
  );
}
