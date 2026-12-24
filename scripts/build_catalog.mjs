// Build the question catalog from Wikidata + Wikimedia Commons (licenses checked) and Natural Earth.
// Usage: node scripts/build_catalog.mjs [flags,countries,food,celebs,brands,states,capitals | all]
// Writes data/questions/<theme>.json and assets/countries/*.svg. Existing QA decisions are kept.
import fs from "node:fs";
import path from "node:path";
import { sparql, commonsInfo, fileTitle, qid, credit, sleep } from "./lib/wiki.mjs";

const want = (process.argv[2] || "all").split(",");
const run = (t) => want.includes("all") || want.includes(t);
const Q_DIR = "data/questions", C_DIR = "assets/countries";
fs.mkdirSync(Q_DIR, { recursive: true });
fs.mkdirSync(C_DIR, { recursive: true });
const log = (...a) => console.log("[catalog]", ...a);
const yearOf = (s) => (s ? Number(String(s).slice(0, 4)) : null);
const fmtNum = (n) => n >= 1e9 ? (n / 1e9).toFixed(1) + " billion" : n >= 1e6 ? Math.round(n / 1e6) + " million" : Math.round(n).toLocaleString("en-US");

function save(theme, items, extra = {}) {
  const file = path.join(Q_DIR, `${theme}.json`);
  const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { items: [] };
  const prevQa = Object.fromEntries(prev.items.map((i) => [i.id, i.qa]));
  for (const it of items) if (prevQa[it.id] && prevQa[it.id].by === "human") it.qa = prevQa[it.id]; // never overwrite a human decision
  items.sort((a, b) => b.popularity - a.popularity);
  fs.writeFileSync(file, JSON.stringify({ theme, generated: new Date().toISOString().slice(0, 10), ...extra, items }, null, 1) + "\n");
  const by = items.reduce((m, i) => ((m[i.qa.status] = (m[i.qa.status] || 0) + 1), m), {});
  log(`${theme}: ${items.length} items`, JSON.stringify(by));
}

async function details(ids, body, batch = 120) {
  const rows = [];
  for (let i = 0; i < ids.length; i += batch) {
    const values = ids.slice(i, i + batch).map((x) => "wd:" + x).join(" ");
    rows.push(...(await sparql(`SELECT * WHERE { VALUES ?x { ${values} } ${body} }`)));
    await sleep(500);
  }
  return rows;
}
const labels = `OPTIONAL { ?x rdfs:label ?en FILTER(lang(?en)="en") } OPTIONAL { ?x rdfs:label ?es FILTER(lang(?es)="es") }
  OPTIONAL { ?x schema:description ?desc FILTER(lang(?desc)="en") }`;
const firstBy = (rows, key) => { const m = new Map(); for (const r of rows) if (!m.has(r[key])) m.set(r[key], r); return m; };

