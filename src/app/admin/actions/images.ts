"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/supabase/auth";

const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const BUCKET = "property-images";

const imageIdsSchema = z.object({
  propertyId: z.string().uuid(),
  imageId: z.string().uuid(),
});

const videoIdsSchema = z.object({
  propertyId: z.string().uuid(),
  videoId: z.string().uuid(),
});

export type ImageFormState = {
  status: "idle" | "error" | "success";
  message: string;
};

type ImageActionResult = { error?: string; success?: boolean };

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function imageMimeType(bytes: Buffer) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", extension: "jpg" };
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes.toString("ascii", 1, 4) === "PNG" &&
    bytes.toString("ascii", 4, 8) === "\r\n\u001a\n"
  ) {
    return { mime: "image/png", extension: "png" };
  }
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return { mime: "image/webp", extension: "webp" };
  }
  return null;
}

async function revalidateProperty(propertyId: string, slug?: string) {
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath(`/admin/properties/${propertyId}/images`);
  revalidatePath(`/admin/properties/${propertyId}/edit`);
  if (slug) revalidatePath(`/properties/${slug}`);
}

export async function uploadPropertyImage(
  _previousState: ImageFormState,
  formData: FormData,
): Promise<ImageFormState> {
  const { supabase } = await requireAdmin();
  const propertyId = text(formData, "propertyId");
  if (!z.string().uuid().safeParse(propertyId).success) {
    return { status: "error", message: "This property could not be identified." };
  }

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Choose an image to upload." };
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return { status: "error", message: "Choose an image smaller than 4 MB." };
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = imageMimeType(bytes);
  if (!detected) {
    return { status: "error", message: "Use a valid JPEG, PNG, or WebP image." };
  }

  const { data: property, error: propertyError } = await supabase
    .from("properties")
    .select("id, slug")
    .eq("id", propertyId)
    .maybeSingle();
  if (propertyError || !property) {
    return { status: "error", message: "This property could not be found." };
  }

  const safeName = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "property";
  const storagePath = `${propertyId}/${randomUUID()}-${safeName}.${detected.extension}`;
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(storagePath, bytes, {
    contentType: detected.mime,
    cacheControl: "3600",
    upsert: false,
  });
  if (uploadError) {
    return { status: "error", message: "The image could not be uploaded. Please try again." };
  }

  const { data: latest, error: orderError } = await supabase
    .from("property_images")
    .select("sort_order")
    .eq("property_id", propertyId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (orderError) {
    await supabase.storage.from(BUCKET).remove([storagePath]);
    return { status: "error", message: "The image order could not be prepared. Please try again." };
  }

  const { error: insertError } = await supabase.from("property_images").insert({
    property_id: propertyId,
    storage_path: storagePath,
    alt_text: "",
    sort_order: (latest?.sort_order ?? -1) + 1,
    is_cover: false,
  });
  if (insertError) {
    await supabase.storage.from(BUCKET).remove([storagePath]);
    return { status: "error", message: "The image could not be added to this property." };
  }

  await revalidateProperty(propertyId, property.slug);
  return { status: "success", message: "Image uploaded. Add alt text or choose it as the cover below." };
}

export async function updatePropertyImage(formData: FormData): Promise<ImageActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = imageIdsSchema.safeParse({
    propertyId: text(formData, "propertyId"),
    imageId: text(formData, "imageId"),
  });
  if (!parsed.success) return { error: "This image could not be identified." };

  const altText = text(formData, "altText");
  if (altText.length > 300) return { error: "Keep the alt text under 300 characters." };
  const sortOrder = Number(text(formData, "sortOrder"));
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
    return { error: "Enter a valid whole-number display order." };
  }

  const { data: image, error: imageError } = await supabase
    .from("property_images")
    .select("property_id, properties(slug)")
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null)
    .maybeSingle();
  if (imageError || !image) return { error: "This image could not be found." };

  const { error } = await supabase
    .from("property_images")
    .update({ alt_text: altText, sort_order: sortOrder })
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null);
  if (error) return { error: "The image details could not be saved." };

  const slug = image.properties[0]?.slug;
  await revalidateProperty(parsed.data.propertyId, slug);
  return { success: true };
}

export async function setPropertyCover(formData: FormData): Promise<ImageActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = imageIdsSchema.safeParse({
    propertyId: text(formData, "propertyId"),
    imageId: text(formData, "imageId"),
  });
  if (!parsed.success) return { error: "This image could not be identified." };

  const { data: image, error: imageError } = await supabase
    .from("property_images")
    .select("property_id, properties(slug)")
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null)
    .maybeSingle();
  if (imageError || !image) return { error: "This image could not be found." };

  const { error: clearError } = await supabase
    .from("property_images")
    .update({ is_cover: false })
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null);
  if (clearError) return { error: "The cover image could not be changed." };

  const { error } = await supabase
    .from("property_images")
    .update({ is_cover: true })
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null);
  if (error) return { error: "The cover image could not be changed." };

  const slug = image.properties[0]?.slug;
  await revalidateProperty(parsed.data.propertyId, slug);
  return { success: true };
}

