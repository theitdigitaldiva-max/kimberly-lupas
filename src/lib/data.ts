import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin, requireSuperAdmin } from "@/lib/supabase/auth";
import { STARTER_PROPERTIES } from "@/lib/starter-listings";
import {
  DEFAULT_SITE_SETTINGS,
  type AdminUser,
  type Inquiry,
  type InquiryStatus,
  type Property,
  type PropertyImage,
  type PropertyImageWithUrl,
  type PropertyVideo,
  type PropertyVideoWithUrl,
  type PropertyWithImages,
  type SiteSettings,
} from "@/lib/types";

export type PropertyFilters = {
  q?: string;
  type?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  beds?: number;
};

type InquiryWithProperty = Inquiry & {
  property: { title: string; slug: string } | null;
};

function canPreviewStarterProperties() {
  return process.env.NODE_ENV === "development" || process.env.STARTER_LISTINGS_PREVIEW === "true";
}

function filterStarterProperties(filters: PropertyFilters): PropertyWithImages[] {
  const query = filters.q?.trim().toLowerCase();
  return STARTER_PROPERTIES.filter((property) => {
    if (query && ![property.title, property.location, property.address].some((value) => value.toLowerCase().includes(query))) {
      return false;
    }
    if (filters.type && property.property_type !== filters.type) return false;
    if (filters.status && property.status !== filters.status) return false;
    if (filters.minPrice !== undefined && property.price < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && property.price > filters.maxPrice) return false;
    if (filters.beds !== undefined && (property.bedrooms === null || property.bedrooms < filters.beds)) return false;
    return true;
  });
}

async function attachSignedImages(
  supabase: SupabaseClient,
  properties: Property[],
  includeUnsigned = false,
  includeVideos = false,
): Promise<PropertyWithImages[]> {
  if (properties.length === 0) return [];

  const propertyIds = properties.map((property) => property.id);
  let imageQuery = supabase
    .from("property_images")
    .select("*")
    .in("property_id", propertyIds)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  let videoQuery = supabase
    .from("property_videos")
    .select("*")
    .in("property_id", propertyIds)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!includeUnsigned) {
    imageQuery = imageQuery.is("archived_at", null);
    videoQuery = videoQuery.is("archived_at", null);
  }

  const [{ data: imageData, error: imageError }, { data: videoData, error: videoError }] = await Promise.all([
    imageQuery,
    includeVideos ? videoQuery : Promise.resolve({ data: [] as PropertyVideo[], error: null }),
  ]);

  if (imageError) throw new Error(`Unable to load property images: ${imageError.message}`);
  if (videoError) throw new Error(`Unable to load property videos: ${videoError.message}`);

  const images = (imageData ?? []) as PropertyImage[];
  const videos = (videoData ?? []) as PropertyVideo[];
  const signedUrls = new Map<string, string>();
  const signedVideoUrls = new Map<string, string>();

  await Promise.all([
    ...images.map(async (image) => {
      const { data: signed, error: signError } = await supabase.storage
        .from("property-images")
        .createSignedUrl(image.storage_path, 3600);
      if (!signError && signed?.signedUrl) signedUrls.set(image.id, signed.signedUrl);
    }),
    ...videos.map(async (video) => {
      const { data: signed, error: signError } = await supabase.storage
        .from("property-videos")
        .createSignedUrl(video.storage_path, 3600);
      if (!signError && signed?.signedUrl) signedVideoUrls.set(video.id, signed.signedUrl);
    }),
  ]);

  return properties.map((property) => {
    const imagesWithUrls = images
      .filter((image) => image.property_id === property.id)
      .map((image): PropertyImageWithUrl => ({
        ...image,
        url: signedUrls.get(image.id) ?? "",
      }));
    const videosWithUrls = videos
      .filter((video) => video.property_id === property.id)
      .map((video): PropertyVideoWithUrl => ({
        ...video,
        url: signedVideoUrls.get(video.id) ?? "",
      }));
    return {
      ...property,
      images: includeUnsigned ? imagesWithUrls : imagesWithUrls.filter((image) => image.url),
      videos: includeUnsigned ? videosWithUrls : videosWithUrls.filter((video) => video.url),
    };
  });
}

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!isSupabaseConfigured()) return { ...DEFAULT_SITE_SETTINGS };

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.from("site_settings").select("content").eq("id", true).maybeSingle();

  if (error) throw new Error(`Unable to load website settings: ${error.message}`);
  if (!data?.content || typeof data.content !== "object" || Array.isArray(data.content)) {
    return { ...DEFAULT_SITE_SETTINGS };
  }

  return { ...DEFAULT_SITE_SETTINGS, ...(data.content as Partial<SiteSettings>) };
});

