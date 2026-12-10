import type { HeroSlide, HeroSlideKind, HeroSlideWithUrl, ListingHeroPhoto, PropertyWithImages } from "@/lib/types";

export const HERO_BUCKET = "hero-media";
export const HERO_UPLOAD_PREFIX = "hero";
export const MAX_HERO_SLIDES = 8;
export const MAX_HERO_IMAGE_SIZE = 8 * 1024 * 1024;
export const MAX_HERO_VIDEO_SIZE = 45 * 1024 * 1024;
export const MIN_HERO_SECONDS = 2;
export const MAX_HERO_SECONDS = 20;
export const DEFAULT_HERO_AUTO_SECONDS = 5;
export const MIN_HERO_AUTO_LIMIT = 1;
export const MAX_HERO_AUTO_LIMIT = 16;
export const DEFAULT_HERO_AUTO_LIMIT = 12;

const HERO_KINDS: HeroSlideKind[] = ["image", "video"];
const STORAGE_PATH_RE = /^hero\/[A-Za-z0-9][A-Za-z0-9._-]{0,179}$/;
const BUNDLED_PATH_RE = /^\/[A-Za-z0-9._/-]{1,200}$/;

export function isHeroKind(value: unknown): value is HeroSlideKind {
  return typeof value === "string" && (HERO_KINDS as string[]).includes(value);
}

export function isHeroSlidePath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const path = value.trim();
  if (!path || path.includes("..")) return false;
  return STORAGE_PATH_RE.test(path) || BUNDLED_PATH_RE.test(path);
}

export function isUploadedHeroPath(value: unknown): value is string {
  return isHeroSlidePath(value) && value.trim().startsWith(`${HERO_UPLOAD_PREFIX}/`);
}

export function clampHeroSeconds(value: unknown): number {
  const seconds = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(seconds)) return 6;
  return Math.min(MAX_HERO_SECONDS, Math.max(MIN_HERO_SECONDS, Math.round(seconds)));
}

export function normalizeHeroSlides(value: unknown): HeroSlide[] {
  if (!Array.isArray(value)) return [];

  const slides: HeroSlide[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    if (!isHeroKind(raw.kind) || !isHeroSlidePath(raw.path)) continue;

    const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 80) : `hero-${slides.length}`;
    slides.push({
      id,
      kind: raw.kind,
      path: (raw.path as string).trim(),
      alt: typeof raw.alt === "string" ? raw.alt.trim().slice(0, 200) : "",
      seconds: clampHeroSeconds(raw.seconds),
    });
    if (slides.length >= MAX_HERO_SLIDES) break;
  }
  return slides;
}

export function heroObjectPaths(slides: HeroSlide[]): string[] {
  return slides.filter((slide) => isUploadedHeroPath(slide.path)).map((slide) => slide.path.trim());
}

export function clampHeroAutoLimit(value: unknown): number {
  const limit = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(limit)) return DEFAULT_HERO_AUTO_LIMIT;
  return Math.min(MAX_HERO_AUTO_LIMIT, Math.max(MIN_HERO_AUTO_LIMIT, Math.round(limit)));
}

export function normalizeHeroAutoId(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 80) : "";
}

export function collectListingHeroPhotos(properties: PropertyWithImages[]): ListingHeroPhoto[] {
  const photos: ListingHeroPhoto[] = [];
  for (const property of properties) {
    for (const image of property.images) {
      if (!image.url) continue;
      photos.push({
        id: image.id,
        url: image.url,
        storage_path: image.storage_path,
        alt_text: image.alt_text,
        sort_order: image.sort_order,
        is_cover: image.is_cover,
        created_at: image.created_at,
        property_id: property.id,
        property_title: property.title,
        property_slug: property.slug,
      });
    }
  }
  return photos;
}

export function buildListingHeroSlides(
  photos: ListingHeroPhoto[],
  options: { seconds: unknown; limit: unknown; firstImageId?: unknown },
): HeroSlideWithUrl[] {
  const seconds = clampHeroSeconds(options.seconds);
  const limit = clampHeroAutoLimit(options.limit);
  const firstImageId = normalizeHeroAutoId(options.firstImageId);

  const ordered = [...photos].sort(
    (a, b) =>
      Number(b.is_cover) - Number(a.is_cover) ||
      a.property_title.localeCompare(b.property_title) ||
      a.sort_order - b.sort_order,
  );

  if (firstImageId) {
    const index = ordered.findIndex((photo) => photo.id === firstImageId);
    if (index > 0) {
      const [pinned] = ordered.splice(index, 1);
      ordered.unshift(pinned);
    }
  }

  return ordered.slice(0, limit).map((photo) => ({
    id: photo.id,
    kind: "image",
    path: photo.storage_path,
    alt: (photo.alt_text || `${photo.property_title} — listing photo`).trim().slice(0, 200),
    seconds,
    url: photo.url,
  }));
}
