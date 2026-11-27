import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
if (existsSync(envPath)) process.loadEnvFile(envPath);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
if (!supabaseUrl || !secretKey) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local before seeding.");
}

const listings = JSON.parse(
  await readFile(path.join(root, "src/lib/starter-listings.json"), "utf8"),
);
const supabase = createClient(supabaseUrl, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

for (const listing of listings) {
  const { images, id: seedId, ...property } = listing;
  const { data: existing, error: lookupError } = await supabase
    .from("properties")
    .select("id")
    .eq("slug", property.slug)
    .maybeSingle();
  if (lookupError) throw new Error(`Unable to check ${property.slug}: ${lookupError.message}`);

  const propertyId = existing?.id ?? seedId;
  const values = {
    ...property,
    published: true,
    updated_at: new Date().toISOString(),
  };
  const { error: propertyError } = existing
    ? await supabase.from("properties").update(values).eq("id", propertyId)
    : await supabase.from("properties").insert({ id: propertyId, ...values });
  if (propertyError) throw new Error(`Unable to save ${property.slug}: ${propertyError.message}`);

  for (const image of images) {
    const bytes = await readFile(path.join(root, "public/images/listings", image.file));
    const storagePath = `${propertyId}/${image.id}-${image.file}`;
    const { error: uploadError } = await supabase.storage.from("property-images").upload(storagePath, bytes, {
      contentType: "image/webp",
      cacheControl: "3600",
      upsert: true,
    });
    if (uploadError) throw new Error(`Unable to upload ${image.file}: ${uploadError.message}`);

    const { error: imageError } = await supabase.from("property_images").upsert({
      id: image.id,
      property_id: propertyId,
      storage_path: storagePath,
      alt_text: image.alt_text,
      sort_order: image.sort_order,
      is_cover: false,
    }, { onConflict: "id" });
    if (imageError) throw new Error(`Unable to save ${image.file}: ${imageError.message}`);
  }

  const cover = images.find((image) => image.is_cover) ?? images[0];
  const { error: coverResetError } = await supabase
    .from("property_images")
    .update({ is_cover: false })
    .eq("property_id", propertyId);
  if (coverResetError) throw new Error(`Unable to prepare the cover for ${property.slug}: ${coverResetError.message}`);

  if (cover) {
    const { error: coverError } = await supabase
      .from("property_images")
      .update({ is_cover: true })
      .eq("id", cover.id)
      .eq("property_id", propertyId);
    if (coverError) throw new Error(`Unable to set the cover for ${property.slug}: ${coverError.message}`);
  }

  console.log(`Saved ${property.slug} with ${images.length} ${images.length === 1 ? "image" : "images"}.`);
}

console.log(`Seeded ${listings.length} published listings.`);
