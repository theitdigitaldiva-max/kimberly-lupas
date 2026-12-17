// Walks Kimberly's shared Drive folders (one level of subfolders) and matches every
// photo to the listing it belongs to, by the floor-area number in the folder name.
// Read-only: writes a local manifest, never touches the database.
import { writeFileSync } from "node:fs";

const BGC = "BGC, Taguig";
const MAKATI = "Makati City";

// building -> Drive folder id, taken from the two listing emails
const groups = [
  { building: "M.T", district: BGC, folder: "1zbz74Fl0W3Il_2bHGrF4YMnx4gUMQneh", units: ["Unit A (11F) 265.15", "Unit B (11F) 346.57", "Unit CD (11F) 538.58", "Unit CD (21F) 538.58", "Unit AB (11F) 611.72"] },
  { building: "U.P. Tower 1", district: BGC, folder: "1n6oPM5w0z1EIlXx8QIMMYscWSkSLsJrA", units: ["6F Unit F 240.40", "6F Unit C 368.90"] },
  { building: "Uptown Eastgate", district: BGC, folder: "1oFI8pw5vYuEFnJq3eZwvWlOUcwRx0cLe", units: ["Bare shell unit 363.30"] },
  { building: "LFuer Building", district: MAKATI, folder: "1KQucjm8nlvCxTSKkWBd5RpMOrFeLAXvx", units: ["2nd Floor 60"] },
  { building: "Arnaiz Street (near Greenbelt)", district: MAKATI, folder: "1AqKlYK5GHYfqCblYzQ8VBFfWWNbfGlR5", units: ["Office 102.87"] },
  { building: "ALPP Salcedo", district: MAKATI, folder: "1_MsFsePPrTZ2YJdp45NGTyLrKloM-aEK", units: ["Basement 59", "Upper floor 106.27", "Upper floor 240.75", "Upper floor 243.82", "Upper floor 256.03"] },
  { building: "MGM Building", district: MAKATI, folder: "1g1VtHarsk8fdS0k4ye9_hb3uql9IbRQz", units: ["51", "60", "100", "130", "160.75"] },
  { building: "BCCH", district: MAKATI, folder: "1Ia6KirX3teV50LaeFpytVmFbnQKlkqep", units: ["2nd Floor 238", "3rd Floor 83"] },
  { building: "Chino Roces Office (in front of Beacon)", district: MAKATI, folder: "1omYtS3X_dGkn_P9AB3PGB5dHSPmvKqRK", units: ["Unit 1 80", "Unit 2 80"] },
  { building: "Fil Building", district: MAKATI, folder: "1JnblydWjmsfyVZpa_XvnRlP71RdYaPbQ", units: ["100", "170 (3rd Floor)", "180"] },
  { building: "Legazpi Office, Rada Street", district: MAKATI, folder: "1H5L6ISj5oKz5Jst6ULEHEdX5wBFtLfhY", units: ["167", "193", "225", "249.32", "250.40", "520.76"] },
  { building: "G×y, 1045 Metropolitan Ave.", district: MAKATI, folder: "15aWlNXUf0GW1b1fK-cxVWDpyabtcPgli", units: ["Bare unit 248.68"] },
  { building: "Metropolitan Ave San Antonio", district: MAKATI, folder: "1GI77uirmqPI1qNRHLgatmFynM6y7lM95", units: ["46", "53", "68", "119", "366"] },
  { building: "391 Sen. Gil Puyat", district: MAKATI, folder: "1wZr_oCF2Cu-AHzEVAib2utd_IXkhrF41", folder2: "18YX5cfnYYVlD7WSsUX1AA9-cvRk1yCDK", units: ["149", "340"] },
  { building: "Ayala Ave. – Salcedo (Large Floor Plates)", district: MAKATI, folder: "1s9uppDv759M14VSZTDwJJ9vhnjF7YO3-", units: ["215", "287.81", "421.19", "534.32", "636.65", "651.58", "1303.16", "1500.82"] },
  { building: "DCLK 100 H.V. Dela Costa", district: MAKATI, folder: "1esK9yxOb2DzaDCXJnH8id-wpaw6oSdAF", units: ["4th Floor 660", "8F 660"] },
  { building: "BDO Life", district: MAKATI, folder: "1yHDbGmwbryx-ORfPgx4LuKto-BtUBJLh", units: ["Fully fitted 277"] },
  { building: "The World Center", district: MAKATI, folder: "1IpVknb-foeQteRKwuH1ZuwYIvgay9Wh-", units: ["Fully fitted 716"] },
  { building: "S.C.C", district: BGC, folder: "1UyPMpgjZ25RpYQ5H-xuUR1KoHYmmGws4", units: ["123.38", "137.98", "181.37", "238.52", "499.88", "543.27"] },
  { building: "One/NEO BGC", district: BGC, folder: "1mLAswNjZvcsHehoqGodS3-O_ju3wl6kj", units: ["296.33"] },
  { building: "H.T Valero Salcedo", district: MAKATI, folder: "1dV7eWkg6JtprliBNGyBMG56ymIkkjVCO", units: ["127"] },
  { building: "Alliance Global", district: BGC, folder: "17TP92d1qEz4802P_PGgAx2M9PyP9P51P", units: ["950.76"] },
];

