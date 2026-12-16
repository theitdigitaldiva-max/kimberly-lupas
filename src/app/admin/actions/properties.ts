"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { normalizeNumberText, slugify } from "@/lib/format";
import { getPropertyTypes } from "@/lib/data";
import { requireAdmin } from "@/lib/supabase/auth";

export type PropertyFormState = {
  status: "idle" | "error" | "success";
  message: string;
  fieldErrors?: Record<string, string>;
  propertyId?: string;
};

function buildPropertySchema(allowedPropertyTypes: Set<string>) {
  return z.object({
    id: z.string().uuid().optional(),
    title: z.string().trim().min(3, "Enter a property title.").max(160),
    slug: z.string().trim().min(1).max(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only."),
    description: z.string().trim().min(20, "Add a description of at least 20 characters.").max(10000),
    location: z.string().trim().min(2, "Enter the location.").max(160),
    address: z.string().trim().min(3, "Enter the property address.").max(255),
    property_type: z.string().trim().refine((value) => allowedPropertyTypes.has(value), "Choose a property type."),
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
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function number(formData: FormData, key: string) {
  const value = text(formData, key);
  if (!value) return null;
  const normalized = normalizeNumberText(value);
  if (!normalized || normalized === ".") return Number.NaN;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export async function saveProperty(
  _previousState: PropertyFormState,
  formData: FormData,
): Promise<PropertyFormState> {
  const { supabase, user } = await requireAdmin();
  const title = text(formData, "title");
  const rawId = text(formData, "id");
  const hasRawId = z.string().uuid().safeParse(rawId).success;
  const [activeTypes, existingTypeResult] = await Promise.all([
    getPropertyTypes(),
    hasRawId
      ? supabase.from("properties").select("property_type").eq("id", rawId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (existingTypeResult.error) {
    return { status: "error", message: "The property could not be saved. Please try again." };
  }

  const allowedPropertyTypes = new Set(activeTypes.map((type) => type.value));
  const existingPropertyType = (existingTypeResult.data as { property_type?: string } | null)?.property_type;
  if (existingPropertyType) allowedPropertyTypes.add(existingPropertyType);

  const parsed = buildPropertySchema(allowedPropertyTypes).safeParse({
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

  if (id) {
    const { data: existing, error: existingError } = await supabase
      .from("properties")
      .select("archived_at")
      .eq("id", id)
      .maybeSingle();
    if (existingError || !existing) {
      return { status: "error", message: "The property could not be saved. Please try again." };
    }
    if (existing.archived_at) values.published = false;
  }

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
  if (!propertyId) {
    return { status: "error", message: "The property could not be saved. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
  revalidatePath(`/properties/${parsed.data.slug}`);
  revalidatePath(`/admin/properties/${propertyId}/edit`);
  revalidatePath(`/admin/properties/${propertyId}/images`);
  return { status: "success", message: "Property saved.", propertyId };
}

export async function togglePublished(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = text(formData, "id");
  const published = text(formData, "published") === "true";
  const { error } = await supabase
    .from("properties")
    .update({ published, updated_at: new Date().toISOString() })
    .eq("id", id)
    .is("archived_at", null);
  if (error) throw new Error("Unable to update the publishing status.");
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
}

export async function archiveProperty(id: string): Promise<{ error: string } | void> {
  if (!z.string().uuid().safeParse(id).success) return { error: "This property could not be identified." };
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("properties")
    .update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", id)
    .is("archived_at", null)
    .select("slug")
    .maybeSingle();
  if (error) return { error: "The property could not be archived. Please try again." };
  if (!data) return { error: "This property could not be found or is already archived." };

  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
  revalidatePath(`/properties/${data.slug}`);
  revalidatePath(`/admin/properties/${id}/edit`);
  revalidatePath(`/admin/properties/${id}/images`);
}

export async function restoreProperty(id: string): Promise<{ error: string } | void> {
  if (!z.string().uuid().safeParse(id).success) return { error: "This property could not be identified." };
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("properties")
    .update({ archived_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .not("archived_at", "is", null)
    .select("slug")
    .maybeSingle();
  if (error) return { error: "The property could not be restored. Please try again." };
  if (!data) return { error: "This property could not be found or is not archived." };

  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
  revalidatePath(`/properties/${data.slug}`);
  revalidatePath(`/admin/properties/${id}/edit`);
  revalidatePath(`/admin/properties/${id}/images`);
}

