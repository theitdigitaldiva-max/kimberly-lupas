"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { detectImageSignature } from "@/lib/image-signature";
import {
  clampHeroAutoLimit,
  clampHeroSeconds,
  normalizeHeroAutoId,
  normalizeHeroSlides,
} from "@/lib/hero-slides";
import { SOCIAL_PLATFORM_LABELS, SOCIAL_PLATFORMS } from "@/lib/social";
import { requireAdmin } from "@/lib/supabase/auth";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/types";

export type SettingsFormState = {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string>;
};

const MAX_BROKERAGE_LOGO_SIZE = 1024 * 1024;
const BROKERAGE_BUCKET = "site-assets";

function optionalHttpUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const settingsSchema = z.object({
  brand_name: z.string().trim().min(2, "Enter the website name.").max(100),
  brand_tagline: z.string().trim().min(2, "Enter a short tagline.").max(200),
  show_brokerage_badge: z.boolean(),
  brokerage_name: z.string().trim().max(160),
  brokerage_logo_path: z.string().trim().max(1024),
  agent_name: z.string().trim().min(2, "Enter the agent’s full name.").max(100),
  agent_role: z.string().trim().min(2, "Enter the agent’s role.").max(100),
  agent_license_no: z.string().trim().max(80),
  agent_languages: z.string().trim().max(200),
  hero_eyebrow: z.string().trim().min(2, "Enter the homepage eyebrow text.").max(120),
  hero_title: z.string().trim().min(3, "Enter the homepage heading.").max(200),
  hero_description: z.string().trim().min(10, "Add a short homepage introduction.").max(1000),
  about_eyebrow: z.string().trim().min(2, "Enter the About page eyebrow text.").max(120),
  about_heading: z.string().trim().min(3, "Enter the About page heading.").max(200),
  about_text: z.string().trim().min(20, "Add at least 20 characters about the business.").max(5000),
  contact_heading: z.string().trim().min(3, "Enter the contact page heading.").max(200),
  contact_text: z.string().trim().min(10, "Add a short contact introduction.").max(1000),
  contact_email: z.string().trim().max(320).refine((value) => !value || z.email().safeParse(value).success, "Enter a valid email address."),
  contact_phone: z.string().trim().max(40),
  office_address: z.string().trim().max(300),
  office_hours: z.string().trim().max(200),
})

const socialLinkSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS),
  url: z.string().trim().min(1, "Enter the full link, or remove the empty row.").max(2048).refine(
    optionalHttpUrl,
    "Use a complete link starting with https:// or http://.",
  ),
})

const socialLinksSchema = z
  .array(socialLinkSchema)
  .max(10, "Add up to 10 social links.")
  .superRefine((links, ctx) => {
    const seen = new Set<string>();
    for (const link of links) {
      if (seen.has(link.platform)) {
        ctx.addIssue({ code: "custom", message: `${SOCIAL_PLATFORM_LABELS[link.platform]} is listed twice.` });
      }
      seen.add(link.platform);
    }
  });

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function readSocialLinks(formData: FormData) {
  const raw = text(formData, "social_links");
  let value: unknown = [];
  try {
    value = raw ? JSON.parse(raw) : [];
  } catch {
    value = [];
  }
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (item && typeof item === "object" ? item as Record<string, unknown> : {}))
    .map((item) => ({
      platform: typeof item.platform === "string" ? item.platform : "",
      url: typeof item.url === "string" ? item.url.trim() : "",
    }))
    .filter((link) => link.url.length > 0);
}

