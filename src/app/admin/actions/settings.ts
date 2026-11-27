"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/supabase/auth";
import type { SiteSettings } from "@/lib/types";

export type SettingsFormState = {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string>;
};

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
  facebook_url: z.string().trim().max(2048).refine(optionalHttpUrl, "Enter a complete Facebook URL starting with https:// or http://."),
  instagram_url: z.string().trim().max(2048).refine(optionalHttpUrl, "Enter a complete Instagram URL starting with https:// or http://."),
}) satisfies z.ZodType<SiteSettings>;

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function saveSiteSettings(
  _previousState: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const { supabase, user } = await requireAdmin();
  const parsed = settingsSchema.safeParse({
    brand_name: text(formData, "brand_name"),
    brand_tagline: text(formData, "brand_tagline"),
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
    facebook_url: text(formData, "facebook_url"),
    instagram_url: text(formData, "instagram_url"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      if (!fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }

  const { error } = await supabase.from("site_settings").upsert({
    id: true,
    content: parsed.data,
    updated_by: user.id,
    updated_at: new Date().toISOString(),
  });
  if (error) return { status: "error", message: "The website content could not be saved. Please try again." };

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { status: "success", message: "Website content saved and public pages refreshed." };
}
