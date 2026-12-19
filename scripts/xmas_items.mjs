// Resolve the Christmas picture items (dishes, traditions, characters) from English Wikipedia titles:
// Wikidata item, labels in the channel's languages, main image (P18) and its Commons licence.
// Usage: node scripts/xmas_items.mjs   → data/xmas/items.json (keeps manual "file" overrides and QA notes)
import fs from "node:fs";
import { getJson, commonsInfo, credit, sleep } from "./lib/wiki.mjs";

export const LANGS = ["en", "es", "fr", "de", "it", "el", "nl"];

// kind: dish | tradition. country: ISO code of the country the item is typical of. file: optional Commons override.
export const ITEMS = [
  // dishes and drinks
  { key: "panettone", wiki: "Panettone", kind: "dish", country: "IT" },
  { key: "pandoro", wiki: "Pandoro", kind: "dish", country: "IT" },
  { key: "struffoli", wiki: "Struffoli", kind: "dish", country: "IT" },
  { key: "panforte", wiki: "Panforte", kind: "dish", country: "IT" },
  { key: "lebkuchen", wiki: "Lebkuchen", kind: "dish", country: "DE" },
  { key: "vanillekipferl", wiki: "Vanillekipferl", kind: "dish", country: "AT" },
  { key: "linzer", wiki: "Linzertorte", kind: "dish", country: "AT" },
  { key: "buche", wiki: "Yule log (cake)", kind: "dish", country: "FR" },
  { key: "foiegras", wiki: "Foie gras", kind: "dish", country: "FR" },
  { key: "turron", wiki: "Turrón", kind: "dish", country: "ES" },
  { key: "polvoron", wiki: "Polvorón", kind: "dish", country: "ES" },
  { key: "vitello", wiki: "Vitello tonnato", kind: "dish", country: "AR" },
  { key: "mincepie", wiki: "Mince pie", kind: "dish", country: "GB" },
  { key: "pudding", wiki: "Christmas pudding", kind: "dish", country: "GB" },
  { key: "xmascake", wiki: "Christmas cake", kind: "dish", country: "GB" },
  { key: "eggnog", wiki: "Eggnog", kind: "dish", country: "US" },
  { key: "candycane", wiki: "Candy cane", kind: "dish", country: "US" },
  { key: "gingerbreadhouse", wiki: "Gingerbread house", kind: "dish", country: "DE" },
  { key: "melomakarona", wiki: "Melomakarono", kind: "dish", country: "GR" },
  { key: "kourabiedes", wiki: "Kourabiedes", kind: "dish", country: "GR" },
  { key: "vasilopita", wiki: "Vasilopita", kind: "dish", country: "GR" },
  { key: "speculoos", wiki: "Speculaas", kind: "dish", country: "BE" },
  { key: "cougnou", wiki: "Cougnou", kind: "dish", country: "BE" },
  { key: "kerststol", wiki: "Kerststol", kind: "dish", country: "NL" },
  // traditions and characters
  { key: "krampus", wiki: "Krampus", kind: "tradition", country: "AT" },
  { key: "befana", wiki: "Befana", kind: "tradition", country: "IT" },
  { key: "presepe", wiki: "Nativity scene", kind: "tradition", country: "IT" },
  { key: "cagatio", wiki: "Tió de Nadal", kind: "tradition", country: "ES" },
  { key: "caganer", wiki: "Caganer", kind: "tradition", country: "ES" },
  { key: "cabalgata", wiki: "Cavalcade of Magi", kind: "tradition", country: "ES" },
  { key: "sinterklaas", wiki: "Sinterklaas", kind: "tradition", country: "BE" },
  { key: "adventwreath", wiki: "Advent wreath", kind: "tradition", country: "DE" },
  { key: "adventcalendar", wiki: "Advent calendar", kind: "tradition", country: "DE" },
  { key: "market", wiki: "Christmas market", kind: "tradition", country: "DE" },
  { key: "yulegoat", wiki: "Gävle goat", kind: "tradition", country: "SE" },
  { key: "cracker", wiki: "Christmas cracker", kind: "tradition", country: "GB" },
  { key: "stocking", wiki: "Christmas stocking", kind: "tradition", country: "US" },
  { key: "rockefeller", wiki: "Rockefeller Center Christmas Tree", kind: "tradition", country: "US" },
  { key: "poinsettia", wiki: "Poinsettia", kind: "tradition", country: "MX" },
  { key: "pinata", wiki: "Piñata", kind: "tradition", country: "MX" },
  { key: "karavaki", wiki: "Christmas in Greece", kind: "tradition", country: "GR" },
  { key: "santalucia", wiki: "Saint Lucy's Day", kind: "tradition", country: "SE" },
  { key: "olentzero", wiki: "Olentzero", kind: "tradition", country: "ES" },
  { key: "mistletoe", wiki: "Mistletoe", kind: "tradition", country: "GB" },
];

