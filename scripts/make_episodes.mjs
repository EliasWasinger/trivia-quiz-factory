// Build episodes (one JSON per video) from approved catalog items, with plausible distractors.
// Usage: node scripts/make_episodes.mjs --theme flags [--questions 50] [--count 1] [--era 1960] [--short]
//        [--include-pending]   (test renders only: also uses items still waiting for human QA)
// Items are not reused across episodes of the same theme (tracked in data/episodes/_used.json).
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const flag = (k) => args.includes(`--${k}`);
const theme = opt("theme");
const short = flag("short");
const nQ = Number(opt("questions", short ? 6 : 50));
const count = Number(opt("count", 1));
const era = opt("era") ? Number(opt("era")) : null;
if (!theme) { console.error("--theme is required"); process.exit(1); }

const load = (t) => JSON.parse(fs.readFileSync(`data/questions/${t}.json`, "utf8")).items;
const items = load(theme);
const usedFile = "data/episodes/_used.json";
const used = fs.existsSync(usedFile) ? JSON.parse(fs.readFileSync(usedFile, "utf8")) : {};
const usedKey = `${theme}${era ? "-" + era : ""}${short ? "-short" : ""}`;
used[usedKey] = used[usedKey] || [];

const ok = (i) => i.qa.status === "approved" || (flag("include-pending") && i.qa.status === "pending");
const TEXT = {
  flags: { q: "Which country does this flag belong to?", series: "Guess the Flag", title: (n) => `Guess the Flag Quiz | Can You Name All ${n} Flags?` },
  countries: { q: "Which country has this shape?", series: "Guess the Country", title: (n) => `Guess the Country by Its Shape | ${n} Countries Quiz` },
  food: { q: "Which country is this dish from?", series: "Guess the Dish", title: (n) => `Guess the Country by Its Food | ${n} Famous Dishes Quiz` },
  celebs: { q: "Who is this star?", series: `Guess the Star${era ? ` · ${era}s` : ""}`, title: (n) => `Guess the ${era ? era + "s " : ""}Celebrity by Silhouette | ${n} Stars Quiz` },
  brands: { q: "Which brand is behind this logo?", series: `Guess the Brand${era ? ` · ${era}s` : ""}`, title: (n) => `Guess the Logo Quiz | ${n} ${era ? era + "s " : ""}Brands` },
}[theme];

// Seeded RNG so an episode is reproducible from its id.
function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (const ch of seedStr) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Distractor pools: food answers are countries, so its pool is the country list.
const pool = theme === "food" ? load("flags").map((f) => ({ label: f.answer.en, group: f.group, region: f.region, popularity: f.popularity }))
  : items.filter((i) => i.qa.status !== "rejected").map((i) => ({ label: i.answer.en, group: i.group, region: i.region, popularity: i.popularity, era: i.era, gender: i.gender }));

function distractors(item, r) {
  const ans = item.answer.en;
  const tiers = [
    (p) => p.group === item.group,
    (p) => item.region && p.region === item.region,
    (p) => item.era && p.era === item.era && (!item.gender || p.gender === item.gender),
    (p) => !item.gender || p.gender === item.gender,
    () => true,
  ];
  const out = [];
  for (const t of tiers) {
    // Prefer well-known names so the options look plausible.
    const c = shuffle(pool.filter((p) => p.label !== ans && !out.includes(p.label) && t(p)).sort((a, b) => b.popularity - a.popularity).slice(0, 12), r);
    for (const p of c) { if (out.length < 3) out.push(p.label); }
    if (out.length === 3) break;
  }
  return out;
}

fs.mkdirSync("data/episodes", { recursive: true });
const existing = fs.readdirSync("data/episodes").filter((f) => new RegExp(`^${usedKey}-\\d{3}\\.json$`).test(f)).length;
for (let e = 0; e < count; e++) {
  const id = `${usedKey}-${String(existing + e + 1).padStart(3, "0")}`;
  const r = rng(id);
  const candidates = items.filter((i) => ok(i) && !used[usedKey].includes(i.id) && (!era || i.era === era));
  if (candidates.length < nQ) { console.error(`${id}: only ${candidates.length} unused items, need ${nQ}`); process.exit(1); }
  // Take from the most popular unused items, then order easy → hard.
  const picked = shuffle(candidates.slice(0, Math.ceil(nQ * 1.5)), r).slice(0, nQ).sort((a, b) => b.popularity - a.popularity);
  const questions = picked.map((it) => {
    const opts = shuffle([it.answer.en, ...distractors(it, r)], r);
    return { id: it.id, theme, question: TEXT.q, image: it.image, fit: it.fit, ...(it.sil ? { sil: it.sil } : {}),
             options: opts, correct: opts.indexOf(it.answer.en), answer: it.caption || it.answer.en,
             fact: it.fact, credit: it.credit, qa: it.qa.status };
  });
  const credits = [...new Set(picked.map((i) => `${i.answer.en}: ${i.credit}${i.source?.commons ? " (" + i.source.commons + ")" : ""}`))];
  const ep = { id, channel: "The Guess Gallery", theme, format: short ? "short" : "long", series: TEXT.series, title: TEXT.title(nQ),
               created: new Date().toISOString().slice(0, 10), test_only: questions.some((q) => q.qa !== "approved"),
               credits, questions };
  fs.writeFileSync(path.join("data/episodes", `${id}.json`), JSON.stringify(ep, null, 1) + "\n");
  if (!ep.test_only) used[usedKey].push(...picked.map((i) => i.id));
  console.log(`[episodes] ${id}: ${nQ} questions${ep.test_only ? " (TEST ONLY: includes pending items)" : ""}`);
}
fs.writeFileSync(usedFile, JSON.stringify(used, null, 1) + "\n");
