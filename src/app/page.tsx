import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, Compass, HeartHandshake, KeyRound, MapPin, Phone } from "lucide-react";
import HeroBackdrop from "@/components/hero-backdrop";
import PropertyCard from "@/components/property-card";
import RecoveryRedirect from "@/components/recovery-redirect";
import SearchForm from "@/components/search-form";
import SiteShell from "@/components/site-shell";
import SocialLinks from "@/components/social-links";
import { resolveHeroSlides } from "@/lib/branding";
import { getPublicProperties, getPropertyTypes, getSiteSettings } from "@/lib/data";
import { buildListingHeroSlides, collectListingHeroPhotos } from "@/lib/hero-slides";
import { brandDescription, brandTitle } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = brandTitle(settings);
  const description = brandDescription(settings);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function HomePage() {
  const settings = await getSiteSettings();
  const pinnedHeroPhoto = settings.hero_auto_first_image_id.trim();
  const [properties, propertyTypes] = await Promise.all([
    getPublicProperties(
      {},
      { coverOnly: true, keepImageIds: pinnedHeroPhoto ? [pinnedHeroPhoto] : [] },
    ),
    getPropertyTypes(),
  ]);
  const aboutIntro = settings.about_text.split(/\n{2,}/)[0] ?? settings.about_text;
  const featured = properties.slice(0, 3);
  const autoSlides = settings.hero_auto_enabled
    ? buildListingHeroSlides(collectListingHeroPhotos(properties), {
        seconds: settings.hero_auto_seconds,
        limit: settings.hero_auto_limit,
        firstImageId: settings.hero_auto_first_image_id,
      })
    : [];
  const heroSlides = autoSlides.length > 0 ? autoSlides : resolveHeroSlides(settings.hero_slides);

  return (
    <SiteShell>
      <RecoveryRedirect />
      <div className="relative isolate">
        <section className="relative isolate overflow-hidden bg-navy">
          <HeroBackdrop slides={heroSlides} />
          <div className="container-wide relative z-10 flex flex-col justify-center pt-16 pb-14 lg:min-h-[46rem] lg:pt-24 lg:pb-40">
            <div className="hero-copy max-w-3xl animate-rise">
              <p className="eyebrow text-gold-light">{settings.hero_eyebrow}</p>
              <h1 className="hero-title mt-6 text-balance text-[1.8rem] text-white sm:text-[2.35rem] lg:text-[3rem]">
                {settings.hero_title}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-8 text-gold-light md:text-lg">
                {settings.hero_description}
              </p>
              <div className="mt-10 space-y-4">
                {settings.office_address && (
                  <p className="flex items-center gap-3 text-sm text-white/80">
                    <MapPin className="size-4 shrink-0 text-gold-light" />
                    {settings.office_address}
                  </p>
                )}
                {settings.contact_phone && (
                  <a href={`tel:${settings.contact_phone}`} className="flex items-center gap-3 text-sm text-white/80 hover:text-white">
                    <Phone className="size-4 shrink-0 text-gold-light" />
                    {settings.contact_phone}
                  </a>
                )}
              </div>
              {settings.social_links.length > 0 && (
                <div className="mt-9">
                  <p className="text-[0.6rem] font-bold tracking-[0.22em] text-white/55 uppercase">Find me on</p>
                  <SocialLinks links={settings.social_links} tone="on-dark" className="mt-4" />
                </div>
              )}
            </div>
          </div>
        </section>
        <div className="container-wide relative z-20 pb-10 lg:absolute lg:inset-x-0 lg:bottom-0 lg:translate-y-1/2 lg:pb-0">
          <SearchForm propertyTypes={propertyTypes} />
        </div>
      </div>

      <section className="pt-8 pb-4 lg:pt-40 lg:pb-10">
        <div className="container-wide">
          <div className="grid gap-8 border-b border-sand pb-9 md:grid-cols-3 md:gap-12">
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

      <section className="bg-ivory pt-10 pb-14 md:pt-12 md:pb-16">
        <div className="container-wide">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Selected for you</p>
              <h2 className="display-title mt-5 text-[2.9rem] text-navy md:text-[4.2rem]">Featured properties.</h2>
            </div>
            <Link href="/properties" className="inline-flex items-center gap-2 self-start text-xs font-bold tracking-[0.12em] text-navy uppercase hover:text-gold md:self-auto">
              Browse all properties <ArrowRight className="size-4" />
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

      <section className="bg-ivory pt-14 pb-24 md:pt-16 md:pb-32">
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
            <Link href="/about" className="btn-outline mt-9">More about {settings.agent_name.split(" ")[0]} <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-navy py-24 text-white md:py-28">
        <Image src="/images/clean-lines-house.jpg" alt="Modern home with clean architectural lines" fill sizes="100vw" className="-z-20 object-cover opacity-25" />
        <div className="absolute inset-0 -z-10 bg-navy/75" />
        <div className="container-wide flex flex-col items-start justify-between gap-9 md:flex-row md:items-center">
          <div>
            <p className="eyebrow text-gold-light">Your next chapter</p>
            <h2 className="display-title mt-5 max-w-2xl text-[3rem] md:text-[4.4rem]">Let’s find a home that feels right.</h2>
          </div>
          <Link href="/contact" className="btn-primary shrink-0">Start a conversation <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </SiteShell>
  );
}
