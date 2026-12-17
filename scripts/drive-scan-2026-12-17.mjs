// Reads the shared Google Drive folders from Kimberly's listing emails and reports
// how many usable photos each one holds. Read-only: nothing is downloaded or written.
const groups = [
  { building: "M.T", folder: "1zbz74Fl0W3Il_2bHGrF4YMnx4gUMQneh" },
  { building: "U.P. Tower 1", folder: "1n6oPM5w0z1EIlXx8QIMMYscWSkSLsJrA" },
  { building: "U.P. Tower 1 6F Unit C", folder: "1mcwkmMrxCAHOBXClNqnvQlIzSOsxSF-C" },
  { building: "Uptown Eastgate", folder: "1oFI8pw5vYuEFnJq3eZwvWlOUcwRx0cLe" },
  { building: "Uptown Tower 1 240.40", folder: "1VkbKeBDUXzULZkNR5faKQtkwRShIdPca" },
  { building: "LFuer Building", folder: "1KQucjm8nlvCxTSKkWBd5RpMOrFeLAXvx" },
  { building: "Arnaiz Street (near Greenbelt)", folder: "1AqKlYK5GHYfqCblYzQ8VBFfWWNbfGlR5" },
  { building: "ALPP Salcedo", folder: "1_MsFsePPrTZ2YJdp45NGTyLrKloM-aEK" },
  { building: "MGM Building", folder: "1g1VtHarsk8fdS0k4ye9_hb3uql9IbRQz" },
  { building: "BCCH", folder: "1Ia6KirX3teV50LaeFpytVmFbnQKlkqep" },
  { building: "Chino Roces Office (in front of Beacon)", folder: "1omYtS3X_dGkn_P9AB3PGB5dHSPmvKqRK" },
  { building: "Fil Building", folder: "1JnblydWjmsfyVZpa_XvnRlP71RdYaPbQ" },
  { building: "Legazpi Office, Rada Street", folder: "1H5L6ISj5oKz5Jst6ULEHEdX5wBFtLfhY" },
  { building: "G×y, 1045 Metropolitan Ave.", folder: "15aWlNXUf0GW1b1fK-cxVWDpyabtcPgli" },
  { building: "Metropolitan Ave San Antonio", folder: "1GI77uirmqPI1qNRHLgatmFynM6y7lM95" },
  { building: "391 Sen. Gil Puyat 149 sqm", folder: "1wZr_oCF2Cu-AHzEVAib2utd_IXkhrF41" },
  { building: "391 Sen. Gil Puyat 340 sqm", folder: "18YX5cfnYYVlD7WSsUX1AA9-cvRk1yCDK" },
  { building: "Ayala Ave. – Salcedo (Large Floor Plates)", folder: "1s9uppDv759M14VSZTDwJJ9vhnjF7YO3-" },
  { building: "DCLK 100 H.V. Dela Costa", folder: "1esK9yxOb2DzaDCXJnH8id-wpaw6oSdAF" },
  { building: "BDO Life", folder: "1yHDbGmwbryx-ORfPgx4LuKto-BtUBJLh" },
  { building: "The World Center", folder: "1IpVknb-foeQteRKwuH1ZuwYIvgay9Wh-" },
  { building: "S.C.C", folder: "1UyPMpgjZ25RpYQ5H-xuUR1KoHYmmGws4" },
  { building: "One/NEO BGC", folder: "1mLAswNjZvcsHehoqGodS3-O_ju3wl6kj" },
  { building: "One/NEO Dec 2026 plates", folder: "1JWC-KUfHbpgjI5kDaUvs8pmTl_nAo-6P" },
  { building: "H.T Valero Salcedo", folder: "1dV7eWkg6JtprliBNGyBMG56ymIkkjVCO" },
  { building: "Alliance Global", folder: "17TP92d1qEz4802P_PGgAx2M9PyP9P51P" },
];

const IMAGE_EXT = /\.(jpe?g|png|webp|heic|gif)$/i;

async function list(folderId) {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${folderId}#grid`, {
    headers: { "user-agent": "Mozilla/5.0" },
  });
  const html = await res.text();
  const ids = [...new Set([...html.matchAll(/drive\.google\.com\/file\/d\/([0-9a-zA-Z_-]{20,})/g)].map((m) => m[1]))];
  const titles = [...html.matchAll(/class="flip-entry-title">([^<]*)</g)].map((m) => m[1].trim());
  const locked = /Sign in|Request access|accounts\.google\.com/i.test(html) && ids.length === 0;
  return { status: res.status, ids, titles, locked };
}

const report = [];
for (const g of groups) {
  try {
    const r = await list(g.folder);
    const images = r.ids
      .map((id, i) => ({ id, name: r.titles[i] || `${id}.jpg` }))
      .filter((f) => IMAGE_EXT.test(f.name));
    report.push({ building: g.building, http: r.status, total: r.ids.length, images: images.length, locked: r.locked, names: images.map((f) => f.name).slice(0, 4) });
  } catch (error) {
    report.push({ building: g.building, error: String(error).slice(0, 90) });
  }
}

for (const r of report) {
  console.log(`${r.building.padEnd(42)} http=${r.http ?? "-"} files=${r.total ?? "-"} photos=${r.images ?? "-"}${r.locked ? " LOCKED" : ""}${r.error ? " ERR " + r.error : ""}`);
}
const usable = report.reduce((n, r) => n + (r.images || 0), 0);
console.log(`\nFolders with photos: ${report.filter((r) => r.images > 0).length} / ${report.length} — total photo files: ${usable}`);
