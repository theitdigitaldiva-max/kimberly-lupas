export function resolveBrokerageLogoSrc(path: string) {
  const trimmed = path.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) return "";
  return `${baseUrl}/storage/v1/object/public/site-assets/${trimmed.replace(/^\/+/, "")}`;
}
