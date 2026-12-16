import type { PropertyStatus, PropertyType } from "@/lib/types";

export function formatPrice(price: number, currency = "PHP") {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatNumber(value: number | null, suffix = "") {
  if (value === null) return "—";
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)}${suffix}`;
}

export function titleCase(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function propertyTypeLabel(type: PropertyType, label?: string | null) {
  const storedLabel = label?.trim();
  return storedLabel || titleCase(type);
}

export function propertyStatusLabel(status: PropertyStatus) {
  return status.replace("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function trimNumericInput(value: string) {
  return value.replace(/[^0-9.,]/g, "").slice(0, 20);
}

// Reads "49,105,780", "₱ 49.105.780", "12,500.00" and "49105780" as the same amount.
export function normalizeNumberText(value: string) {
  const cleaned = trimNumericInput(value);
  if (!cleaned) return "";

  const cut = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."));
  if (cut === -1) return cleaned.slice(0, 12);

  const tail = cleaned.slice(cut + 1);
  const separatorCount = (cleaned.match(/[.,]/g) ?? []).length;
  const isDecimal = tail.length > 0 && tail.length <= 2 && (cleaned[cut] === "." || separatorCount === 1);
  if (!isDecimal) return cleaned.replace(/[.,]/g, "").slice(0, 12);

  const whole = cleaned.slice(0, cut).replace(/[.,]/g, "").slice(0, 12);
  return `${whole}.${tail}`;
}

// Keeps the amount she meant and writes it back with the separators she didn't have to type.
export function formatNumberText(value: string) {
  const normalized = normalizeNumberText(value);
  if (!normalized) return "";

  const [wholePart, fraction = ""] = normalized.split(".");
  const digits = (wholePart || "0").replace(/^0+(?=\d)/, "");
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  return fraction ? `${grouped}.${fraction}` : grouped;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(new Date(value));
}
