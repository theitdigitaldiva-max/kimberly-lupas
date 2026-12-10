"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { slugify } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/auth";

export type PropertyTypeActionResult = {
  error?: string;
  message?: string;
};

const labelSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s+/g, " "))
  .refine((value) => value.length >= 2, "Enter a name with at least 2 characters.")
  .refine((value) => value.length <= 80, "Keep the property type name under 80 characters.");

const idSchema = z.string().uuid();

function failure(message: string): PropertyTypeActionResult {
  return { error: message };
}

function revalidatePropertyTypePages() {
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/admin/properties");
  revalidatePath("/admin/property-types");
}

async function findDuplicateLabel(
  supabase: SupabaseClient,
  label: string,
  excludedSlug?: string,
) {
  const { data, error } = await supabase.from("property_types").select("slug, label");
  if (error) return undefined;

  const normalizedLabel = label.toLowerCase();
  return (data ?? [])
    .map((row) => row as unknown as { slug: string; label: string })
    .find((row) => row.slug !== excludedSlug && row.label.toLowerCase() === normalizedLabel)?.slug;
}

export async function createPropertyType(formData: FormData): Promise<PropertyTypeActionResult> {
  const { supabase } = await requireAdmin();
  const parsedLabel = labelSchema.safeParse(String(formData.get("label") ?? ""));
  if (!parsedLabel.success) return failure(parsedLabel.error.issues[0]?.message ?? "Enter a property type name.");

  const label = parsedLabel.data;
  const slug = slugify(label);
  if (!slug) return failure("Use letters and numbers in the property type name.");
  if (slug.length > 90) return failure("That property type name is too long.");

  const { data: existing, error: existingError } = await supabase
    .from("property_types")
    .select("id, archived_at")
    .eq("slug", slug)
    .maybeSingle();

  if (existingError) return failure("The property type could not be saved. Please try again.");
  if (existing && !(existing as unknown as { archived_at: string | null }).archived_at) {
    return failure("That property type already exists.");
  }

  const duplicateLabel = await findDuplicateLabel(supabase, label, slug);
  if (duplicateLabel) return failure("A property type with that name already exists.");

  if (existing) {
    const { error: restoreError } = await supabase
      .from("property_types")
      .update({ label, archived_at: null, updated_at: new Date().toISOString() })
      .eq("slug", slug);
    if (restoreError) return failure("The archived property type could not be restored. Please try again.");
    revalidatePropertyTypePages();
    return { message: `Restored ${label}.` };
  }

  const { error: insertError } = await supabase.from("property_types").insert({ slug, label });
  if (insertError) {
    if (insertError.code === "23505") return failure("That property type already exists.");
    return failure("The property type could not be saved. Please try again.");
  }

  revalidatePropertyTypePages();
  return { message: `Added ${label}.` };
}

export async function renamePropertyType(formData: FormData): Promise<PropertyTypeActionResult> {
  const { supabase } = await requireAdmin();
  const parsedId = idSchema.safeParse(String(formData.get("id") ?? ""));
  const parsedLabel = labelSchema.safeParse(String(formData.get("label") ?? ""));
  if (!parsedId.success) return failure("This property type could not be identified.");
  if (!parsedLabel.success) return failure(parsedLabel.error.issues[0]?.message ?? "Enter a property type name.");

  const label = parsedLabel.data;
  const { data: current, error: currentError } = await supabase
    .from("property_types")
    .select("slug")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (currentError || !current) return failure("The property type could not be found.");

  const duplicateLabel = await findDuplicateLabel(supabase, label, (current as unknown as { slug: string }).slug);
  if (duplicateLabel) return failure("A property type with that name already exists.");

  const { error: updateError } = await supabase
    .from("property_types")
    .update({ label, updated_at: new Date().toISOString() })
    .eq("id", parsedId.data);
  if (updateError) return failure("The property type name could not be updated. Please try again.");

  revalidatePropertyTypePages();
  return { message: `Renamed to ${label}.` };
}

export async function togglePropertyType(formData: FormData): Promise<PropertyTypeActionResult> {
  const { supabase } = await requireAdmin();
  const parsedId = idSchema.safeParse(String(formData.get("id") ?? ""));
  if (!parsedId.success) return failure("This property type could not be identified.");

  const { data: current, error: currentError } = await supabase
    .from("property_types")
    .select("label, archived_at")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (currentError || !current) return failure("The property type could not be found.");

  const row = current as unknown as { label: string; archived_at: string | null };
  const now = new Date().toISOString();

  if (row.archived_at) {
    const { error } = await supabase
      .from("property_types")
      .update({ archived_at: null, updated_at: now })
      .eq("id", parsedId.data);
    if (error) return failure(`${row.label} could not be restored. Please try again.`);
    revalidatePropertyTypePages();
    return { message: `Restored ${row.label}.` };
  }

  const { count, error: countError } = await supabase
    .from("property_types")
    .select("*", { count: "exact", head: true })
    .is("archived_at", null);

  if (countError) return failure(`${row.label} could not be archived. Please try again.`);
  if ((count ?? 0) <= 1) return failure("At least one property type must remain active.");

  const { error } = await supabase
    .from("property_types")
    .update({ archived_at: now, updated_at: now })
    .eq("id", parsedId.data);
  if (error) return failure(`${row.label} could not be archived. Please try again.`);

  revalidatePropertyTypePages();
  return { message: `Archived ${row.label}. Existing listings remain visible.` };
}
