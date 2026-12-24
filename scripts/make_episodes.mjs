// Build episodes (one JSON per video) from approved catalog items, with plausible distractors.
// Usage: node scripts/make_episodes.mjs --theme flags [--questions 50] [--count 1] [--era 1960] [--short]
//        [--level easy|medium|hard|expert]   popularity quartile of the approved items (easy = best known)
//        [--region Europe]                    continent or subregion (states: Northeast, Midwest, South, West)
//        [--guess 3]                           seconds to answer (default 5)
//        [--include-pending]   (test renders only: also uses items still waiting for human QA)
// Items are not reused across episodes of the same theme until every eligible item was used; then that
// subset starts a new cycle (tracked in data/episodes/_used.json).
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
const level = opt("level"), region = opt("region"), guess = Number(opt("guess", 5));
const LEVELS = ["easy", "medium", "hard", "expert"];
if (level && !LEVELS.includes(level)) { console.error(`--level must be one of ${LEVELS.join(", ")}`); process.exit(1); }
if (!theme) { console.error("--theme is required"); process.exit(1); }

// Themes without a catalog of their own. "vowels": a country name with its vowels taken out; only names with 4 to 9 consonants, and
// no two countries that leave the same letters.
const noVowels = (s) => s.normalize("NFD").replace(/[^A-Za-z ]/g, "").replace(/[aeiou]/gi, "").replace(/ +/g, "   ").trim().toUpperCase();
const VIRTUAL = { vowels: () => load("countries").map((i) => ({ ...i, id: i.id.replace("country-", "vowels-"), theme: "vowels", clue: noVowels(i.answer.en), image: undefined, sil: undefined, caption: undefined, credit: "", license: "" }))
  .filter((i, _, all) => i.clue.replace(/ /g, "").length >= 4 && i.clue.length <= 15 && all.filter((o) => o.clue === i.clue).length === 1) };
const load = (t) => VIRTUAL[t] ? VIRTUAL[t]() : JSON.parse(fs.readFileSync(`data/questions/${t}.json`, "utf8")).items;
const items = load(theme);
const usedFile = "data/episodes/_used.json";
const used = fs.existsSync(usedFile) ? JSON.parse(fs.readFileSync(usedFile, "utf8")) : {};
const usedKey = `${theme}${era ? "-" + era : ""}${short ? "-short" : ""}`;
used[usedKey] = used[usedKey] || [];

const ok = (i) => i.qa.status === "approved" || (flag("include-pending") && i.qa.status === "pending");
// Hand-written facts win over the generic catalog ones ("Its capital is Paris").
const FACTS = JSON.parse(fs.readFileSync("data/facts.json", "utf8"))[theme === "vowels" ? "countries" : theme] || {};
// Answers of the latest Shorts of every theme: a flag Short and a country Short of the same day should not share countries.
const RECENT_MAX = 36;
const recent = short ? (used._recent_short = used._recent_short || []) : [];
const cap = (x) => x[0].toUpperCase() + x.slice(1);
const BASE = {
  flags: { q: "Which country does this flag belong to?", series: "Guess the Flag", title: (n) => `Guess the Flag Quiz | Can You Name All ${n} Flags?` },
  countries: { q: "Which country has this shape?", series: "Guess the Country", title: (n) => `Guess the Country by Its Shape | ${n} Countries Quiz` },
  food: { q: "Which country is this dish from?", series: "Guess the Dish", title: (n) => `Guess the Country by Its Food | ${n} Famous Dishes Quiz` },
  celebs: { q: "Who is this star?", series: `Guess the Star${era ? ` · ${era}s` : ""}`, title: (n) => `Guess the ${era ? era + "s " : ""}Celebrity by Silhouette | ${n} Stars Quiz` },
  states: { q: "Which US state has this shape?", series: "Guess the US State", title: (n) => `Guess the US State by Its Shape | ${n} States Quiz` },
  capitals: { q: "Which capital city is marked on the map?", series: "Guess the Capital", title: (n) => `Guess the Capital City on the Map | ${n} World Capitals Quiz` },
  animals: { q: "Which animal is this?", series: "Guess the Animal", title: (n) => `Guess ${n} Animals${guess < 5 ? ` in ${guess} Seconds` : ""} | Easy, Medium, Hard, Impossible` },
  fruits: { q: "Which fruit is this?", series: "Guess the Fruit", title: (n) => `Guess ${n} Fruits${guess < 5 ? ` in ${guess} Seconds` : ""} | From Easy to Exotic` },
  vowels: { q: "Which country is missing its vowels?", series: "Country Without Vowels", title: (n) => `Can You Guess the Country Without Vowels? | ${n} Countries Quiz` },
  brands: { q: "Which brand is behind this logo?", series: `Guess the Brand${era ? ` · ${era}s` : ""}`, title: (n) => `Guess the Logo Quiz | ${n} ${era ? era + "s " : ""}Brands` },
}[theme];
// Level and region change the series line and the title ("Guess the Flag · Hard", "Flags of Europe Quiz").
const NOUN = { flags: "Flags", countries: "Countries", capitals: "Capitals", states: "US States", food: "Dishes", celebs: "Stars", brands: "Logos", animals: "Animals", fruits: "Fruits", vowels: "Countries" }[theme];
if (theme === "flags" && nQ >= 190) BASE.title = (n) => `Guess ${n} Flags of the World${guess < 5 ? ` in ${guess} Seconds` : ""} | Easy to Impossible`;
const TEXT = { ...BASE,
  series: [BASE.series, region, level && cap(level)].filter(Boolean).join(" · "),
  title: (n) => region ? `${NOUN} of ${region} Quiz${level ? " · " + cap(level) : ""} | Can You Name All ${n}?`
    : level ? `${BASE.title(n).split(" | ")[0]} · ${cap(level)} Level (${LEVELS.indexOf(level) + 1}/4) | Can You Name These ${n} ${NOUN}?` : BASE.title(n) };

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

