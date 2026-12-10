import listings from "./starter-listings.json";
import type { Property, PropertyImageWithUrl, PropertyStatus, PropertyType, PropertyWithImages } from "./types";

type StarterListing = Omit<Property, "created_by" | "created_at" | "updated_at" | "archived_at"> & {
  images: Array<{
    id: string;
    file: string;
    alt_text: string;
    sort_order: number;
    is_cover: boolean;
  }>;
};

const createdAt = "2026-11-27T00:00:00.000Z";

export const STARTER_PROPERTIES: PropertyWithImages[] = (
  listings as unknown as StarterListing[]
).map(({ images, ...property }) => ({
  ...property,
  property_type: property.property_type as PropertyType,
  status: property.status as PropertyStatus,
  created_by: null,
  archived_at: null,
  created_at: createdAt,
  updated_at: createdAt,
  videos: [],
  images: images.map((image): PropertyImageWithUrl => ({
    id: image.id,
    property_id: property.id,
    storage_path: `local/${image.file}`,
    alt_text: image.alt_text,
    sort_order: image.sort_order,
    is_cover: image.is_cover,
    archived_at: null,
    created_at: createdAt,
    url: `/images/listings/${image.file}`,
  })),
}));
