// One-off import of Kimberly Lupas' Dec 10 BGC + Makati office listings.
// Dry run by default: node scripts/listings-import-2026-12-17.mjs
// Apply:            node scripts/listings-import-2026-12-17.mjs --apply
import { readFileSync } from "node:fs";

const APPLY = process.argv.includes("--apply");

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()])
);

const money = (n) => "₱" + Number(n).toLocaleString("en-PH", { maximumFractionDigits: 2 });
const rent = (rate, size) => Math.round(rate * size * 100) / 100;

const BGC = "BGC, Taguig";
const MAKATI = "Makati City";

// rate = null means Kimberly gave no rental rate, so the unit is held back.
const groups = [
  {
    building: "M.T", district: BGC, address: "M.T Building, Bonifacio Global City, Taguig City",
    condition: "Bare shell", rate: 1600, cusa: 252, parking: "₱8,000 per slot per month",
    drive: "https://drive.google.com/drive/folders/1zbz74Fl0W3Il_2bHGrF4YMnx4gUMQneh",
    note: "Caters for 300–600 sqm requirements.",
    units: [
      { unit: "Unit A (11F)", size: 265.15 },
      { unit: "Unit B (11F)", size: 346.57 },
      { unit: "Unit CD (11F)", size: 538.58 },
      { unit: "Unit CD (21F)", size: 538.58 },
      { unit: "Unit AB (11F)", size: 611.72 },
    ],
  },
  {
    building: "Picadilly", district: BGC, address: "Picadilly, Bonifacio Global City, Taguig City",
    condition: "Bare shell", rate: 1100, cusa: 225, parking: null,
    drive: null, note: "No photos available yet.",
    units: [{ unit: "16F", size: 266.91 }],
  },
  {
    building: "Eco Tower", district: BGC, address: "Eco Tower, Bonifacio Global City, Taguig City",
    condition: "Warm shell", rate: 1400, cusa: 284.73, parking: null,
    drive: null, note: "No photos available yet. One unit of 311.18 sqm is delivered with partitions.",
    units: [
      { unit: "Warm Shell", size: 225.74 },
      { unit: "Warm Shell with partitions", size: 311.18 },
      { unit: "Warm Shell", size: 311.27 },
      { unit: "Warm Shell", size: 330.34 },
      { unit: "Warm Shell", size: 1307.53 },
      { unit: "Warm Shell", size: 1305.95 },
    ],
  },
  {
    building: "U.P. Tower 1", district: BGC, address: "U.P. Tower 1, 5th Ave corner 26th St, BGC, Taguig City",
    condition: "Bare unit", rate: 1200, cusa: 189, parking: null,
    drive: "https://drive.google.com/drive/folders/1n6oPM5w0z1EIlXx8QIMMYscWSkSLsJrA",
    note: "10th floor is already taken.",
    units: [{ unit: "6F Unit F", size: 240.4 }],
  },
  {
    building: "Uptown Eastgate", district: BGC, address: "Uptown Eastgate, 30th St corner 3rd Ave, BGC, Taguig City",
    condition: "Bare shell", rate: 1100, cusa: 170, parking: null,
    drive: "https://drive.google.com/drive/folders/1oFI8pw5vYuEFnJq3eZwvWlOUcwRx0cLe",
    note: "Listed separately from the Uptown East Gate floor plates below.",
    units: [{ unit: "Bare shell unit", size: 363.3 }],
  },
  {
    building: "Uptown East Gate", district: BGC, address: "Uptown East Gate, 30th St corner 3rd Ave, BGC, Taguig City",
    condition: "Bare unit", rate: 1200, cusa: 170, parking: null,
    drive: null, note: "No photos available yet.",
    units: [
      { unit: "14F Unit D", size: 363.3 },
      { unit: "12F Unit D", size: 699.2 },
      { unit: "12F Unit B1", size: 756.44 },
      { unit: "12F Unit B2", size: 768.99 },
      { unit: "12F Unit E", size: 991.89 },
      { unit: "27F T1", size: 1704.19 },
      { unit: "T3", size: 1730.63 },
      { unit: "18F Unit B", size: 2199.28 },
      { unit: "9F", size: 4426.19 },
      { unit: "25F", size: 4828.96 },
      { unit: "19F Unit A&B", size: 4971.5 },
    ],
  },
  {
    building: "LFuer Building", district: MAKATI, address: "LFuer Building, Makati City",
    condition: "Bare", rate: 800, cusa: 83.64, parking: null,
    drive: "https://drive.google.com/drive/folders/1KQucjm8nlvCxTSKkWBd5RpMOrFeLAXvx",
    note: "Rent is negotiable.",
    units: [{ unit: "2nd Floor", size: 60 }],
  },
  {
    building: "Arnaiz Street (near Greenbelt)", district: MAKATI, address: "Arnaiz Street, near Greenbelt, Makati City",
    condition: "Office space", rate: 800, cusa: 90, parking: "1 free slot included",
    drive: "https://drive.google.com/drive/folders/1AqKlYK5GHYfqCblYzQ8VBFfWWNbfGlR5",
    note: null,
    units: [{ unit: "Whole unit", size: 102.87 }],
  },
  {
    building: "822 Paseo Tesoro", district: MAKATI, address: "822 Paseo Tesoro, Legazpi Village, Makati City",
    condition: "Office space", rate: 1100, cusa: 120, parking: null,
    drive: null, note: "Photos not yet available. Undirect listing.",
    units: [
      { unit: "3F", size: 98.75 },
      { unit: "5F", size: 98.75 },
      { unit: "6F", size: 98.75 },
    ],
  },
  {
    building: "ALPP Salcedo", district: MAKATI, address: "ALPP Building, Salcedo Village, Makati City",
    condition: "Office space", rate: 780, cusa: 220, parking: "₱4,000 per slot plus VAT",
    drive: "https://drive.google.com/drive/folders/1_MsFsePPrTZ2YJdp45NGTyLrKloM-aEK",
    note: "Aircon charge ₱146/sqm/month. Minimum lease 3 years. Photos not yet available.",
    units: [
      { unit: "Basement", size: 59 },
      { unit: "Upper floor", size: 106.27 },
      { unit: "Upper floor", size: 240.75 },
      { unit: "Upper floor", size: 243.82 },
      { unit: "Upper floor", size: 256.03 },
    ],
  },
  {
    building: "MGM Building", district: MAKATI, address: "MGM Building, Chino Roces Avenue, Makati City",
    condition: "Office space", rate: 1000, cusa: 100, parking: null,
    drive: "https://drive.google.com/drive/folders/1g1VtHarsk8fdS0k4ye9_hb3uql9IbRQz",
    note: "Not allowed 24/7 access.",
    units: [
      { unit: "Unit", size: 51 },
      { unit: "Unit", size: 60 },
      { unit: "Unit", size: 100 },
      { unit: "Unit", size: 130 },
      { unit: "Unit", size: 160.75 },
    ],
  },
  {
    building: "BCCH", district: MAKATI, address: "BCCH Building, Poblacion, Makati City",
    condition: "Office space", rate: 700, cusa: 150, parking: null,
    drive: "https://drive.google.com/drive/folders/1Ia6KirX3teV50LaeFpytVmFbnQKlkqep",
    note: "Association dues ₱150/sqm. 3 months deposit, 1 month advance, post-dated cheques for the entire lease period. Not allowed 24/7 access. CUSA listed as association dues.",
    units: [
      { unit: "2nd Floor", size: 238 },
      { unit: "3rd Floor", size: 83 },
    ],
  },
  {
    building: "Chino Roces Office (in front of Beacon)", district: MAKATI, address: "Chino Roces Avenue, in front of Beacon, Makati City",
    condition: "Office space", rate: 700, cusa: null, parking: "No parking",
    drive: "https://drive.google.com/drive/folders/1omYtS3X_dGkn_P9AB3PGB5dHSPmvKqRK",
    note: "No CUSA.",
    units: [
      { unit: "Unit 1", size: 80 },
      { unit: "Unit 2", size: 80 },
    ],
  },
  {
    building: "Fil Building", district: MAKATI, address: "Fil Building, Makati City",
    condition: "Office space", rate: 800, cusa: 85, parking: "₱7,000 per slot",
    drive: "https://drive.google.com/drive/folders/1JnblydWjmsfyVZpa_XvnRlP71RdYaPbQ",
    note: "Rental is subject to withholding tax.",
    units: [
      { unit: "Unit", size: 100 },
      { unit: "3rd Floor", size: 170 },
      { unit: "Unit", size: 180 },
    ],
  },
  {
    building: "Legazpi Office, Rada Street", district: MAKATI, address: "Rada Street, Legazpi Village, Makati City",
    condition: "Fitted office with partitions", rate: 800, cusa: 110, parking: null,
    drive: "https://drive.google.com/drive/folders/1H5L6ISj5oKz5Jst6ULEHEdX5wBFtLfhY",
    note: "Rent is ₱800–₱900/sqm depending on the floor; the listed monthly rent uses the ₱800/sqm rate. Not allowed 24/7 access.",
    units: [
      { unit: "Unit", size: 167 },
      { unit: "Unit", size: 193 },
      { unit: "Unit", size: 225 },
      { unit: "Unit", size: 249.32 },
      { unit: "Unit", size: 250.4 },
      { unit: "Unit", size: 520.76 },
    ],
  },
  {
    building: "G×y, 1045 Metropolitan Ave.", district: MAKATI, address: "1045 Metropolitan Avenue, San Antonio Village, Makati City",
    condition: "Bare unit", rate: 650, cusa: 130, parking: null,
    drive: "https://drive.google.com/drive/folders/15aWlNXUf0GW1b1fK-cxVWDpyabtcPgli",
    note: null,
    units: [{ unit: "Bare unit", size: 248.68 }],
  },
  {
    building: "391 Sen. Gil Puyat", district: MAKATI, address: "391 Sen. Gil Puyat Avenue, Makati City",
    condition: "Office space", rate: 650, cusa: null, parking: null,
    drive: "https://drive.google.com/drive/folders/1wZr_oCF2Cu-AHzEVAib2utd_IXkhrF41",
    note: "No CUSA. Minimum lease 2 years.",
    units: [
      { unit: "Unit", size: 149, drive: "https://drive.google.com/drive/folders/1wZr_oCF2Cu-AHzEVAib2utd_IXkhrF41?usp=drive_link" },
      { unit: "Unit", size: 340, drive: "https://drive.google.com/drive/folders/18YX5cfnYYVlD7WSsUX1AA9-cvRk1yCDK?usp=drive_link" },
    ],
  },
  {
    building: "Ayala Ave. – Salcedo (Large Floor Plates)", district: MAKATI, address: "Ayala Avenue corner Salcedo Village, Makati City",
    condition: "Bare shell, warm shell, fitted and fully fitted available", rate: 1000, cusa: 185,
    parking: "Single slot ₱5,500, tandem slot ₱8,000",
    drive: "https://drive.google.com/drive/folders/1s9uppDv759M14VSZTDwJJ9vhnjF7YO3-",
    note: "Rent is ₱1,000–₱1,300/sqm depending on condition and floor; the listed monthly rent uses the ₱1,000/sqm rate.",
    units: [
      { unit: "Floor plate", size: 215 },
      { unit: "Floor plate", size: 287.81 },
      { unit: "Floor plate", size: 421.19 },
      { unit: "Floor plate", size: 534.32 },
      { unit: "Floor plate", size: 636.65 },
      { unit: "Floor plate", size: 651.58 },
      { unit: "Floor plate", size: 1303.16 },
      { unit: "Floor plate", size: 1500.82 },
    ],
  },
  {
    building: "DCLK 100 H.V. Dela Costa", district: MAKATI, address: "100 H.V. Dela Costa Street, Salcedo Village, Makati City",
    condition: "Office space", rate: 700, cusa: 170, parking: "₱5,000 per slot",
    drive: "https://drive.google.com/drive/folders/1esK9yxOb2DzaDCXJnH8id-wpaw6oSdAF",
    note: "Terms 3+3, minimum 2 years lease.",
    units: [
      { unit: "4th Floor", size: 660 },
      { unit: "8F", size: 660 },
    ],
  },
  {
    building: "BDO Life", district: MAKATI, address: "BDO Life Building, Makati City",
    condition: "Fully fitted", rate: 1200, cusa: 210, parking: null,
    drive: "https://drive.google.com/drive/folders/1yHDbGmwbryx-ORfPgx4LuKto-BtUBJLh",
    note: "Rent slightly negotiable. Minimum 3 years, 3 months advance and 3 months deposit. The tenant must process and submit requirements with BDO Life before move-in or fit-out.",
    units: [{ unit: "Fully fitted unit", size: 277 }],
  },
  {
    building: "The World Center", district: MAKATI, address: "The World Center, Makati City",
    condition: "Fully fitted", rate: 1100, cusa: 220, parking: null,
    drive: "https://drive.google.com/drive/folders/1IpVknb-foeQteRKwuH1ZuwYIvgay9Wh-",
    note: "Minimum 3 years, 3 months advance and 3 months deposit.",
    units: [{ unit: "Fully fitted unit", size: 716 }],
  },
];

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 88);
}

