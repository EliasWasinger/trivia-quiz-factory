// Wikidata SPARQL + Wikimedia Commons helpers (no dependencies).
// Only freely licensed Commons files pass (`free: true`); credits are built from the file's metadata.
const UA = "trivia-quiz-factory-bot/0.1 (catalog builder; automated)";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getJson(url, tries = 5) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
    if (r.ok) {
      const text = await r.text();
      try { return JSON.parse(text); } catch { // Wikidata cuts the stream when a query times out
        if (i >= tries - 1) throw new Error(`truncated JSON for ${url.slice(0, 140)}`);
        await sleep(5000 * (i + 1)); continue;
      }
    }
    if (i >= tries - 1 || ![429, 500, 502, 503, 504].includes(r.status)) throw new Error(`HTTP ${r.status} for ${url.slice(0, 140)}`);
    await sleep(Math.max(3000 * (i + 1), 1000 * Math.min(120, Number(r.headers.get("retry-after")) || (r.status === 429 ? 20 : 0))));
  }
}

export async function sparql(query) {
  const j = await getJson("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query));
  return j.results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));
}

export const qid = (uri) => uri.split("/").pop();
export const fileTitle = (uri) => "File:" + decodeURIComponent(uri.split("/Special:FilePath/")[1]).replace(/_/g, " ");

// Licenses accepted for publication (attribution handled by `credit`).
const FREE = /^(public domain|pd\b|cc0|cc[ -]by(-sa)?[ -]\d)/i;
const strip = (s) => (s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export async function commonsInfo(titles, width = 1600) {
  const out = {};
  const uniq = [...new Set(titles)];
  for (let i = 0; i < uniq.length; i += 50) {
    const batch = uniq.slice(i, i + 50);
    const u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime|extmetadata" +
      `&iiurlwidth=${width}&titles=` + encodeURIComponent(batch.join("|"));
    const j = await getJson(u);
    const back = Object.fromEntries((j.query.normalized || []).map((n) => [n.to, n.from]));
    for (const p of Object.values(j.query.pages || {})) {
      if (!p.imageinfo) continue;
      const ii = p.imageinfo[0], m = ii.extmetadata || {};
      const license = strip(m.LicenseShortName?.value);
      const rec = {
        title: p.title, mime: ii.mime,
        url: (ii.thumburl || ii.url).split("?")[0],
        width: ii.thumbwidth || ii.width, height: ii.thumbheight || ii.height, origWidth: ii.width,
        license, free: FREE.test(license), artist: strip(m.Artist?.value).slice(0, 70), page: ii.descriptionurl,
        date: strip(m.DateTimeOriginal?.value).slice(0, 40),
      };
      out[p.title] = rec;
      if (back[p.title]) out[back[p.title]] = rec;
    }
    await sleep(400);
  }
  return out;
}

export function credit(kind, info) {
  const who = info.artist && !/^(unknown|anonymous)/i.test(info.artist) && info.artist.length < 50 ? info.artist + " · " : "";
  return `${kind}: ${who}${info.license} · Wikimedia Commons`;
}
