// Photo themes from a curated list: animals and fruits. Name, group and fact are ours; the photo is the main Wikidata image (P18)
// from Wikimedia Commons, only with a free licence and at least 1000 px wide. Usage: node scripts/build_photos.mjs [animals,fruits]
// List order = difficulty (first = best known). A 4th value replaces the photo ("File:..."); "reject" = failed the visual check, "swap" = use another photo.
import fs from "node:fs";
import { getJson, commonsInfo, credit, sleep } from "./lib/wiki.mjs";
// When the main photo is missing, small or not free: a Commons photo that depicts the item (P180) and was rated as a quality image
// (P6731). One request per item, spaced out; the choice is kept in data/photo_cache.json.
const CACHE = "data/photo_cache.json", cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
async function rated(qid, not) {
  if (cache[qid] && !not.includes(cache[qid])) return cache[qid];
  await sleep(4000);
  const j = await getJson("https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=15&prop=imageinfo&iiprop=size|extmetadata&iiextmetadatafilter=LicenseShortName&gsrsearch=" + encodeURIComponent(`haswbstatement:P180=${qid} haswbstatement:P6731=Q63348069 filetype:bitmap filew:>1400`));
  if (j.error) { console.log(`[photos] search: ${j.error.code}`); return null; } // busy: run the script again later
  const f = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).find((p) => { const i = p.imageinfo?.[0]; return i && !not.includes(p.title) && i.width > i.height && i.width < i.height * 2 && /^(public domain|cc0|cc[ -]by(-sa)?[ -]\d)/i.test(i.extmetadata?.LicenseShortName?.value || ""); });
  if (f) { cache[qid] = f.title; fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1) + "\n"); }
  return f?.title;
}
const LISTS = JSON.parse(fs.readFileSync("data/photo_lists.json", "utf8"));
for (const theme of (process.argv[2] || "animals,fruits").split(",")) {
  const list = Object.entries(LISTS[theme]).flatMap(([group, rows]) => rows.map(([name, wiki, rank, fact, file]) => ({ name, wiki: wiki || name, rank, fact, file, exact: !!file, group }))), ent = {};
  for (let i = 0; i < list.length; i += 50) {
    const j = await getJson("https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&sites=enwiki&props=claims|sitelinks&sitefilter=enwiki&titles=" + encodeURIComponent(list.slice(i, i + 50).map((x) => x.wiki).join("|")));
    for (const e of Object.values(j.entities)) if (e.sitelinks?.enwiki) ent[e.sitelinks.enwiki.title] = e;
  }
  for (const x of list) { const e = ent[x.wiki]; x.qid = e?.id; x.file ||= e?.claims?.P18?.[0]?.mainsnak?.datavalue?.value && "File:" + e.claims.P18[0].mainsnak.datavalue.value; }
  const swap = LISTS.swap[theme] || [], reject = LISTS.reject[theme] || [], // upright photos lose the head in a landscape frame
    bad = (f) => !f || !f.free || f.origWidth < 1000 || f.height > f.width * 1.05, items = [];
  let info = await commonsInfo(list.map((x) => x.file).filter(Boolean), 1280);
  for (const x of list) if (x.qid && !x.exact && (bad(info[x.file]) || swap.includes(x.name))) x.file = (await rated(x.qid, [x.file, ...(LISTS.not || [])])) || x.file;
  await sleep(2000);
  info = await commonsInfo(list.map((x) => x.file).filter(Boolean), 1280);
  for (const x of list) {
    const f = info[x.file], why = !f ? "no file data" : !f.free ? `license: ${f.license}` : f.origWidth < 1000 ? "too small" : reject.includes(x.name) ? "photo failed the visual check" : "";
    if (why) console.log(`[photos] ${theme} ${x.name}: ${why}`);
    if (!f) continue;
    items.push({ id: `${theme}-${x.name.toLowerCase().replace(/[^a-z]+/g, "-")}`, theme, answer: { en: x.name }, group: x.group, region: null, popularity: 1000 - x.rank, image: f.url, fit: f.height > f.width * 1.05 ? "contain" : "cover",
      credit: credit("Photo", f), license: f.license, source: { wikidata: x.qid, commons: f.page }, fact: x.fact, qa: { status: why ? "rejected" : "approved", by: "auto", notes: why || "photo checked by eye" } });
  }
  items.sort((a, b) => b.popularity - a.popularity);
  fs.writeFileSync(`data/questions/${theme}.json`, JSON.stringify({ theme, generated: new Date().toISOString().slice(0, 10), items }, null, 1) + "\n");
  console.log(`[photos] ${theme}: ${items.filter((i) => i.qa.status === "approved").length} of ${list.length} approved`);
}
