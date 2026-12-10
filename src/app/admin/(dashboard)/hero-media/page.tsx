import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Images } from "lucide-react";
import HeroAutoSettings from "@/components/admin/hero-auto-settings";
import HeroMediaManager from "@/components/admin/hero-media-manager";
import { getPublicProperties, getSiteSettings } from "@/lib/data";
import { buildListingHeroSlides, collectListingHeroPhotos, MAX_HERO_SLIDES } from "@/lib/hero-slides";

export const metadata: Metadata = { title: "Homepage backdrop", robots: { index: false, follow: false } };

export default async function AdminHeroMediaPage() {
  const [settings, properties] = await Promise.all([getSiteSettings(), getPublicProperties()]);
  const slides = settings.hero_slides;
  const videos = slides.filter((slide) => slide.kind === "video").length;
  const photos = collectListingHeroPhotos(properties);
  const autoSlides = buildListingHeroSlides(photos, {
    seconds: settings.hero_auto_seconds,
    limit: settings.hero_auto_limit,
    firstImageId: settings.hero_auto_first_image_id,
  });

  return (
    <div>
      <Link href="/admin/settings" className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold">
        <ArrowLeft className="size-3.5" /> Back to website content
      </Link>
      <div className="mt-8 mb-9">
        <p className="eyebrow">Homepage backdrop</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Set the scene.</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          {settings.hero_auto_enabled
            ? `Automatic rotation is on: the homepage is cycling ${autoSlides.length} listing photo${autoSlides.length === 1 ? "" : "s"} right now, and new listing uploads join on their own.`
            : "Automatic rotation is off, so the homepage is playing your custom backdrop."}
          <span className="ml-1 font-semibold text-navy">
            Custom backdrop holds {slides.length} of {MAX_HERO_SLIDES}
            {videos > 0 ? `, ${videos} video${videos === 1 ? "" : "s"}` : ""}.
          </span>
        </p>
      </div>

      <HeroAutoSettings
        values={{
          hero_auto_enabled: settings.hero_auto_enabled,
          hero_auto_seconds: settings.hero_auto_seconds,
          hero_auto_limit: settings.hero_auto_limit,
          hero_auto_first_image_id: settings.hero_auto_first_image_id,
        }}
        photos={photos}
        slides={autoSlides}
      />

      <div className="mt-12">
        <p className="eyebrow">Option 2 — custom backdrop</p>
        <p className="mt-3 max-w-3xl text-xs leading-6 text-muted">
          Upload your own photographs and clips here when you want something the listings do not have, such as an intro video.
          This set plays only while automatic rotation is off, and it stays saved for whenever you switch back.
        </p>
      </div>
      <div className="mt-6">
        <HeroMediaManager slides={slides} />
      </div>

      <p className="mt-7 inline-flex items-start gap-2 max-w-3xl text-xs leading-6 text-muted">
        <Images className="mt-0.5 size-4 shrink-0 text-gold" />
        Custom backdrop files are stored publicly so the homepage loads them without signing in, which is also what allows videos
        to stream. Listing photos stay private and are shown through short-lived links, so they never become public downloads.
        Visitors who prefer reduced motion see the first item only.
      </p>
    </div>
  );
}
