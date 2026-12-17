// Attaches Kimberly's Drive photos to the listings posted from her emails.
// Reads drive-manifest.json, downloads each photo, uploads it to the
// property-images bucket and records a property_images row.
//   node scripts/listing-photos-2026-12-17.mjs           -> plan only
//   node scripts/listing-photos-2026-12-17.mjs --apply   -> download, upload, attach
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const APPLY = process.argv.includes("--apply");
const PER_LISTING = 5;
const WEB_WIDTH = 1600;

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z0-9_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
);
const BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SECRET_KEY;
if (!BASE || !KEY) throw new Error("Supabase URL or key missing from .env.local");
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}` };

const manifest = JSON.parse(readFileSync("drive-manifest.json", "utf8"));

// 391 Sen. Gil Puyat keeps one Drive folder per size instead of a sized subfolder name.
const ORIGIN_ALIAS = { "391 Sen. Gil Puyat #0": 149, "391 Sen. Gil Puyat #1": 340 };
const ALIASED_BUILDINGS = new Set(Object.keys(ORIGIN_ALIAS).map((key) => key.split(" #")[0]));

// Two units share a size but sit in different folders, so size alone cannot tell them apart.
const FOLDER_HINTS = {
  "m-t-unit-cd-11f": "11f unit cd",
  "m-t-unit-cd-21f": "21f unit cd",
  "chino-roces-office-in-front-of-beacon-unit-1": "childcare",
  "chino-roces-office-in-front-of-beacon-unit-2": "fashion",
};

function sizesIn(text) {
  return [...text.matchAll(/(\d{2,5}(?:[.,]\d{1,2})?)/g)].map((m) => Number(m[1].replace(/,/g, ".")));
}

function webSafe(name) {
  return /\.(jpe?g|png|webp)$/i.test(name);
}

async function json(path, init) {
  const res = await fetch(`${BASE}/rest/v1/${path}`, {
    ...init,
    headers: { ...headers, "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  return { ok: res.ok, status: res.status, body: res.status === 204 ? null : await res.text() };
}

const properties = await (await fetch(`${BASE}/rest/v1/properties?select=id,slug,title,floor_area,description&order=slug.asc&limit=200`, { headers })).json();
const imageRows = await (await fetch(`${BASE}/rest/v1/property_images?select=property_id&archived_at=is.null`, { headers })).json();
if (!Array.isArray(properties) || !Array.isArray(imageRows)) throw new Error("database read failed");
const withPhotos = new Set(imageRows.map((r) => r.property_id));
const targets = properties.filter((p) => /Estimated monthly rent/.test(p.description || "") && !withPhotos.has(p.id));

function groupFor(title) {
  return manifest
    .filter((g) => title.includes(g.building))
    .sort((a, b) => b.building.length - a.building.length)[0];
}

function pick(group, property) {
  const exact = [];
  const generic = [];
  const hint = Object.entries(FOLDER_HINTS).find(([prefix]) => property.slug.startsWith(prefix))?.[1];
  for (const photo of group.photos) {
    if (!webSafe(photo.name)) continue;
    // Only the subfolder name describes a unit; the building prefix carries numbers like 822 and 1045.
    const subName = photo.where.includes(" > ") ? photo.where.split(" > ")[1] : "";
    const alias = ORIGIN_ALIAS[photo.where];
    const size = Number(property.floor_area);
    const sizeMatch = alias !== undefined ? Math.abs(alias - size) < 0.01 : sizesIn(subName).some((n) => Math.abs(n - size) < 0.01);
    if (sizeMatch) {
      if (!hint || subName.toLowerCase().includes(hint)) exact.push(photo);
    } else if ((!subName || sizesIn(subName).length === 0) && !ALIASED_BUILDINGS.has(group.building)) {
      generic.push(photo);
    }
  }
  return [...exact, ...generic].slice(0, PER_LISTING);
}

const plan = [];
for (const property of targets) {
  const group = groupFor(property.title);
  if (!group) {
    plan.push({ slug: property.slug, photos: 0, reason: "no Drive folder in the email" });
    continue;
  }
  const chosen = pick(group, property);
  plan.push({ slug: property.slug, building: group.building, photos: chosen.length, chosen, reason: chosen.length ? "" : "no photos in that folder" });
}

const total = plan.reduce((n, p) => n + p.photos, 0);
console.log(`Listings without photos: ${targets.length} | photos to attach: ${total} | mode: ${APPLY ? "APPLY" : "DRY RUN"}\n`);
for (const item of plan) {
  const from = [...new Set((item.chosen || []).map((c) => (c.where.includes(" > ") ? c.where.split(" > ")[1] : c.where.endsWith("#0") || c.where.endsWith("#1") ? "folder" + c.where.slice(-1) : "building-level")))];
  console.log(`${item.slug.padEnd(56)} ${String(item.photos).padStart(2)}  from: ${from.join(" | ") || item.reason}`);
}
if (!APPLY) {
  console.log("\nDry run only. Nothing downloaded, uploaded or written.");
  process.exit(0);
}

function detect(bytes) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50) return { mime: "image/png", ext: "png" };
  if (bytes.length > 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

async function fetchPhoto(id) {
  const direct = await fetch(`https://drive.google.com/uc?export=download&id=${id}`, { headers: { "user-agent": "Mozilla/5.0" }, redirect: "follow" });
  let bytes = direct.ok ? Buffer.from(await direct.arrayBuffer()) : null;
  let kind = bytes ? detect(bytes) : null;
  if (!kind || bytes.length > 3_800_000) {
    const thumb = await fetch(`https://drive.google.com/thumbnail?id=${id}&sz=w${WEB_WIDTH}`, { headers: { "user-agent": "Mozilla/5.0" } });
    bytes = Buffer.from(await thumb.arrayBuffer());
    kind = detect(bytes);
  }
  if (!kind) throw new Error("not a usable jpeg/png/webp");
  if (bytes.length > 4_000_000) throw new Error(`too large after resize (${Math.round(bytes.length / 1024)} KB)`);
  return { bytes, kind };
}

async function upload(propertyId, name, bytes, kind) {
  const safe = name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "photo";
  const path = `${propertyId}/${randomUUID()}-${safe}.${kind.ext}`;
  const res = await fetch(`${BASE}/storage/v1/object/property-images/${path}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": kind.mime, "x-upsert": "false" },
    body: bytes,
  });
  if (!res.ok) throw new Error(`storage ${res.status}: ${(await res.text()).slice(0, 120)}`);
  return path;
}

let done = 0;
let failed = 0;
for (const item of plan.filter((p) => p.chosen?.length)) {
  const property = targets.find((p) => p.slug === item.slug);
  for (const [index, photo] of item.chosen.entries()) {
    try {
      const { bytes, kind } = await fetchPhoto(photo.id);
      const path = await upload(property.id, photo.name, bytes, kind);
      const alt = `${item.building} — ${photo.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")}`.slice(0, 300);
      const insert = await json("property_images", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify([{ property_id: property.id, storage_path: path, alt_text: alt, sort_order: index, is_cover: index === 0 }]),
      });
      if (!insert.ok) throw new Error(`insert ${insert.status}: ${String(insert.body).slice(0, 120)}`);
      done += 1;
    } catch (error) {
      failed += 1;
      console.log(`FAILED ${item.slug} :: ${photo.name} :: ${String(error).slice(0, 140)}`);
    }
  }
  console.log(`${item.slug}: ${item.chosen.length} photos (${done} uploaded so far, ${failed} failed)`);
}
console.log(`\nAttached ${done} photos across ${plan.filter((p) => p.chosen?.length).length} listings. Failures: ${failed}.`);