function buildRows() {
  const rows = [];
  for (const g of groups) {
    for (const u of g.units) {
      const title = `Office for Lease in ${g.building}, ${g.district === BGC ? "BGC" : "Makati"} — ${u.unit}, ${u.size} sqm`;
      const amenities = [
        `Condition: ${g.condition}`,
        `Rent ${money(g.rate)}/sqm/month`,
        g.cusa ? `CUSA ${money(g.cusa)}/sqm` : "No CUSA",
        "VAT exclusive",
        g.parking,
        u.unit.startsWith("Warm") ? u.unit : null,
      ].filter(Boolean);

      const description = [
        `${u.unit} of ${g.building} — ${u.size} sqm of office space for lease in ${g.district}.`,
        "",
        `Condition: ${g.condition}`,
        `Floor area: ${u.size} sqm`,
        `Rent: ${money(g.rate)} per sqm per month`,
        `Estimated monthly rent: ${money(rent(g.rate, u.size))} (rent per sqm x floor area, before VAT)`,
        g.cusa ? `CUSA: ${money(g.cusa)} per sqm` : "CUSA: none stated",
        "VAT: exclusive of VAT",
        g.parking ? `Parking: ${g.parking}` : null,
        g.note ? `Notes: ${g.note}` : null,
        (g.drive || u.drive) ? `Reference photos: ${u.drive || g.drive}` : "Reference photos: not yet available for this unit",
        "",
        "Listing courtesy of Kim Lupas, Realty ONE Group Upgrade. Send an enquiry through this page and the agent will confirm availability, exact floor and viewing schedule.",
      ].filter((l) => l !== null).join("\n");

      rows.push({
        slug: slugify(`${g.building}-${u.unit}-${u.size}-sqm`),
        title: title.slice(0, 200),
        description: description.slice(0, 10000),
        location: g.district,
        address: g.address.slice(0, 500),
        property_type: "office",
        status: "for-rent",
        price: rent(g.rate, u.size),
        currency: "PHP",
        floor_area: u.size,
        amenities,
        featured: false,
        published: true,
      });
    }
  }
  const seen = new Set();
  for (const r of rows) {
    let s = r.slug;
    let i = 2;
    while (seen.has(s)) s = `${r.slug}-${i++}`;
    r.slug = s;
    seen.add(s);
  }
  return rows;
}

const rows = buildRows();

console.log(`Rows prepared: ${rows.length}`);
console.log(`Mode: ${APPLY ? "APPLY (inserting into production)" : "DRY RUN (nothing written)"}`);
let last = "";
for (const r of rows) {
  const head = r.address;
  if (head !== last) { console.log("\n" + head); last = head; }
  console.log(`  ${r.slug}  |  ${r.floor_area} sqm  |  ${money(r.price)}/month`);
}

if (!APPLY) process.exit(0);

const headers = {
  apikey: env.SUPABASE_SECRET_KEY,
  Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

let done = 0;
for (const r of rows) {
  const res = await fetch(env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/properties", {
    method: "POST",
    headers,
    body: JSON.stringify(r),
  });
  if (!res.ok) {
    console.log(`\nFAILED at ${r.slug}: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
    console.log(`Inserted ${done} rows before the failure.`);
    process.exit(1);
  }
  done += 1;
}
console.log(`\nInserted ${done} listings.`);
process.exit(0);
