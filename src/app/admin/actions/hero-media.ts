"use server";

import { revalidatePath } from "next/cache";
import { HERO_BUCKET, heroObjectPaths, normalizeHeroSlides } from "@/lib/hero-slides";
import { requireAdmin } from "@/lib/supabase/auth";
import { DEFAULT_SITE_SETTINGS, type HeroSlide, type SiteSettings } from "@/lib/types";

export type HeroMediaActionResult = {
  error?: string;
  message?: string;
};

async function readStoredSettings(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"]) {
  const { data, error } = await supabase
    .from("site_settings")
    .select("content")
    .eq("id", true)
    .maybeSingle();

  if (error) return null;

  const content = data?.content;
  const partial = content && typeof content === "object" && !Array.isArray(content)
    ? (content as Partial<SiteSettings>)
    : {};
  return { ...DEFAULT_SITE_SETTINGS, ...partial } as SiteSettings;
}

export async function saveHeroSlides(payload: unknown): Promise<HeroMediaActionResult> {
  if (!Array.isArray(payload)) {
    return { error: "The backdrop items could not be read. Reload the page and try again." };
  }

  const { supabase, user } = await requireAdmin();
  const slides = normalizeHeroSlides(payload);
  if (slides.length === 0) {
    return { error: "Keep at least one image or video in the rotation." };
  }
  if (slides.length !== payload.length) {
    return { error: "One of the backdrop items is no longer valid. Remove it and save again." };
  }

  const settings = await readStoredSettings(supabase);
  if (!settings) return { error: "Website settings could not be loaded. Please try again." };

  const previousPaths = heroObjectPaths(settings.hero_slides);
  const keptPaths = new Set(heroObjectPaths(slides));
  const orphanPaths = previousPaths.filter((path) => !keptPaths.has(path));

  const nextSettings: SiteSettings = { ...settings, hero_slides: slides as HeroSlide[] };
  const { error } = await supabase.from("site_settings").upsert({
    id: true,
    content: nextSettings,
    updated_by: user.id,
    updated_at: new Date().toISOString(),
  });

  if (error) return { error: "The homepage backdrop could not be saved. Please try again." };

  if (orphanPaths.length > 0) {
    await supabase.storage.from(HERO_BUCKET).remove(orphanPaths);
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/hero-media");
  return {
    message: `Backdrop saved. The homepage now rotates ${slides.length} ${slides.length === 1 ? "item" : "items"}.`,
  };
}

export async function discardUploadedHeroMedia(payload: unknown): Promise<HeroMediaActionResult> {
  if (!Array.isArray(payload) || payload.length === 0) return { message: "Nothing to clean up." };
  if (payload.length > 8) return { error: "Too many files to clean up at once." };

  const { supabase } = await requireAdmin();
  const settings = await readStoredSettings(supabase);
  if (!settings) return { error: "Website settings could not be loaded. Please try again." };

  const inUse = new Set(heroObjectPaths(settings.hero_slides));
  const requested = payload.filter((path): path is string => typeof path === "string");
  const safePaths = normalizeHeroSlides(
    requested.map((path) => ({ id: path, kind: "image", path, alt: "", seconds: 6 })),
  )
    .map((slide) => slide.path.trim())
    .filter((path) => path.startsWith("hero/") && !inUse.has(path));

  if (safePaths.length > 0) {
    await supabase.storage.from(HERO_BUCKET).remove(safePaths);
  }

  return { message: "Unused uploads removed." };
}
