import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin, requireSuperAdmin } from "@/lib/supabase/auth";
import { STARTER_PROPERTIES } from "@/lib/starter-listings";
import {
  DEFAULT_PROPERTY_TYPES,
  DEFAULT_SITE_SETTINGS,
  type AdminUser,
  type Inquiry,
  type InquiryStatus,
  type Property,
  type PropertyImage,
  type PropertyImageWithUrl,
  type PropertyTypeOption,
  type PropertyTypeRecord,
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

const PROPERTY_SELECT = "*, property_type_info:property_types(label)";

type PropertyRow = Property & {
  property_type_info?: { label: string } | null;
};

function normalizePropertyRow(row: PropertyRow): Property {
  const { property_type_info, ...property } = row;
  return { ...property, property_type_label: property_type_info?.label ?? null };
}

type PropertyQueryResult = PromiseLike<{ data: unknown; error: { message: string } | null }>;

async function queryPropertyRows(supabase: SupabaseClient, build: (select: string) => PropertyQueryResult): Promise<PropertyRow[]> {
  const preferred = await build(PROPERTY_SELECT);
  if (!preferred.error) return (preferred.data ?? []) as unknown as PropertyRow[];

  const fallback = await build("*");
  if (fallback.error) throw new Error(`Unable to load properties: ${fallback.error.message}`);
  return (fallback.data ?? []) as unknown as PropertyRow[];
}

async function queryPropertyRow(supabase: SupabaseClient, build: (select: string) => PropertyQueryResult): Promise<PropertyRow | null> {
  const preferred = await build(PROPERTY_SELECT);
  if (!preferred.error) return (preferred.data ?? null) as PropertyRow | null;

  const fallback = await build("*");
  if (fallback.error) throw new Error(`Unable to load the property: ${fallback.error.message}`);
  return (fallback.data ?? null) as PropertyRow | null;
}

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

type AttachOptions = {
  includeUnsigned?: boolean;
  includeVideos?: boolean;
  /** Sign only the image a card would display instead of every photo on the property. */
  coverOnly?: boolean;
  keepImageIds?: string[];
};

function pickRenderedImages(rows: PropertyImage[], options: AttachOptions): PropertyImage[] {
  if (!options.coverOnly) return rows;

  // Rows arrive ordered by sort_order, so the first hit is the lowest-ordered photo.
  const selected = new Map<string, PropertyImage>();
  for (const image of rows) {
    const current = selected.get(image.property_id);
    if (!current || (!current.is_cover && image.is_cover)) selected.set(image.property_id, image);
  }
  const chosen = new Set([...selected.values()].map((image) => image.id));
  for (const image of rows) {
    if (!chosen.has(image.id) && options.keepImageIds?.includes(image.id)) {
      chosen.add(image.id);
      selected.set(`${image.property_id}:${image.id}`, image);
    }
  }
  return [...selected.values()];
}

const SIGNED_URL_TTL = 604800; // 7 days, so a cached page never ships dead image links.

async function attachSignedImages(
  supabase: SupabaseClient,
  rows: PropertyRow[],
  includeUnsignedOrOptions: boolean | AttachOptions = false,
  includeVideos = false,
): Promise<PropertyWithImages[]> {
  const options: AttachOptions =
    typeof includeUnsignedOrOptions === "boolean"
      ? { includeUnsigned: includeUnsignedOrOptions, includeVideos }
      : includeUnsignedOrOptions;
  if (rows.length === 0) return [];

  const properties = rows.map(normalizePropertyRow);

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

  if (!options.includeUnsigned) {
    imageQuery = imageQuery.is("archived_at", null);
    videoQuery = videoQuery.is("archived_at", null);
  }

  const [{ data: imageData, error: imageError }, { data: videoData, error: videoError }] = await Promise.all([
    imageQuery,
    options.includeVideos ? videoQuery : Promise.resolve({ data: [] as PropertyVideo[], error: null }),
  ]);

  if (imageError) throw new Error(`Unable to load property images: ${imageError.message}`);
  if (videoError) throw new Error(`Unable to load property videos: ${videoError.message}`);

  const images = pickRenderedImages((imageData ?? []) as PropertyImage[], options);
  const videos = (videoData ?? []) as PropertyVideo[];
  const signedUrls = new Map<string, string>();
  const signedVideoUrls = new Map<string, string>();

  await Promise.all([
    ...images.map(async (image) => {
      const { data: signed, error: signError } = await supabase.storage
        .from("property-images")
        .createSignedUrl(image.storage_path, SIGNED_URL_TTL);
      if (!signError && signed?.signedUrl) signedUrls.set(image.id, signed.signedUrl);
    }),
    ...videos.map(async (video) => {
      const { data: signed, error: signError } = await supabase.storage
        .from("property-videos")
        .createSignedUrl(video.storage_path, SIGNED_URL_TTL);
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
      images: options.includeUnsigned ? imagesWithUrls : imagesWithUrls.filter((image) => image.url),
      videos: options.includeUnsigned ? videosWithUrls : videosWithUrls.filter((video) => video.url),
    };
  });
}

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!isSupabaseConfigured()) return { ...DEFAULT_SITE_SETTINGS };

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase.from("site_settings").select("content").eq("id", true).maybeSingle();

  if (error) throw new Error(`Unable to load website settings: ${error.message}`);
  if (!data?.content || typeof data.content !== "object" || Array.isArray(data.content)) {
    return { ...DEFAULT_SITE_SETTINGS };
  }

  return { ...DEFAULT_SITE_SETTINGS, ...(data.content as Partial<SiteSettings>) };
});

