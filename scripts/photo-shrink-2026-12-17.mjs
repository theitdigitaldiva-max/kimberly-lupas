// Re-encodes the photos attached by listing-photos-2026-12-17.mjs to web size and
// overwrites them at the SAME storage path, so no database rows change.
//   node scripts/photo-shrink-2026-12-17.mjs           -> measure only
//   node scripts/photo-shrink-2026-12-17.mjs --apply   -> overwrite the objects
import { readFileSync } from "node:fs";

const APPLY = process.argv.includes("--apply");
const WIDTH = 1600;
const MAX_BYTES = 900_000;

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z0-9_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
);
const BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const headers = { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}` };

const manifest = JSON.parse(readFileSync("drive-manifest.json", "utf8"));
const ORIGIN_ALIAS = { "391 Sen. Gil Puyat #0": 149, "391 Sen. Gil Puyat #1": 340 };
const ALIASED = new Set(Object.keys(ORIGIN_ALIAS).map((k) => k.split(" #")[0]));
const FOLDER_HINTS = {
  "m-t-unit-cd-11f": "11f unit cd",
  "m-t-unit-cd-21f": "21f unit cd",
  "chino-roces-office-in-front-of-beacon-unit-1": "childcare",
  "chino-roces-office-in-front-of-beacon-unit-2": "fashion",
};

const sizesIn = (t) => [...t.matchAll(/(\d{2,5}(?:[.,]\d{1,2})?)/g)].map((m) => Number(m[1].replace(/,/g, ".")));
const webSafe = (n) => /\.(jpe?g|png|webp)$/i.test(n);
const safeName = (n) =>
  (n.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "photo");

const properties = await (await fetch(`${BASE}/rest/v1/properties?select=id,slug,title,floor_area,description&order=slug.asc&limit=200`, { headers })).json();
const images = await (await fetch(`${BASE}/rest/v1/property_images?select=id,property_id,storage_path,sort_order,archived_at&order=sort_order.asc&limit=1000`, { headers })).json();
const targets = properties.filter((p) => /Estimated monthly rent/.test(p.description || ""));
const groupFor = (title) => manifest.filter((g) => title.includes(g.building)).sort((a, b) => b.building.length - a.building.length)[0];

function pick(group, property) {
  const exact = [];
  const generic = [];
  const hint = Object.entries(FOLDER_HINTS).find(([prefix]) => property.slug.startsWith(prefix))?.[1];
  for (const photo of group.photos) {
    if (!webSafe(photo.name)) continue;
    const subName = photo.where.includes(" > ") ? photo.where.split(" > ")[1] : "";
    const alias = ORIGIN_ALIAS[photo.where];
    const size = Number(property.floor_area);
    const match = alias !== undefined ? Math.abs(alias - size) < 0.01 : sizesIn(subName).some((n) => Math.abs(n - size) < 0.01);
    if (match) {
      if (!hint || subName.toLowerCase().includes(hint)) exact.push(photo);
    } else if ((!subName || sizesIn(subName).length === 0) && !ALIASED.has(group.building)) {
      generic.push(photo);
    }
  }
  return [...exact, ...generic].slice(0, 5);
}

// Walk each listing's rows in display order and pair them with the same photos the
// attach run selected, matching on the file name embedded in the storage path.
const jobs = [];
for (const property of targets) {
  const group = groupFor(property.title);
  if (!group) continue;
  const rows = images.filter((i) => i.property_id === property.id && !i.archived_at).sort((a, b) => a.sort_order - b.sort_order);
  if (!rows.length) continue;
  const chosen = pick(group, property);
  rows.forEach((row, index) => {
    const photo = chosen[index];
    if (!photo) return;
    if (!row.storage_path.includes(`-${safeName(photo.name)}.`)) {
      console.log(`SKIP unmatched ${property.slug} row ${index}: ${row.storage_path.split("/").pop()} vs ${photo.name}`);
      return;
    }
    jobs.push({ property: property.slug, row, photo });
  });
}
console.log(`rows matched to their Drive source: ${jobs.length}`);

function detect(bytes) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes.length > 8 && bytes[0] === 0x89) return { mime: "image/png", ext: "png" };
  if (bytes.length > 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

let shrunk = 0;
let kept = 0;
let failed = 0;
let before = 0;
let after = 0;

for (const job of jobs) {
  try {
    let bytes = null;
    let kind = null;
    for (const width of [WIDTH, 1200, 1000, 800]) {
      const res = await fetch(`https://drive.google.com/thumbnail?id=${job.photo.id}&sz=w${width}`, { headers: { "user-agent": "Mozilla/5.0" } });
      if (!res.ok) continue;
      const candidate = Buffer.from(await res.arrayBuffer());
      const found = detect(candidate);
      if (!found) continue;
      bytes = candidate;
      kind = found;
      if (bytes.length <= MAX_BYTES) break;
    }
    if (!bytes || !kind) throw new Error("no usable thumbnail from Drive");
    if (bytes.length > MAX_BYTES) throw new Error(`still ${Math.round(bytes.length / 1024)} KB at w800`);
    before += 1;
    if (!APPLY) {
      console.log(`would replace ${job.property}: ${job.row.storage_path.split("/").pop()} with ${Math.round(bytes.length / 1024)} KB`);
      kept += 1;
      continue;
    }
    const put = await fetch(`${BASE}/storage/v1/object/property-images/${job.row.storage_path}`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": kind.mime, "x-upsert": "true" },
      body: bytes,
    });
    if (!put.ok) throw new Error(`storage PUT ${put.status}: ${(await put.text()).slice(0, 120)}`);
    after += Math.round(bytes.length / 1024);
    shrunk += 1;
  } catch (error) {
    failed += 1;
    console.log(`FAILED ${job.property} :: ${job.photo.name} :: ${String(error).slice(0, 120)}`);
  }
}

console.log(`\nmode=${APPLY ? "APPLY" : "DRY RUN"} candidates=${before} replaced=${shrunk} failed=${failed} new total=${after} KB`);