export async function getPublicProperties(filters: PropertyFilters = {}): Promise<PropertyWithImages[]> {
  if (!isSupabaseConfigured()) {
    return canPreviewStarterProperties() ? filterStarterProperties(filters) : [];
  }

  const supabase = await createServerSupabaseClient();
  let query = supabase.from("properties").select("*").eq("published", true).is("archived_at", null);

  if (filters.q?.trim()) {
    const value = filters.q.trim().replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    query = query.or(`title.ilike."%${value}%",location.ilike."%${value}%",address.ilike."%${value}%"`);
  }
  if (filters.type) query = query.eq("property_type", filters.type);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.minPrice !== undefined) query = query.gte("price", filters.minPrice);
  if (filters.maxPrice !== undefined) query = query.lte("price", filters.maxPrice);
  if (filters.beds !== undefined) query = query.gte("bedrooms", filters.beds);

  const { data, error } = await query
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Unable to load properties: ${error.message}`);
  return attachSignedImages(supabase, (data ?? []) as Property[]);
}

export async function getFeaturedProperties(limit = 3) {
  const properties = await getPublicProperties();
  return properties.slice(0, limit);
}

export async function getPropertyBySlug(slug: string) {
  if (!isSupabaseConfigured()) {
    return canPreviewStarterProperties()
      ? STARTER_PROPERTIES.find((property) => property.slug === slug) ?? null
      : null;
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .is("archived_at", null)
    .maybeSingle();

  if (error) throw new Error(`Unable to load this property: ${error.message}`);
  if (!data) return null;

  const [property] = await attachSignedImages(supabase, [data as Property], false, true);
  return property;
}

export async function getRelatedProperties(property: PropertyWithImages, limit = 3) {
  const properties = await getPublicProperties();
  return properties
    .filter((item) => item.id !== property.id)
    .sort((a, b) => Number(b.property_type === property.property_type) - Number(a.property_type === property.property_type))
    .slice(0, limit);
}

export async function getAdminProperties() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Unable to load listings: ${error.message}`);
  return attachSignedImages(supabase, (data ?? []) as Property[], true);
}

export async function getAdminProperty(id: string) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("properties").select("*").eq("id", id).maybeSingle();

  if (error) throw new Error(`Unable to load this listing: ${error.message}`);
  if (!data) return null;

  const [property] = await attachSignedImages(supabase, [data as Property], true, true);
  return property;
}

export async function getAdminInquiries(status?: InquiryStatus): Promise<InquiryWithProperty[]> {
  const { supabase } = await requireAdmin();
  let query = supabase
    .from("inquiries")
    .select("*, property:properties(title, slug)")
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);

  const { data, error } = await query;

  if (error) throw new Error(`Unable to load inquiries: ${error.message}`);
  return (data ?? []) as unknown as InquiryWithProperty[];
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const { supabase } = await requireSuperAdmin();
  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id, email, role, created_by, created_at")
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Unable to load administrators: ${error.message}`);
  return (data ?? []) as AdminUser[];
}

export async function getDashboardData() {
  const { supabase } = await requireAdmin();
  const [properties, inquiries, newInquiries] = await Promise.all([
    supabase.from("properties").select("*", { count: "exact", head: true }).is("archived_at", null),
    supabase.from("inquiries").select("*", { count: "exact", head: true }),
    supabase.from("inquiries").select("*", { count: "exact", head: true }).eq("status", "new"),
  ]);

  if (properties.error || inquiries.error || newInquiries.error) {
    throw new Error("Unable to load dashboard totals.");
  }

  return {
    properties: properties.count ?? 0,
    inquiries: inquiries.count ?? 0,
    newInquiries: newInquiries.count ?? 0,
  };
}

export async function getLatestInquiries(limit = 5): Promise<InquiryWithProperty[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("inquiries")
    .select("*, property:properties(title, slug)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Unable to load recent inquiries: ${error.message}`);
  return (data ?? []) as unknown as InquiryWithProperty[];
}

export async function getPublicPropertySlugs() {
  if (!isSupabaseConfigured()) {
    return canPreviewStarterProperties()
      ? STARTER_PROPERTIES.map(({ slug }) => ({ slug }))
      : [];
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.from("properties").select("slug").eq("published", true).is("archived_at", null);
  if (error) throw new Error(`Unable to load property URLs: ${error.message}`);
  return (data ?? []) as { slug: string }[];
}
