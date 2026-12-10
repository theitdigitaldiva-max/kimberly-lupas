import type { HeroSlide, HeroSlideKind } from "@/lib/types";

export const HERO_BUCKET = "hero-media";
export const HERO_UPLOAD_PREFIX = "hero";
export const MAX_HERO_SLIDES = 8;
export const MAX_HERO_IMAGE_SIZE = 8 * 1024 * 1024;
export const MAX_HERO_VIDEO_SIZE = 45 * 1024 * 1024;
export const MIN_HERO_SECONDS = 2;
export const MAX_HERO_SECONDS = 20;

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