function storageObjectPath(path: string) {
  const trimmed = path.trim();
  if (!trimmed || trimmed.startsWith("/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) return "";
  return trimmed.replace(/^\/+/, "");
}

export async function saveSiteSettings(
  _previousState: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const { supabase, user } = await requireAdmin();
  const showBrokerageBadge = formData.get("show_brokerage_badge") === "on";
  const removeBrokerageLogo = formData.get("remove_brokerage_logo") === "on";
  const brokerageName = text(formData, "brokerage_name");

  const { data: existingRow } = await supabase
    .from("site_settings")
    .select("content")
    .eq("id", true)
    .maybeSingle();
  const existingContent = existingRow?.content && typeof existingRow.content === "object" && !Array.isArray(existingRow.content)
    ? existingRow.content as Partial<SiteSettings>
    : {};
  const mergedSettings: SiteSettings = { ...DEFAULT_SITE_SETTINGS, ...existingContent };
  const existingLogoPath = typeof mergedSettings.brokerage_logo_path === "string"
    ? mergedSettings.brokerage_logo_path.trim()
    : "";
  let brokerageLogoPath = removeBrokerageLogo ? "" : existingLogoPath;

  const parsed = settingsSchema.safeParse({
    brand_name: text(formData, "brand_name"),
    brand_tagline: text(formData, "brand_tagline"),
    show_brokerage_badge: showBrokerageBadge,
    brokerage_name: brokerageName,
    brokerage_logo_path: brokerageLogoPath,
    agent_name: text(formData, "agent_name"),
    agent_role: text(formData, "agent_role"),
    agent_license_no: text(formData, "agent_license_no"),
    agent_languages: text(formData, "agent_languages"),
    hero_eyebrow: text(formData, "hero_eyebrow"),
    hero_title: text(formData, "hero_title"),
    hero_description: text(formData, "hero_description"),
    about_eyebrow: text(formData, "about_eyebrow"),
    about_heading: text(formData, "about_heading"),
    about_text: text(formData, "about_text"),
    contact_heading: text(formData, "contact_heading"),
    contact_text: text(formData, "contact_text"),
    contact_email: text(formData, "contact_email"),
    contact_phone: text(formData, "contact_phone"),
    office_address: text(formData, "office_address"),
    office_hours: text(formData, "office_hours"),
  });

  const socialLinks = socialLinksSchema.safeParse(readSocialLinks(formData));

  if (!parsed.success || !socialLinks.success) {
    const fieldErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
    }
    if (!socialLinks.success) {
      fieldErrors.social_links = socialLinks.error.issues[0]?.message ?? "Check the social links.";
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }

  if (showBrokerageBadge && !brokerageName) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors: { brokerage_name: "Enter the brokerage name when the badge is shown." },
    };
  }

  const file = formData.get("brokerage_logo");
  let uploadedPath = "";
  if (file instanceof File && file.size > 0) {
    if (!showBrokerageBadge) {
      return {
        status: "error",
        message: "Please check the highlighted fields.",
        fieldErrors: { brokerage_logo: "Enable the brokerage badge before uploading a logo." },
      };
    }
    if (file.size > MAX_BROKERAGE_LOGO_SIZE) {
      return {
        status: "error",
        message: "Please check the highlighted fields.",
        fieldErrors: { brokerage_logo: "Use a logo smaller than 1 MB." },
      };
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const detected = detectImageSignature(new Uint8Array(bytes));
    if (!detected) {
      return {
        status: "error",
        message: "Please check the highlighted fields.",
        fieldErrors: { brokerage_logo: "Use a valid PNG, JPEG, or WebP logo." },
      };
    }

    const safeName = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "brokerage";
    uploadedPath = `brokerage-logos/${randomUUID()}-${safeName}.${detected.extension}`;
    const { error: uploadError } = await supabase.storage.from(BROKERAGE_BUCKET).upload(uploadedPath, bytes, {
      contentType: detected.mime,
      cacheControl: "3600",
      upsert: false,
    });
    if (uploadError) {
      return {
        status: "error",
        message: "Please check the highlighted fields.",
        fieldErrors: { brokerage_logo: "The brokerage logo could not be uploaded. Please try again." },
      };
    }
    brokerageLogoPath = uploadedPath;
  }

  const settingsToSave: SiteSettings = {
    ...parsed.data,
    social_links: socialLinks.data,
    brokerage_logo_path: brokerageLogoPath,
    hero_slides: normalizeHeroSlides(mergedSettings.hero_slides),
    hero_auto_enabled: mergedSettings.hero_auto_enabled,
    hero_auto_seconds: clampHeroSeconds(mergedSettings.hero_auto_seconds),
    hero_auto_limit: clampHeroAutoLimit(mergedSettings.hero_auto_limit),
    hero_auto_first_image_id: normalizeHeroAutoId(mergedSettings.hero_auto_first_image_id),
  };
  const { error } = await supabase.from("site_settings").upsert({
    id: true,
    content: settingsToSave,
    updated_by: user.id,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    if (uploadedPath) await supabase.storage.from(BROKERAGE_BUCKET).remove([uploadedPath]);
    return { status: "error", message: "The website content could not be saved. Please try again." };
  }

  const oldStoragePath = storageObjectPath(existingLogoPath);
  const nextStoragePath = storageObjectPath(brokerageLogoPath);
  if (oldStoragePath && oldStoragePath !== nextStoragePath) {
    await supabase.storage.from(BROKERAGE_BUCKET).remove([oldStoragePath]);
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { status: "success", message: "Website content saved and public pages refreshed." };
}