const API = "https://en.wikipedia.org/w/api.php";
async function main() {
  const out = "data/xmas/items.json";
  fs.mkdirSync("data/xmas", { recursive: true });
  const prev = fs.existsSync(out) ? Object.fromEntries(JSON.parse(fs.readFileSync(out, "utf8")).items.map((i) => [i.key, i])) : {};
  // wbgetentities resolves enwiki titles (and their redirects) straight to items.
  const ents = {}, qids = {};
  const titles = ITEMS.map((i) => i.wiki);
  for (let i = 0; i < titles.length; i += 40) {
    const j = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&sites=enwiki&redirects=yes&props=labels|claims|sitelinks&sitefilter=enwiki&languages=${LANGS.join("|")}&titles=${encodeURIComponent(titles.slice(i, i + 40).join("|"))}`);
    for (const e of Object.values(j.entities)) if (e.id) { ents[e.id] = e; }
    await sleep(300);
  }
  const byTitle = {};
  for (const e of Object.values(ents)) if (e.sitelinks?.enwiki) byTitle[e.sitelinks.enwiki.title] = e.id;
  // Titles that are redirects: ask Wikipedia for the target.
  const missing = titles.filter((t) => !byTitle[t]);
  if (missing.length) {
    const j = await getJson(`${API}?action=query&format=json&redirects=1&titles=${encodeURIComponent(missing.join("|"))}`);
    for (const r of [...(j.query.normalized || []), ...(j.query.redirects || [])]) console.log("[xmas] redirect", r.from, "->", r.to);
  }
  for (const t of titles) qids[t] = byTitle[t] || null;
  const files = {};
  for (const it of ITEMS) {
    const e = ents[qids[it.wiki]];
    const p18 = e?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    files[it.key] = prev[it.key]?.file || it.file || (p18 ? "File:" + p18 : null);
  }
  const info = await commonsInfo(Object.values(files).filter(Boolean), 1600);
  const items = [];
  for (const it of ITEMS) {
    const e = ents[qids[it.wiki]], f = files[it.key] && info[files[it.key]];
    const labels = Object.fromEntries(LANGS.map((l) => [l, e?.labels?.[l]?.value || null]));
    const row = { ...it, qid: qids[it.wiki] || null, labels, file: files[it.key], image: f?.url || null, license: f?.license || null,
                  page: f?.page || null, credit: f ? credit(it.kind === "dish" ? "Photo" : "Image", f) : null, free: !!f?.free, qa: prev[it.key]?.qa || null };
    items.push(row);
    if (!row.qid || !row.image || !row.free) console.log(`[xmas] check ${it.key}: qid=${row.qid} image=${!!row.image} license=${row.license}`);
  }
  fs.writeFileSync(out, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), items }, null, 1) + "\n");
  console.log(`[xmas] ${items.length} items, ${items.filter((i) => i.image && i.free).length} with a free image`);
}
if (process.argv[1] && process.argv[1].endsWith("xmas_items.mjs")) await main();
