"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { slugify } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/auth";

export type PropertyFormState = {
  status: "idle" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
};

const propertySchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3, "Enter a property title.").max(160),
  slug: z.string().trim().min(1).max(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only."),
  description: z.string().trim().min(20, "Add a description of at least 20 characters.").max(10000),
  location: z.string().trim().min(2, "Enter the location.").max(160),
  address: z.string().trim().min(3, "Enter the property address.").max(255),
  property_type: z.enum(["house", "condominium", "apartment", "townhouse", "lot", "commercial"]),
  status: z.enum(["for-sale", "for-rent", "pending", "sold"]),
  price: z.number().positive("Enter a price greater than zero.").max(999999999999.99),
  currency: z.string().trim().length(3, "Use a three-letter currency code.").transform((value) => value.toUpperCase()),
  bedrooms: z.number().int().min(0).max(100).nullable(),
  bathrooms: z.number().min(0).max(100).nullable(),
  floor_area: z.number().min(0).max(100000000).nullable(),
  lot_area: z.number().min(0).max(100000000).nullable(),
  amenities: z.array(z.string().trim().min(1).max(100)).max(50),
  featured: z.boolean(),
  published: z.boolean(),
});

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function number(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export async function saveProperty(
  _previousState: PropertyFormState,
  formData: FormData,
): Promise<PropertyFormState> {
  const { supabase, user } = await requireAdmin();
  const title = text(formData, "title");
  const parsed = propertySchema.safeParse({
    id: text(formData, "id") || undefined,
    title,
    slug: slugify(text(formData, "slug") || title),
    description: text(formData, "description"),
    location: text(formData, "location"),
    address: text(formData, "address"),
    property_type: text(formData, "property_type"),
    status: text(formData, "status"),
    price: number(formData, "price"),
    currency: text(formData, "currency") || "PHP",
    bedrooms: number(formData, "bedrooms"),
    bathrooms: number(formData, "bathrooms"),
    floor_area: number(formData, "floor_area"),
    lot_area: number(formData, "lot_area"),
    amenities: text(formData, "amenities").split("\n").map((item) => item.trim()).filter(Boolean),
    featured: formData.get("featured") === "on",
    published: formData.get("published") === "on",
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      if (!fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }

  const { id, ...values } = parsed.data;
  const query = id
    ? supabase.from("properties").update({ ...values, updated_at: new Date().toISOString() }).eq("id", id).select("id").maybeSingle()
    : supabase.from("properties").insert({ ...values, created_by: user.id }).select("id").single();
  const { data, error } = await query;

  if (error) {
    if (error.code === "23505") {
      return { status: "error", message: "That URL slug is already in use.", fieldErrors: { slug: "Choose a unique URL slug." } };
    }
    return { status: "error", message: "The property could not be saved. Please try again." };
  }

  const propertyId = data?.id ?? id;
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
  if (propertyId) {
    revalidatePath(`/properties/${parsed.data.slug}`);
    revalidatePath(`/admin/properties/${propertyId}/edit`);
    redirect(`/admin/properties/${propertyId}/edit?saved=1`);
  }
  redirect("/admin/properties");
}

export async function togglePublished(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const published = text(formData, "published") === "true";
  const { error } = await supabase.from("properties").update({ published, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error("Unable to update the publishing status.");
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
}

export async function deleteProperty(id: string): Promise<{ error: string } | void> {
  const { supabase } = await requireAdmin();
  const { data: images, error: imageError } = await supabase.from("property_images").select("storage_path").eq("property_id", id);
  if (imageError) return { error: "Unable to prepare this property for deletion." };

  if (images?.length) {
    const { error: storageError } = await supabase.storage.from("property-images").remove(images.map((image) => image.storage_path));
    if (storageError) return { error: "The property images could not be removed. Please try again." };
  }

  const { error } = await supabase.from("properties").delete().eq("id", id);
  if (error) return { error: "The property could not be deleted. Please try again." };

  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
  redirect("/admin/properties");
}

