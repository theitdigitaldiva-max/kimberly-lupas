import { brandOgResponse, OG_CONTENT_TYPE, OG_SIZE, safeSiteSettings } from "@/lib/og";

export const dynamic = "force-dynamic";
export const alt = "Kimberly Lupas — commercial, office and residential real estate";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OpengraphImage() {
  return brandOgResponse(await safeSiteSettings());
}