const IMAGE_EXT = /\.(jpe?g|png|webp|heic|gif)$/i;

async function listFolder(folderId) {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${folderId}#grid`, {
    headers: { "user-agent": "Mozilla/5.0" },
  });
  if (!res.ok) return { files: [], subfolders: [], http: res.status };
  const html = await res.text();
  // Walk the markup in document order so each entry keeps its own title.
  const files = [];
  const subfolders = [];
  const link = /drive\.google\.com\/(file\/d|drive\/folders)\/([0-9a-zA-Z_-]{20,})/g;
  const seen = new Set();
  let m;
  while ((m = link.exec(html))) {
    const id = m[2];
    if (seen.has(id)) continue;
    seen.add(id);
    const after = html.slice(m.index, m.index + 1200);
    const title = /class="flip-entry-title">([^<]*)</.exec(after)?.[1]?.replace(/&amp;/g, "&").trim() || "";
    (m[1] === "file/d" ? files : subfolders).push(m[1] === "file/d" ? { id, name: title || `${id}.jpg` } : { id, name: title });
  }
  return { files, subfolders, http: res.status };
}

function sizesIn(text) {
  return [...text.matchAll(/(\d{2,5}(?:[.,]\d{1,2})?)/g)].map((m) => Number(m[1].replace(/,/g, ".")));
}

const manifest = [];
for (const g of groups) {
  const entries = [];
  for (const [idx, folderId] of [g.folder, g.folder2].filter(Boolean).entries()) {
    const top = await listFolder(folderId);
    for (const f of top.files) if (IMAGE_EXT.test(f.name)) entries.push({ ...f, where: `${g.building} #${idx}` });
    for (const sub of top.subfolders) {
      const inner = await listFolder(sub.id);
      for (const f of inner.files) {
        if (IMAGE_EXT.test(f.name)) entries.push({ ...f, where: `${g.building} > ${sub.name || "subfolder"}` });
      }
    }
  }
  manifest.push({ building: g.building, district: g.district, units: g.units, photos: entries });
}

writeFileSync("drive-manifest.json", JSON.stringify(manifest, null, 1));
let total = 0;
for (const g of manifest) {
  total += g.photos.length;
  const sizes = g.units.map((u) => sizesIn(u)[0]).filter(Boolean);
  console.log(`${g.building.padEnd(42)} photos=${String(g.photos.length).padStart(3)}  unit sizes=${sizes.join(", ")}`);
  const where = {};
  for (const p of g.photos) where[p.where] = (where[p.where] || 0) + 1;
  Object.entries(where).forEach(([k, n]) => console.log(`    ${k} -> ${n}`));
}
console.log(`\nTOTAL photos found: ${total}`);