export const getPropertyTypes = cache(
  async (includeArchived = false): Promise<PropertyTypeOption[]> => {
    if (!isSupabaseConfigured()) return DEFAULT_PROPERTY_TYPES;

    const supabase = createPublicSupabaseClient();
    let query = supabase
      .from("property_types")
      .select("slug, label")
      .order("label", { ascending: true });

    if (!includeArchived) query = query.is("archived_at", null);

    const { data, error } = await query;
    if (error) return DEFAULT_PROPERTY_TYPES;

    const rows = (data ?? []) as unknown as Array<{ slug: string; label: string }>;
    return rows
      .filter((row) => typeof row.slug === "string" && typeof row.label === "string")
      .map((row) => ({ value: row.slug, label: row.label }));
  },
);

export async function getPropertyTypesWithUsage(): Promise<PropertyTypeRecord[]> {
  const { supabase } = await requireAdmin();
  const [typesResult, propertyRows] = await Promise.all([
    supabase
      .from("property_types")
      .select("id, slug, label, archived_at")
      .order("label", { ascending: true }),
    queryPropertyRows(supabase, (select) => supabase.from("properties").select(select)),
  ]);

  if (typesResult.error) throw new Error(`Unable to load property types: ${typesResult.error.message}`);

  const typeRows = (typesResult.data ?? []) as unknown as Array<{
    id: string;
    slug: string;
    label: string;
    archived_at: string | null;
  }>;
  const usage = new Map<string, number>();
  for (const property of propertyRows) {
    if (typeof property.property_type !== "string") continue;
    usage.set(property.property_type, (usage.get(property.property_type) ?? 0) + 1);
  }

  return typeRows.map((row) => ({
    id: row.id,
    value: row.slug,
    label: row.label,
    archived_at: row.archived_at,
    property_count: usage.get(row.slug) ?? 0,
  }));
}

async function queryPublicProperties(
  filters: PropertyFilters,
  photoOptions: AttachOptions,
): Promise<PropertyWithImages[]> {
  const supabase = createPublicSupabaseClient();
  const rows = await queryPropertyRows(supabase, (select) => {
    let query = supabase.from("properties").select(select).eq("published", true).is("archived_at", null);

    if (filters.q?.trim()) {
      const value = filters.q.trim().replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      query = query.or(`title.ilike."%${value}%",location.ilike."%${value}%",address.ilike."%${value}%"`);
    }
    if (filters.type) query = query.eq("property_type", filters.type);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.minPrice !== undefined) query = query.gte("price", filters.minPrice);
    if (filters.maxPrice !== undefined) query = query.lte("price", filters.maxPrice);
    if (filters.beds !== undefined) query = query.gte("bedrooms", filters.beds);

    return query
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });
  });

  return attachSignedImages(supabase, rows, photoOptions);
}

// Browsing and search would otherwise re-query and re-sign every photo on each
// request. Admin saves already call revalidatePath, which clears this cache too.
const loadPublicProperties = unstable_cache(
  (filters: PropertyFilters, photoOptions: AttachOptions) => queryPublicProperties(filters, photoOptions),
  ["public-properties"],
  { revalidate: 600 },
);

export async function getPublicProperties(
  filters: PropertyFilters = {},
  photoOptions: AttachOptions = {},
): Promise<PropertyWithImages[]> {
  if (!isSupabaseConfigured()) {
    return canPreviewStarterProperties() ? filterStarterProperties(filters) : [];
  }

  return loadPublicProperties(filters, photoOptions);
}

export async function getPropertyBySlug(slug: string) {
  if (!isSupabaseConfigured()) {
    return canPreviewStarterProperties()
      ? STARTER_PROPERTIES.find((property) => property.slug === slug) ?? null
      : null;
  }

  const supabase = createPublicSupabaseClient();
  const data = await queryPropertyRow(supabase, (select) =>
    supabase
      .from("properties")
      .select(select)
      .eq("slug", slug)
      .eq("published", true)
      .is("archived_at", null)
      .maybeSingle(),
  );

  if (!data) return null;

  const [property] = await attachSignedImages(supabase, [data], false, true);
  return property;
}

export async function getRelatedProperties(property: PropertyWithImages, limit = 3) {
  const properties = await getPublicProperties({}, { coverOnly: true });
  return properties
    .filter((item) => item.id !== property.id)
    .sort((a, b) => Number(b.property_type === property.property_type) - Number(a.property_type === property.property_type))
    .slice(0, limit);
}

export async function getAdminProperties() {
  const { supabase } = await requireAdmin();
  const rows = await queryPropertyRows(supabase, (select) =>
    supabase.from("properties").select(select).order("created_at", { ascending: false }),
  );
  return attachSignedImages(supabase, rows, true);
}

export async function getAdminProperty(id: string) {
  const { supabase } = await requireAdmin();
  const data = await queryPropertyRow(supabase, (select) =>
    supabase.from("properties").select(select).eq("id", id).maybeSingle(),
  );

  if (!data) return null;

  const [property] = await attachSignedImages(supabase, [data], true, true);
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
      ? STARTER_PROPERTIES.map(({ slug, updated_at }) => ({ slug, updated_at }))
      : [];
  }

  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("properties")
    .select("slug, updated_at")
    .eq("published", true)
    .is("archived_at", null);
  if (error) throw new Error(`Unable to load property URLs: ${error.message}`);
  return (data ?? []) as { slug: string; updated_at: string }[];
}
