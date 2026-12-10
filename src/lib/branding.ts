import type { HeroSlide, HeroSlideWithUrl } from "@/lib/types";

function publicObjectUrl(bucket: string, path: string) {
  const trimmed = path.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) return "";
  return `${baseUrl}/storage/v1/object/public/${bucket}/${trimmed.replace(/^\/+/, "")}`;
}

export function resolveBrokerageLogoSrc(path: string) {
  return publicObjectUrl("site-assets", path);
}

export function resolveHeroMediaSrc(path: string) {
  return publicObjectUrl("hero-media", path);
}

export function resolveHeroSlides(slides: HeroSlide[]): HeroSlideWithUrl[] {
  return slides
    .map((slide) => ({ ...slide, url: resolveHeroMediaSrc(slide.path) }))
    .filter((slide) => Boolean(slide.url));
}
