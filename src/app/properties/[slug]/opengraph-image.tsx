import { getPropertyBySlug } from "@/lib/data";
import { brandOgResponse, listingOgResponse, loadOgPhoto, OG_CONTENT_TYPE, OG_SIZE, safeSiteSettings } from "@/lib/og";

export const dynamic = "force-dynamic";
export const alt = "Property listing preview";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function ListingOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const settings = await safeSiteSettings();
  const property = await getPropertyBySlug(slug).catch(() => null);
  if (!property) return brandOgResponse(settings);

  const cover = property.images.find((image) => image.is_cover) ?? property.images[0];
  const photo = cover ? await loadOgPhoto(cover.url) : null;
  return listingOgResponse(property, settings, photo);
}
