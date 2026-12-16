import type { SiteSettings } from "@/lib/types";

export const brandOgImages = [
  {
    url: "/opengraph-image",
    width: 1200,
    height: 630,
    type: "image/png",
    alt: "Cover image showing the brand name, tagline and licensing details",
  },
];

export function brandTitle(settings: SiteSettings) {
  return `${settings.brand_name} | ${settings.brand_tagline}`;
}

export function brandDescription(settings: SiteSettings) {
  return `Discover commercial, office, and residential properties with ${settings.agent_name}. Explore distinctive listings and receive personal guidance for your next move.`;
}