// Photos and words: options of a similar difficulty (or that look alike without vowels), so a hard one is not given away by elimination.
const NEAR = ["animals", "fruits", "vowels"].includes(theme);
const alike = (a, b) => (a[0] === b[0] ? 3 : 0) + (a.at(-1) === b.at(-1) ? 1 : 0) - Math.abs(a.length - b.length) / 2 + [...new Set(b)].filter((c) => a.includes(c)).length / 2;
const near = (item) => theme === "vowels" ? (a, b) => alike(noVowels(b.label), item.clue) - alike(noVowels(a.label), item.clue)
  : NEAR ? (a, b) => Math.abs(a.popularity - item.popularity) - Math.abs(b.popularity - item.popularity) : (a, b) => b.popularity - a.popularity;
function distractors(item, r) {
  const ans = item.answer.en;
  const tiers = theme === "vowels" ? [() => true] : [
    (p) => p.group === item.group,
    (p) => item.region && p.region === item.region,
    (p) => item.era && p.era === item.era && (!item.gender || p.gender === item.gender),
    (p) => !item.gender || p.gender === item.gender,
    () => true,
  ];
  const out = [];
  for (const t of tiers) {
    // Prefer well-known names so the options look plausible.
    const c = shuffle(pool.filter((p) => p.label !== ans && !out.includes(p.label) && t(p)).sort(near(item)).slice(0, NEAR ? 6 : 12), r);
    for (const p of c) { if (out.length < 3) out.push(p.label); }
    if (out.length === 3) break;
  }
  return out;
}

fs.mkdirSync("data/episodes", { recursive: true });
const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const prefix = [theme, era, level, region && slug(region), short && "short"].filter(Boolean).join("-");
const existing = fs.readdirSync("data/episodes").filter((f) => f.startsWith(prefix + "-") && /^\d{3}\.json$/.test(f.slice(prefix.length + 1))).length;
// Eligible subset: approved (and era), then region, then the popularity quartile for the level.
let eligible = items.filter((i) => ok(i) && (!era || i.era === era) && (!region || i.region === region || i.group === region));
if (level) {
  const q = Math.ceil(eligible.length / 4), k = LEVELS.indexOf(level);
  eligible = [...eligible].sort((a, b) => b.popularity - a.popularity).slice(k * q, (k + 1) * q);
}
let nWanted = Math.min(nQ, eligible.length); // small regions or levels: use them all
if (nWanted < (short ? 3 : 10)) { console.error(`${prefix}: only ${eligible.length} eligible items`); process.exit(1); }
for (let e = 0; e < count; e++) {
  const id = `${prefix}-${String(existing + e + 1).padStart(3, "0")}`;
  const r = rng(id);
  let candidates = eligible.filter((i) => !used[usedKey].includes(i.id));
  if (candidates.length < nWanted) { // every eligible item was used: start a new cycle for this subset
    const ids = new Set(eligible.map((i) => i.id));
    used[usedKey] = used[usedKey].filter((x) => !ids.has(x));
    candidates = eligible;
    console.log(`[episodes] ${prefix}: new cycle (all ${eligible.length} eligible items were used)`);
  }
  // Take from the most popular unused items (those not seen lately first), then order easy → hard.
  candidates = [...candidates.filter((i) => !recent.includes(i.answer.en)), ...candidates.filter((i) => recent.includes(i.answer.en))];
  const picked = shuffle(candidates.slice(0, Math.ceil(nWanted * 1.5)), r).slice(0, nWanted).sort((a, b) => b.popularity - a.popularity);
  const questions = picked.map((it) => {
    const opts = shuffle([it.answer.en, ...distractors(it, r)], r);
    return { id: it.id, theme, question: TEXT.q, image: it.image, fit: it.fit, ...(it.sil ? { sil: it.sil } : {}), ...(it.clue ? { clue: it.clue } : {}),
             options: opts, correct: opts.indexOf(it.answer.en), answer: it.caption || it.answer.en,
             fact: FACTS[it.answer.en] || it.fact, credit: it.credit, qa: it.qa.status };
  });
  const credits = [...new Set(picked.map((i) => `${i.answer.en}: ${i.credit}${i.source?.commons ? " (" + i.source.commons + ")" : ""}`))];
  const ep = { id, channel: "The Guess Gallery", theme, format: short ? "short" : "long", series: TEXT.series, title: TEXT.title(picked.length), level: level || null, region: region || null, ...(guess !== 5 ? { guess } : {}),
               created: new Date().toISOString().slice(0, 10), test_only: questions.some((q) => q.qa !== "approved"),
               credits, questions };
  fs.writeFileSync(path.join("data/episodes", `${id}.json`), JSON.stringify(ep, null, 1) + "\n");
  if (!ep.test_only) {
    used[usedKey].push(...picked.map((i) => i.id));
    if (short) { recent.push(...picked.map((i) => i.answer.en)); recent.splice(0, Math.max(0, recent.length - RECENT_MAX)); }
  }
  console.log(`[episodes] ${id}: ${picked.length} questions${ep.test_only ? " (TEST ONLY: includes pending items)" : ""}`);
}
fs.writeFileSync(usedFile, JSON.stringify(used, null, 1) + "\n");