/* ---------------- Countries (shared by flags, countries, food) ---------------- */
const SHORT = {
  "People's Republic of China": "China", "Republic of Ireland": "Ireland", "Kingdom of the Netherlands": "Netherlands",
  "Kingdom of Denmark": "Denmark", "State of Palestine": "Palestine", "Federated States of Micronesia": "Micronesia",
  "Democratic Republic of the Congo": "DR Congo", "Republic of the Congo": "Congo", "The Gambia": "Gambia",
  "The Bahamas": "Bahamas", "Sahrawi Arab Democratic Republic": "Western Sahara",
};
async function loadCountries() {
  const rows = await sparql(`SELECT ?c ?iso ?en ?es ?flag ?capEn ?pop ?area ?links WHERE {
    ?c wdt:P31 wd:Q3624078; wdt:P297 ?iso; wdt:P41 ?flag; wikibase:sitelinks ?links.
    FILTER NOT EXISTS { ?c wdt:P576 ?end }
    OPTIONAL { ?c wdt:P36 ?cap. ?cap rdfs:label ?capEn FILTER(lang(?capEn)="en") }
    OPTIONAL { ?c wdt:P1082 ?pop } OPTIONAL { ?c wdt:P2046 ?area }
    ?c rdfs:label ?en FILTER(lang(?en)="en") OPTIONAL { ?c rdfs:label ?es FILTER(lang(?es)="es") } }`);
  const by = firstBy(rows, "c");
  log(`countries from Wikidata: ${by.size}`);
  const ne = await (await fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson")).json();
  const feat = {};
  for (const f of ne.features) {
    const p = f.properties, iso = p.ISO_A2_EH && p.ISO_A2_EH !== "-99" ? p.ISO_A2_EH : p.ISO_A2;
    if (iso && iso !== "-99" && !feat[iso]) feat[iso] = f;
  }
  const list = [...by.values()].map((r) => {
    const f = feat[r.iso];
    return { qid: qid(r.c), iso: r.iso, en: r.en, es: r.es || r.en, flag: r.flag, capital: r.capEn, pop: Number(r.pop) || null,
             area: Number(r.area) || null, links: r.iso === "NL" ? 386 : Number(r.links) /* Wikidata has the Kingdom here, which few wikis cover */, feature: f,
             continent: f?.properties.CONTINENT || null, subregion: f?.properties.SUBREGION || null };
  });
  // Distractor group: subregion when it has enough members, else continent.
  const count = (k, v) => list.filter((c) => c[k] === v).length;
  for (const c of list) {
    c.group = c.subregion && count("subregion", c.subregion) >= 5 ? c.subregion : c.continent || "World";
    c.region = c.continent || "World";
    c.en = SHORT[c.en] || c.en; // names as people say them in a quiz
  }
  return { list, byQid: Object.fromEntries(list.map((c) => [c.qid, c])), features: ne.features };
}

/* ---------------- Natural Earth → silhouette + locator SVGs (public domain data) ---------------- */
function polysOf(f) {
  const g = f.geometry;
  return !g ? [] : g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
}
const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
const bboxOf = (rings) => { let b = [Infinity, Infinity, -Infinity, -Infinity]; for (const r of rings) for (const [x, y] of r) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; return b; };

function mainland(f) {
  let polys = polysOf(f);
  const lons = polys.flat(2).map((p) => p[0]);
  if (Math.max(...lons) - Math.min(...lons) > 180) {
    const east = lons.filter((x) => x > 0).length >= lons.length / 2;
    polys = polys.map((pl) => pl.map((r) => r.map(([x, y]) => [east ? (x < 0 ? x + 360 : x) : (x > 0 ? x - 360 : x), y])));
  }
  const withA = polys.map((pl) => ({ pl, a: ringArea(pl[0]), b: bboxOf([pl[0]]) })).sort((a, b) => b.a - a.a);
  if (!withA.length) return [];
  const m = withA[0], mc = [(m.b[0] + m.b[2]) / 2, (m.b[1] + m.b[3]) / 2], reach = Math.hypot(m.b[2] - m.b[0], m.b[3] - m.b[1]) * 1.2 + 3;
  return withA.filter((p) => p.a >= m.a * 0.003 && Math.hypot((p.b[0] + p.b[2]) / 2 - mc[0], (p.b[1] + p.b[3]) / 2 - mc[1]) <= reach).map((p) => p.pl);
}

// clip = [w, h]: points outside the canvas are clamped to a 10 px margin, so off-screen coastlines collapse
// and get dropped; maps also use whole pixels to keep files small.
function pathOf(polys, tx, clip = null, minStep = 0.7) {
  let d = "";
  const dec = clip ? 0 : 1;
  for (const pl of polys) for (const r of pl) {
    let last = null, seg = "";
    for (const pt of r) {
      let [x, y] = tx(pt);
      if (clip) { x = Math.min(clip[0] + 10, Math.max(-10, x)); y = Math.min(clip[1] + 10, Math.max(-10, y)); }
      if (last && Math.hypot(x - last[0], y - last[1]) < minStep) continue;
      seg += (seg ? "L" : "M") + x.toFixed(dec) + " " + y.toFixed(dec);
      last = [x, y];
    }
    if (seg) d += seg + "Z";
  }
  return d;
}

// opt.dot = [lon, lat] draws a marked city (capitals theme); opt.target = fill of the highlighted area.
function countrySvgs(c, features, opt = {}) {
  const polys = mainland(c.feature);
  if (!polys.length) return null;
  const b = bboxOf(polys.map((p) => p[0])), lat0 = ((b[1] + b[3]) / 2) * Math.PI / 180, k = Math.cos(lat0);
  // Silhouette: fit into 1000×1000.
  const w = (b[2] - b[0]) * k, h = b[3] - b[1], s = 940 / Math.max(w, h);
  const ox = (1000 - w * s) / 2, oy = (1000 - h * s) / 2;
  const shape = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><path fill="#000" fill-rule="evenodd" d="${
    pathOf(polys, ([x, y]) => [ox + (x - b[0]) * k * s, oy + (b[3] - y) * s])}"/></svg>\n`;
  // Locator: neighbours in sand, the country in oxblood, 1200×900.
  const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  const spanX = Math.max((b[2] - b[0]) * 3, 28 / k, ((b[3] - b[1]) * 3 * 4) / 3 / k), spanY = (spanX * k * 3) / 4;
  const W = [cx - spanX / 2, cy - spanY / 2, cx + spanX / 2, cy + spanY / 2], sc = 1200 / (spanX * k);
  const tx = ([x, y]) => [(x - W[0]) * k * sc, (W[3] - y) * sc];
  let land = "";
  for (const f of features) {
    if (f === c.feature) continue;
    const ps = polysOf(f), fb = bboxOf(ps.map((p) => p[0]));
    if (fb[2] < W[0] || fb[0] > W[2] || fb[3] < W[1] || fb[1] > W[3]) continue;
    land += `<path d="${pathOf(ps, tx, [1200, 900], 3)}"/>`;
  }
  const tb = bboxOf(polys.map((p) => p[0]).map((r) => r.map(tx)));
  const tiny = Math.max(tb[2] - tb[0], tb[3] - tb[1]) < 40;
  const map = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><g fill="#d9c49b" stroke="#9c8158" stroke-width="1" stroke-linejoin="round">${land}</g>` +
    `<path fill="${opt.target || "#8b2e1f"}" stroke="#5e1d12" stroke-width="1.2" fill-rule="evenodd" d="${pathOf(polys, tx, [1200, 900], 1.5)}"/>` +
    (opt.dot ? (([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="30" fill="none" stroke="#8b2e1f" stroke-width="5"/>` +
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="#8b2e1f" stroke="#fff6e0" stroke-width="3"/>`)(tx(opt.dot)) : "") +
    (tiny && !opt.dot ? `<circle cx="${((tb[0] + tb[2]) / 2).toFixed(1)}" cy="${((tb[1] + tb[3]) / 2).toFixed(1)}" r="44" fill="none" stroke="#8b2e1f" stroke-width="5"/>` : "") + "</svg>\n";
  return { shape, map };
}

/* ---------------- Themes ---------------- */
// US states by silhouette (Natural Earth admin-1, public domain) — no human review needed.
async function buildStates() {
  const rows = await sparql(`SELECT ?x ?code ?en ?capEn ?pop ?links WHERE {
    ?x wdt:P31 wd:Q35657; wdt:P300 ?code; wikibase:sitelinks ?links.
    OPTIONAL { ?x wdt:P36 ?cap. ?cap rdfs:label ?capEn FILTER(lang(?capEn)="en") } OPTIONAL { ?x wdt:P1082 ?pop }
    ?x rdfs:label ?en FILTER(lang(?en)="en") }`);
  const by = firstBy(rows, "x");
  const ne1 = await (await fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces.geojson")).json();
  const ne0 = await (await fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson")).json();
  const others = ne0.features.filter((f) => !["US", "CA"].includes(f.properties.ISO_A2_EH));
  const features = [...ne1.features.filter((f) => ["US", "CA"].includes(f.properties.iso_a2)), ...others];
  const REG = { Northeast: ["CT","ME","MA","NH","RI","VT","NJ","NY","PA"], Midwest: ["IL","IN","MI","OH","WI","IA","KS","MN","MO","NE","ND","SD"],
                South: ["DE","FL","GA","MD","NC","SC","VA","WV","AL","KY","MS","TN","AR","LA","OK","TX"], West: ["AZ","CO","ID","MT","NV","NM","UT","WY","AK","CA","HI","OR","WA"] };
  const regionOf = (c) => Object.keys(REG).find((k) => REG[k].includes(c)) || "USA";
  fs.mkdirSync("assets/states", { recursive: true });
  const items = [];
  for (const r of by.values()) {
    const code = r.code.replace("US-", ""), feat = ne1.features.find((f) => f.properties.iso_3166_2 === r.code);
    if (!feat || code.length !== 2) continue;
    const svgs = countrySvgs({ feature: feat }, features);
    if (!svgs) continue;
    const id = code.toLowerCase();
    fs.writeFileSync(`assets/states/${id}-shape.svg`, svgs.shape);
    fs.writeFileSync(`assets/states/${id}-map.svg`, svgs.map);
    items.push({ id: `state-${id}`, theme: "states", answer: { en: r.en, es: r.en }, group: regionOf(code), region: "USA", popularity: Number(r.links),
      image: `/assets/states/${id}-map.svg`, fit: "contain", sil: { src: `/assets/states/${id}-shape.svg`, mode: "alpha" },
      credit: "Map data: Natural Earth · public domain", license: "Public domain", source: { wikidata: qid(r.x) },
      fact: r.capEn ? `Its capital is ${r.capEn}${r.pop ? `, and about ${fmtNum(Number(r.pop))} people live in the state` : ""}.` : "",
      qa: { status: "approved", by: "auto", notes: "generated from Natural Earth" } });
  }
  save("states", items);
}

// World capitals marked on a locator map — no human review needed.
async function buildCapitals(C) {
  const rows = await details(C.list.map((c) => c.qid), `?x wdt:P36 ?cap. ?cap wdt:P625 ?coord; wikibase:sitelinks ?clinks.
    ?cap rdfs:label ?capEn FILTER(lang(?capEn)="en")`);
  const per = new Map();
  for (const r of rows) { const k = qid(r.x); (per.get(k) || per.set(k, new Map()).get(k)).set(r.cap, r); }
  fs.mkdirSync("assets/capitals", { recursive: true });
  const items = [];
  for (const c of C.list) {
    const caps = per.get(c.qid);
    if (!caps || caps.size !== 1 || !c.feature) continue; // several capitals: ambiguous question
    const r = [...caps.values()][0], m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(r.coord);
    if (!m) continue;
    const svgs = countrySvgs(c, C.features, { dot: [Number(m[1]), Number(m[2])], target: "#e8d3a6" });
    if (!svgs) continue;
    const iso = c.iso.toLowerCase();
    fs.writeFileSync(`assets/capitals/${iso}.svg`, svgs.map);
    items.push({ id: `capital-${iso}`, theme: "capitals", answer: { en: r.capEn, es: r.capEn }, country: c.en, group: c.group, region: c.region,
      popularity: c.links, image: `/assets/capitals/${iso}.svg`, fit: "contain", caption: `${r.capEn} · ${c.en}`,
      credit: "Map data: Natural Earth · public domain · coordinates: Wikidata (CC0)", license: "Public domain", source: { wikidata: qid(r.cap) },
      fact: `${r.capEn} is the capital of ${c.en}.`, qa: { status: "approved", by: "auto", notes: "generated map" } });
  }
  save("capitals", items);
}

async function buildFlags(C) {
  const info = await commonsInfo(C.list.map((c) => fileTitle(c.flag)), 1600);
  const items = [];
  for (const c of C.list) {
    const f = info[fileTitle(c.flag)];
    if (!f) continue;
    items.push({ id: `flag-${c.iso.toLowerCase()}`, theme: "flags", answer: { en: c.en, es: c.es }, group: c.group, region: c.region, popularity: c.links,
      image: f.url, fit: "contain", credit: credit("Flag", f), license: f.license, source: { wikidata: c.qid, commons: f.page },
      fact: c.capital ? `Its capital is ${c.capital}.` : "",
      qa: f.free ? { status: "approved", by: "auto", notes: "official flag" } : { status: "rejected", by: "auto", notes: `license: ${f.license}` } });
  }
  save("flags", items);
}

function buildCountries(C) {
  const items = [];
  for (const c of C.list) {
    if (!c.feature) continue;
    const svgs = countrySvgs(c, C.features);
    if (!svgs) continue;
    const iso = c.iso.toLowerCase();
    fs.writeFileSync(path.join(C_DIR, `${iso}-shape.svg`), svgs.shape);
    fs.writeFileSync(path.join(C_DIR, `${iso}-map.svg`), svgs.map);
    items.push({ id: `country-${iso}`, theme: "countries", answer: { en: c.en, es: c.es }, group: c.group, region: c.region, popularity: c.links,
      image: `/${C_DIR}/${iso}-map.svg`, fit: "contain", sil: { src: `/${C_DIR}/${iso}-shape.svg`, mode: "alpha" },
      credit: "Map data: Natural Earth · public domain", license: "Public domain", source: { wikidata: c.qid, naturalearth: c.feature.properties.NAME },
      fact: c.pop ? `About ${fmtNum(c.pop)} people live in ${c.en}.` : "",
      qa: { status: "approved", by: "auto", notes: "generated from Natural Earth" } });
  }
  save("countries", items);
}

async function buildFood(C) {
  const ids = (await sparql(`SELECT ?x WHERE { ?x wdt:P31 wd:Q746549; wikibase:sitelinks ?l. FILTER(?l >= 20) }`)).map((r) => qid(r.x));
  const rows = await details(ids, `?x wdt:P18 ?img; wdt:P495 ?c; wikibase:sitelinks ?links. ${labels}`);
  const per = new Map();
  for (const r of rows) {
    const id = qid(r.x), e = per.get(id) || { r, countries: new Set(), imgs: new Set() };
    if (C.byQid[qid(r.c)]) e.countries.add(qid(r.c));
    e.imgs.add(r.img); per.set(id, e);
  }
  const ok = [...per.entries()].filter(([, e]) => e.countries.size === 1); // one unambiguous country of origin
  const info = await commonsInfo(ok.map(([, e]) => fileTitle([...e.imgs][0])), 1280);
  const items = [];
  for (const [id, { r, countries, imgs }] of ok) {
    const c = C.byQid[[...countries][0]], f = info[fileTitle([...imgs][0])];
    if (!f || !r.en) continue;
    const big = f.origWidth >= 1000;
    items.push({ id: `food-${id}`, theme: "food", answer: { en: c.en, es: c.es }, dish: { en: r.en, es: r.es || r.en }, group: c.group, region: c.region,
      popularity: Number(r.links), image: f.url, fit: "cover", caption: `${r.en} · ${c.en}`, credit: credit("Photo", f),
      license: f.license, source: { wikidata: id, commons: f.page }, fact: r.desc ? `${r.en}: ${r.desc}.` : "",
      qa: !f.free ? { status: "rejected", by: "auto", notes: `license: ${f.license}` }
        : !big ? { status: "rejected", by: "auto", notes: `too small (${f.origWidth}px)` }
        : { status: "pending", by: "auto", notes: "check: real photo, close-up, appetising, no text" } });
  }
  save("food", items);
}

const OCC = { Q937857: "footballer", Q3665646: "basketball player", Q10833314: "tennis player", Q177220: "singer", Q33999: "actor" }; // most specific first: the first match wins
async function buildCelebs() {
  const ids = new Map();
  for (const [occ, kind] of Object.entries(OCC)) {
    const rows = await sparql(`SELECT ?x ?l WHERE { ?x wdt:P106 wd:${occ}; wikibase:sitelinks ?l. FILTER(?l >= ${kind === "actor" || kind === "singer" ? 95 : 75}) }`);
    for (const r of rows) if (!ids.has(qid(r.x))) ids.set(qid(r.x), kind);
    log(`celebs ${kind}: ${rows.length}`); await sleep(1500);
  }
  const rows = await details([...ids.keys()], `?x wdt:P31 wd:Q5; wdt:P18 ?img; wdt:P569 ?birth; wikibase:sitelinks ?links.
    OPTIONAL { ?x wdt:P21 ?g } ${labels}`, 100);
  const by = firstBy(rows, "x");
  const keep = [...by.values()].filter((r) => { const y = yearOf(r.birth); return y >= 1905 && y <= 1985 && r.en; });
  const info = await commonsInfo(keep.map((r) => fileTitle(r.img)), 1280);
  const items = [];
  for (const r of keep) {
    const id = qid(r.x), f = info[fileTitle(r.img)], kind = ids.get(id);
    if (!f) continue;
    const decade = Math.min(2010, Math.max(1940, Math.floor((yearOf(r.birth) + 30) / 10) * 10));
    const gender = qid(r.g || "") === "Q6581072" ? "f" : "m";
    const photoYear = yearOf((f.date.match(/(18|19|20)\d\d/) || [])[0]);
    const eraOk = photoYear ? Math.abs(photoYear - (decade + 5)) <= 15 : null;
    items.push({ id: `celeb-${id}`, theme: "celebs", answer: { en: r.en, es: r.es || r.en }, era: decade, kind, gender,
      group: `${decade}-${kind}-${gender}`, popularity: Number(r.links), image: f.url, fit: "contain",
      sil: { src: f.url, mode: "flood", edges: "tlr", tol: 30, seedTol: 40, localRef: true, minSeedLum: 120 },
      credit: credit("Photo", f), license: f.license, source: { wikidata: id, commons: f.page, photo_year: photoYear },
      fact: r.desc ? `${r.en}: ${r.desc}.` : "",
      qa: !f.free ? { status: "rejected", by: "auto", notes: `license: ${f.license}` }
        : eraOk === false ? { status: "rejected", by: "auto", notes: `photo from ${photoYear}, not the ${decade}s` }
        : { status: "pending", by: "auto", notes: `check: face visible, era photo${photoYear ? ` (${photoYear})` : " (date unknown)"}, silhouette readable` } });
  }
  save("celebs", items);
}

async function buildBrands() {
  // Two steps (one query with labels times out): ids first, then details in batches.
  const ids = (await sparql(`SELECT DISTINCT ?x WHERE {
    VALUES ?t { wd:Q431289 wd:Q4830453 wd:Q891723 wd:Q6881511 wd:Q167037 wd:Q786820 }
    ?x wdt:P31 ?t; wdt:P154 ?logo; wikibase:sitelinks ?links. FILTER(?links >= 40) }`)).map((r) => qid(r.x));
  const rows = await details(ids, `?x wdt:P154 ?logo; wikibase:sitelinks ?links.
    FILTER NOT EXISTS { ?x wdt:P31 wd:Q476028 } FILTER NOT EXISTS { ?x wdt:P31 wd:Q196600 }
    OPTIONAL { ?x wdt:P571 ?inc } OPTIONAL { ?x wdt:P452 ?ind. ?ind rdfs:label ?indEn FILTER(lang(?indEn)="en") } ${labels}`);
  const by = firstBy(rows, "x");
  const keep = [...by.values()].filter((r) => r.en && (!r.inc || yearOf(r.inc) <= 2010));
  const info = await commonsInfo(keep.map((r) => fileTitle(r.logo)), 1200);
  const items = [];
  for (const r of keep) {
    const id = qid(r.x), f = info[fileTitle(r.logo)];
    if (!f) continue;
    const y = yearOf(r.inc), vector = /svg|png/.test(f.mime);
    items.push({ id: `brand-${id}`, theme: "brands", answer: { en: r.en, es: r.es || r.en }, era: y ? Math.max(1940, Math.floor(y / 10) * 10) : null,
      group: r.indEn || "brand", popularity: Number(r.links), image: f.url, fit: "contain", sil: { src: f.url, mode: "alpha" },
      credit: credit("Logo", f) + " · trademark of its owner", license: f.license, source: { wikidata: id, commons: f.page },
      fact: y ? `${r.en} was founded in ${y}.` : "",
      qa: !f.free ? { status: "rejected", by: "auto", notes: `license: ${f.license}` }
        : !vector ? { status: "rejected", by: "auto", notes: "logo is not SVG/PNG (no transparency)" }
        : { status: "pending", by: "auto", notes: "check: the silhouette must not spell the brand name" } });
  }
  save("brands", items);
}

const C = run("flags") || run("countries") || run("food") || run("capitals") ? await loadCountries() : null;
if (run("flags")) await buildFlags(C);
if (run("countries")) buildCountries(C);
if (run("food")) await buildFood(C);
if (run("celebs")) await buildCelebs();
if (run("brands")) await buildBrands();
if (run("states")) await buildStates();
if (run("capitals")) await buildCapitals(C);
