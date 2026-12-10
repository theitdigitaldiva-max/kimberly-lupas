import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Images } from "lucide-react";
import HeroMediaManager from "@/components/admin/hero-media-manager";
import { getSiteSettings } from "@/lib/data";
import { MAX_HERO_SLIDES } from "@/lib/hero-slides";

export const metadata: Metadata = { title: "Homepage backdrop", robots: { index: false, follow: false } };

export default async function AdminHeroMediaPage() {
  const settings = await getSiteSettings();
  const slides = settings.hero_slides;
  const videos = slides.filter((slide) => slide.kind === "video").length;

  return (
    <div>
      <Link href="/admin/settings" className="inline-flex items-center gap-2 text-[0.65rem] font-bold tracking-wider text-navy uppercase hover:text-gold">
        <ArrowLeft className="size-3.5" /> Back to website content
      </Link>
      <div className="mt-8 mb-9">
        <p className="eyebrow">Homepage backdrop</p>
        <h1 className="display-title mt-5 text-[3rem] text-navy md:text-[4rem]">Set the scene.</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          Upload the photographs and clips that rotate behind the homepage heading. Drag-free arrows set the order, and nothing
          changes on the live site until you press “Save backdrop”.
          <span className="ml-1 font-semibold text-navy">
            {slides.length} of {MAX_HERO_SLIDES} in rotation{videos > 0 ? `, ${videos} video${videos === 1 ? "" : "s"}` : ""}.
          </span>
        </p>
      </div>
      <HeroMediaManager slides={slides} />
      <p className="mt-7 inline-flex items-start gap-2 max-w-3xl text-xs leading-6 text-muted">
        <Images className="mt-0.5 size-4 shrink-0 text-gold" />
        Backdrop files are stored publicly so the homepage loads them without signing in, which is also what allows videos to
        stream. Visitors who prefer reduced motion see the first item only.
      </p>
    </div>
  );
}