export async function archivePropertyImage(formData: FormData): Promise<ImageActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = imageIdsSchema.safeParse({
    propertyId: text(formData, "propertyId"),
    imageId: text(formData, "imageId"),
  });
  if (!parsed.success) return { error: "This image could not be identified." };

  const { data: image, error: imageError } = await supabase
    .from("property_images")
    .select("property_id, is_cover, properties(slug)")
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null)
    .maybeSingle();
  if (imageError || !image) return { error: "This image could not be found." };

  const { error } = await supabase
    .from("property_images")
    .update({ archived_at: new Date().toISOString(), is_cover: false })
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId);
  if (error) return { error: "The image could not be archived. Please try again." };
  await revalidateProperty(parsed.data.propertyId, image.properties[0]?.slug);

  if (image.is_cover) {
    const { data: nextCover } = await supabase
      .from("property_images")
      .select("id")
      .eq("property_id", parsed.data.propertyId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (nextCover) {
      const { error: coverError } = await supabase
        .from("property_images")
        .update({ is_cover: true })
        .eq("id", nextCover.id);
      if (coverError) return { error: "The image was archived, but the next cover could not be selected." };
    }
  }

  const slug = image.properties[0]?.slug;
  await revalidateProperty(parsed.data.propertyId, slug);
  return { success: true };
}

export async function restorePropertyImage(formData: FormData): Promise<ImageActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = imageIdsSchema.safeParse({
    propertyId: text(formData, "propertyId"),
    imageId: text(formData, "imageId"),
  });
  if (!parsed.success) return { error: "This image could not be identified." };

  const { data: image, error: imageError } = await supabase
    .from("property_images")
    .select("property_id, properties(slug)")
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId)
    .not("archived_at", "is", null)
    .maybeSingle();
  if (imageError || !image) return { error: "This archived image could not be found." };

  const { error } = await supabase
    .from("property_images")
    .update({ archived_at: null, is_cover: false })
    .eq("id", parsed.data.imageId)
    .eq("property_id", parsed.data.propertyId);
  if (error) return { error: "The image could not be restored. Please try again." };
  await revalidateProperty(parsed.data.propertyId, image.properties[0]?.slug);

  const { data: currentCover } = await supabase
    .from("property_images")
    .select("id")
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null)
    .eq("is_cover", true)
    .maybeSingle();
  if (!currentCover) {
    const { error: coverError } = await supabase
      .from("property_images")
      .update({ is_cover: true })
      .eq("id", parsed.data.imageId);
    if (coverError) return { error: "The image was restored, but it could not be selected as the cover." };
  }

  const slug = image.properties[0]?.slug;
  await revalidateProperty(parsed.data.propertyId, slug);
  return { success: true };
}

export async function archivePropertyVideo(formData: FormData): Promise<ImageActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = videoIdsSchema.safeParse({
    propertyId: text(formData, "propertyId"),
    videoId: text(formData, "videoId"),
  });
  if (!parsed.success) return { error: "This video could not be identified." };

  const { data: video, error: videoError } = await supabase
    .from("property_videos")
    .select("property_id, properties(slug)")
    .eq("id", parsed.data.videoId)
    .eq("property_id", parsed.data.propertyId)
    .is("archived_at", null)
    .maybeSingle();
  if (videoError || !video) return { error: "This video could not be found." };

  const { error } = await supabase
    .from("property_videos")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", parsed.data.videoId)
    .eq("property_id", parsed.data.propertyId);
  if (error) return { error: "The video could not be archived. Please try again." };

  const slug = video.properties[0]?.slug;
  await revalidateProperty(parsed.data.propertyId, slug);
  return { success: true };
}

export async function restorePropertyVideo(formData: FormData): Promise<ImageActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = videoIdsSchema.safeParse({
    propertyId: text(formData, "propertyId"),
    videoId: text(formData, "videoId"),
  });
  if (!parsed.success) return { error: "This video could not be identified." };

  const { data: video, error: videoError } = await supabase
    .from("property_videos")
    .select("property_id, properties(slug)")
    .eq("id", parsed.data.videoId)
    .eq("property_id", parsed.data.propertyId)
    .not("archived_at", "is", null)
    .maybeSingle();
  if (videoError || !video) return { error: "This archived video could not be found." };

  const { error } = await supabase
    .from("property_videos")
    .update({ archived_at: null })
    .eq("id", parsed.data.videoId)
    .eq("property_id", parsed.data.propertyId);
  if (error) return { error: "The video could not be restored. Please try again." };

  const slug = video.properties[0]?.slug;
  await revalidateProperty(parsed.data.propertyId, slug);
  return { success: true };
}
