import { ImageResponse } from "next/og";
import { getSiteSettings } from "@/lib/data";
import { formatNumber, formatPrice, propertyStatusLabel, propertyTypeLabel } from "@/lib/format";
import { DEFAULT_SITE_SETTINGS, type PropertyWithImages, type SiteSettings } from "@/lib/types";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const navy = "#0a0a0a";
const navySoft = "#242424";
const gold = "#b48b46";
const goldLight = "#d6ba82";
const ivory = "#f5f1e8";
const sand = "#e7dfd1";
const muted = "#5f5f5f";

export async function safeSiteSettings(): Promise<SiteSettings> {
  try {
    return await getSiteSettings();
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export async function loadOgPhoto(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    // satori (behind ImageResponse) only decodes JPEG and PNG, so WebP sources fall back to the branded panel.
    const mime = response.headers.get("content-type") ?? "";
    if (!/^image\/(jpeg|png)$/.test(mime)) return null;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > 6_000_000) return null;
    return `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}

function shorten(value: string, max: number) {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export function brandOgResponse(settings: SiteSettings) {
  const sameName = settings.agent_name.trim().toLowerCase() === settings.brand_name.trim().toLowerCase();
  const credentialLine = sameName
    ? `${settings.agent_role} · License ${settings.agent_license_no}`
    : `${settings.agent_name} · ${settings.agent_role} · License ${settings.agent_license_no}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: `linear-gradient(135deg, ${navy} 0%, ${navySoft} 100%)`,
          padding: 78,
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 54, height: 4, background: gold, display: "flex" }} />
          <div style={{ fontSize: 25, letterSpacing: 7, textTransform: "uppercase", color: goldLight, display: "flex" }}>
            {shorten(settings.hero_eyebrow, 46)}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ fontSize: 104, fontWeight: 700, lineHeight: 1, display: "flex" }}>{shorten(settings.brand_name, 26)}</div>
          <div style={{ fontSize: 40, fontWeight: 300, lineHeight: 1.2, color: "#ece7dd", display: "flex" }}>
            {shorten(settings.brand_tagline, 62)}
          </div>
          <div style={{ fontSize: 27, color: "#b6b0a6", display: "flex" }}>
            {shorten(settings.hero_description, 118)}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 24 }}>
          <div style={{ color: goldLight, display: "flex" }}>{shorten(credentialLine, 56)}</div>
          <div style={{ color: "#9a958c", display: "flex" }}>{shorten(settings.brokerage_name, 34)}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}

export function listingOgResponse(
  property: PropertyWithImages,
  settings: SiteSettings,
  photo: string | null,
) {
  const facts = [
    property.bedrooms === null ? null : `${property.bedrooms} bed`,
    property.bathrooms === null ? null : `${property.bathrooms} bath`,
    property.floor_area === null ? null : `${formatNumber(property.floor_area)} m² floor`,
    property.lot_area === null ? null : `${formatNumber(property.lot_area)} m² lot`,
  ].filter((fact): fact is string => fact !== null);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "row", background: ivory }}>
        <div
          style={{
            width: 690,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: 62,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  display: "flex",
                  background: navy,
                  color: "#ffffff",
                  fontSize: 22,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  padding: "12px 22px",
                  borderRadius: 999,
                }}
              >
                {propertyStatusLabel(property.status)}
              </div>
              <div style={{ fontSize: 23, letterSpacing: 4, textTransform: "uppercase", color: gold, fontWeight: 600, display: "flex" }}>
                {shorten(propertyTypeLabel(property.property_type, property.property_type_label), 26)}
              </div>
            </div>

            <div style={{ fontSize: 62, fontWeight: 700, lineHeight: 1.06, color: navy, display: "flex" }}>
              {shorten(property.title, 62)}
            </div>
            <div style={{ fontSize: 27, color: muted, display: "flex" }}>{shorten(property.location, 52)}</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {facts.length > 0 && (
              <div style={{ display: "flex", gap: 12 }}>
                {facts.map((fact) => (
                  <div
                    key={fact}
                    style={{
                      display: "flex",
                      fontSize: 22,
                      color: navy,
                      background: sand,
                      border: "1px solid rgba(180, 139, 70, 0.35)",
                      borderRadius: 999,
                      padding: "10px 20px",
                    }}
                  >
                    {fact}
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
              <div style={{ fontSize: 56, fontWeight: 700, color: navy, display: "flex" }}>
                {formatPrice(property.price, property.currency)}
              </div>
              {property.status === "for-rent" && (
                <div style={{ fontSize: 24, color: muted, display: "flex" }}>per month</div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 23, color: muted }}>
              <div style={{ display: "flex", color: gold, fontWeight: 600 }}>{shorten(settings.brand_name, 26)}</div>
              <div style={{ display: "flex" }}>{shorten(settings.brokerage_name, 34)}</div>
            </div>
          </div>
        </div>

        {photo ? (
          <div style={{ width: 510, height: "100%", display: "flex" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a raw img; next/image cannot render inside satori. */}
            <img src={photo} width={510} height={630} alt="" style={{ width: 510, height: 630, objectFit: "cover", display: "flex" }} />
          </div>
        ) : (
          <div
            style={{
              width: 510,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: 62,
              background: `linear-gradient(160deg, ${navySoft} 0%, ${navy} 100%)`,
            }}
          >
            <div style={{ width: 96, height: 4, background: gold, display: "flex" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ color: goldLight, fontSize: 44, fontWeight: 700, lineHeight: 1.1, display: "flex" }}>
                {shorten(settings.brand_name, 22)}
              </div>
              <div style={{ color: "#b6b0a6", fontSize: 24, lineHeight: 1.3, display: "flex" }}>
                {shorten(settings.brand_tagline, 46)}
              </div>
            </div>
          </div>
        )}
      </div>
    ),
    { ...OG_SIZE },
  );
}
