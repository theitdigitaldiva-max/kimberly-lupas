import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, Compass, HeartHandshake, KeyRound } from "lucide-react";
import PropertyCard from "@/components/property-card";
import RecoveryRedirect from "@/components/recovery-redirect";
import SearchForm from "@/components/search-form";
import SiteShell from "@/components/site-shell";
import { getFeaturedProperties, getPropertyTypes, getSiteSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Distinctive homes, thoughtfully selected",
};

export default async function HomePage() {
  const [settings, featured, propertyTypes] = await Promise.all([
    getSiteSettings(),
    getFeaturedProperties(3),
    getPropertyTypes(),
  ]);
  const aboutIntro = settings.about_text.split(/\n{2,}/)[0] ?? settings.about_text;

  const collections = [
    {
      title: "City sophistication",
      text: "Refined condominiums and residences with everything within reach.",
      image: "/images/lounge.jpg",
      href: "/properties?type=condominium",
      className: "md:col-span-7 md:row-span-2",
    },
    {
      title: "Space to breathe",
      text: "Thoughtful homes shaped by light, landscape, and room to live.",
      image: "/images/garden-house.jpg",
      href: "/properties?type=house",
      className: "md:col-span-5",
    },
    {
      title: "Considered interiors",
      text: "Details that make every day feel a little more extraordinary.",
      image: "/images/bedroom.jpg",
      href: "/properties",
      className: "md:col-span-5",
    },
  ];

  return (
    <SiteShell>
      <RecoveryRedirect />
      <div className="relative isolate">
        <section className="relative overflow-hidden bg-navy">
          <Image
            src="/images/hero-house.jpg"
            alt="Contemporary luxury home with warm stone accents"
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy/95 via-navy/65 to-navy/15" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy/65 via-transparent to-navy/20" />
          <div className="container-wide flex min-h-[42rem] items-center pt-20 pb-44 md:min-h-[46rem] md:pt-24 md:pb-40">
            <div className="max-w-3xl animate-rise">
              <p className="eyebrow !text-gold-light">{settings.hero_eyebrow}</p>
              <h1 className="display-title mt-7 text-balance text-[3.6rem] text-white sm:text-[4.7rem] lg:text-[6rem]">
                {settings.hero_title}
              </h1>
              <p className="mt-7 max-w-xl text-base leading-8 text-white/78 md:text-lg">
                {settings.hero_description}
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/properties" className="btn-primary">
                  View our collection <ArrowRight className="size-4" />
                </Link>
                <Link href="/about" className="btn-light">
                  Discover our approach
                </Link>
              </div>
            </div>
          </div>
        </section>
        <div className="container-wide absolute inset-x-0 bottom-0 z-20 translate-y-1/2">
          <SearchForm propertyTypes={propertyTypes} />
        </div>
      </div>

      <section className="pt-40 pb-20 md:pt-44 md:pb-28">
        <div className="container-wide">
          <div className="grid gap-8 border-b border-sand pb-12 md:grid-cols-3 md:gap-12">
            {[
              { icon: Compass, title: "Local insight", text: "Guidance grounded in the neighborhoods and communities we know." },
              { icon: HeartHandshake, title: "Personal service", text: "A considered, unhurried experience built around your priorities." },
              { icon: KeyRound, title: "Thoughtful selection", text: "A focused collection of homes chosen for their distinctive qualities." },
            ].map((item) => (
              <div key={item.title} className="flex gap-4">
                <item.icon className="mt-1 size-6 shrink-0 stroke-[1.3] text-gold" />
                <div>
                  <h2 className="font-serif text-2xl font-medium text-navy">{item.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-24 md:pb-32">
        <div className="container-wide">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Explore your options</p>
              <h2 className="display-title mt-5 max-w-2xl text-[2.9rem] text-navy md:text-[4.2rem]">
                A collection for every way of living.
              </h2>
            </div>
            <Link href="/properties" className="btn-outline self-start md:self-auto">
              Browse all properties <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <div className="mt-12 grid auto-rows-[18rem] gap-5 md:grid-cols-12 md:auto-rows-[16rem]">
            {collections.map((collection) => (
              <Link
                key={collection.title}
                href={collection.href}
                className={`image-zoom group relative isolate overflow-hidden ${collection.className}`}
              >
                <Image src={collection.image} alt={collection.title} fill sizes="(max-width: 768px) 100vw, 60vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-7 text-white">
                  <div>
                    <h3 className="font-serif text-3xl font-medium">{collection.title}</h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-white/72">{collection.text}</p>
                  </div>
                  <ArrowUpRight className="mb-1 size-6 shrink-0 text-gold-light" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ivory py-24 md:py-32">
        <div className="container-wide">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Selected for you</p>
              <h2 className="display-title mt-5 text-[2.9rem] text-navy md:text-[4.2rem]">Featured properties.</h2>
            </div>
            <Link href="/properties" className="inline-flex items-center gap-2 self-start text-xs font-bold tracking-[0.12em] text-navy uppercase hover:text-gold md:self-auto">
              Explore the collection <ArrowRight className="size-4" />
            </Link>
          </div>
          {featured.length > 0 ? (
            <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((property) => <PropertyCard key={property.id} property={property} />)}
            </div>
          ) : (
            <div className="mt-12 border border-sand bg-background px-6 py-16 text-center">
              <Building2 className="mx-auto size-10 stroke-1 text-gold" />
              <h3 className="mt-5 font-serif text-3xl text-navy">Our next collection is taking shape.</h3>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-muted">
                New listings will appear here as soon as they are published. In the meantime, tell us what you’re looking for and we’ll help you explore your options.
              </p>
              <Link href="/contact" className="btn-primary mt-7">Talk to our team <ArrowRight className="size-4" /></Link>
            </div>
          )}
        </div>
      </section>

      <section className="bg-ivory py-24 md:py-32">
        <div className="container-wide grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div className="relative mx-auto w-full max-w-lg">
            <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-full border-8 border-background shadow-xl">
              <Image src="/images/kimberly-lupas.png" alt={`${settings.agent_name}, ${settings.agent_role}`} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover object-center" />
            </div>
            <div className="absolute -right-4 -bottom-8 hidden w-60 bg-navy p-7 text-white sm:block md:-right-8">
              <p className="text-[0.58rem] font-bold tracking-[0.16em] text-gold-light uppercase">{settings.agent_role}</p>
              <p className="mt-2 font-serif text-2xl leading-tight">{settings.agent_name}</p>
              {settings.agent_license_no && <p className="mt-2 text-xs leading-5 text-white/60">PRC License No. {settings.agent_license_no}</p>}
            </div>
          </div>
          <div>
            <p className="eyebrow">{settings.about_eyebrow}</p>
            <h2 className="display-title mt-6 text-balance text-[3rem] text-navy md:text-[4.5rem]">{settings.agent_name}</h2>
            <p className="mt-7 text-base leading-8 text-muted">{aboutIntro}</p>
            {settings.contact_phone && (
              <a href={`tel:${settings.contact_phone}`} className="mt-7 inline-flex items-center gap-3 text-sm font-semibold text-navy hover:text-gold">
                <span className="size-1.5 rounded-full bg-gold" /> {settings.contact_phone}
              </a>
            )}
            <div className="mt-8 space-y-4 border-t border-sand pt-7">
              {["Commercial, office & residential properties", "Guidance shaped around your needs and goals", "Personal support from inquiry to viewing"].map((item) => (
                <p key={item} className="flex items-center gap-3 text-sm text-navy">
                  <span className="size-1.5 rounded-full bg-gold" /> {item}
                </p>
              ))}
            </div>
            <Link href="/about" className="btn-outline mt-9">More about Kimberly <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-navy py-24 text-white md:py-28">
        <Image src="/images/clean-lines-house.jpg" alt="Modern home with clean architectural lines" fill sizes="100vw" className="-z-20 object-cover opacity-25" />
        <div className="absolute inset-0 -z-10 bg-navy/75" />
        <div className="container-wide flex flex-col items-start justify-between gap-9 md:flex-row md:items-center">
          <div>
            <p className="eyebrow !text-gold-light">Your next chapter</p>
            <h2 className="display-title mt-5 max-w-2xl text-[3rem] md:text-[4.4rem]">Let’s find a home that feels right.</h2>
          </div>
          <Link href="/contact" className="btn-primary shrink-0">Start a conversation <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </SiteShell>
  );
}
