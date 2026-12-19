// Build the Christmas quiz episodes: per locale one long video (24 questions) and two Shorts (6 questions).
// Usage: node scripts/make_xmas.mjs [us,uk,es,ar,fr,de,at,it,gr,be | all]   → data/episodes/xmas-<id>[-short]-NNN.json
// Inputs: data/xmas/items.json (scripts/xmas_items.mjs), data/questions/flags.json, scripts/xmas_data.mjs.
import fs from "node:fs";
import { COUNTRY, NAME, ALSO_IN, LANG_NAME, PHRASES, GIFTS, CAROLS, UI, LOCALES } from "./xmas_data.mjs";

const want = (process.argv[2] || "all").split(",");
const items = JSON.parse(fs.readFileSync("data/xmas/items.json", "utf8")).items.filter((i) => i.image && (i.free || i.license === "Attribution"));
const flags = Object.fromEntries(JSON.parse(fs.readFileSync("data/questions/flags.json", "utf8")).items.map((f) => [f.id, f]));
const DIST = Object.keys(COUNTRY);
const OWN_ONLY = ["mistletoe", "presepe", "stocking"];

function rng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (const ch of seedStr) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
const merge = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) ? { ...a[k], ...v } : v; return o; };

function build(loc) {
  const L = loc.lang, ui = merge(UI[L], loc.ui), r = rng(`xmas-${loc.id}`);
  const cn = (c) => COUNTRY[c][L];
  const nm = (it) => (loc.own && loc.own[it.key]) || NAME[it.key]?.[L] || NAME[it.key]?.en || it.key;
  const lname = (code) => { const n = LANG_NAME[code][L]; return ui.lowerLang ? n.toLowerCase() : n; };
  const pool = items.filter((i) => !(loc.skipItems || []).includes(i.key));
  const isOwn = (i) => i.country === loc.country || (loc.own && i.key in loc.own);
  const opts = (answer, others) => { const o = shuffle([answer, ...shuffle(others, r).slice(0, 3)], r); return { options: o, correct: o.indexOf(answer) }; };

  const Q = { dish: [], trad: [], carol: [], phrase: [], gift: [] };
  for (const it of shuffle(pool, r)) {
    const kind = it.kind === "dish" ? "dish" : "trad", name = nm(it);
    const base = { id: `xmas-${it.key}`, image: it.image, fit: "contain", credit: it.credit, link: it.page, own: isOwn(it) };
    if (!isOwn(it) && OWN_ONLY.includes(it.key)) continue; // too universal to pin on one country
    if (isOwn(it)) {
      const others = pool.filter((o) => o.kind === it.kind && o.key !== it.key).map(nm).filter((n) => n !== name);
      Q[kind].push({ ...base, question: ui.q[kind + "Name"], ...opts(name, [...new Set(others)]), answer: name,
        fact: fill(ui.f[kind], { country: cn(loc.country), name }) });
    } else {
      const bad = new Set([it.country, ...(ALSO_IN[it.key] || [])]);
      const others = DIST.filter((c) => !bad.has(c)).map(cn);
      Q[kind].push({ ...base, question: ui.q[kind + "Country"], ...opts(cn(it.country), others), answer: `${name} · ${cn(it.country)}`,
        fact: fill(ui.f[kind], { country: cn(it.country), name }) });
    }
  }
  const carols = loc.carols.flatMap((k) => CAROLS[k]).filter(([t]) => !(loc.skipCarols || []).includes(t));
  const titles = [...new Set(carols.map((c) => c[0]))];
  for (const [title, clue, fact] of shuffle(carols, r))
    Q.carol.push({ id: `xmas-carol-${title}`, image: null, clue, question: ui.q.carol, ...opts(title, titles.filter((t) => t !== title)), answer: title, fact, own: true });
  for (const [code, text] of shuffle(PHRASES, r)) {
    if (code === L) continue;
    Q.phrase.push({ id: `xmas-phrase-${code}`, image: null, clue: text, question: ui.q.phrase,
      ...opts(LANG_NAME[code][L], PHRASES.filter(([c]) => c !== code).map(([c]) => LANG_NAME[c][L])), answer: LANG_NAME[code][L],
      fact: fill(ui.f.phrase, { text, lang: lname(code) }) });
  }
  const gname = (g) => g.name[L] || g.name.en;
  for (const g of shuffle(GIFTS, r).sort((a, b) => (b.c === loc.country) - (a.c === loc.country))) {
    const f = flags[`flag-${g.c.toLowerCase()}`];
    if (!f) continue;
    Q.gift.push({ id: `xmas-gift-${g.c}`, image: f.image, fit: "contain", credit: f.credit, link: f.source?.commons, question: ui.q.gift,
      ...opts(gname(g), GIFTS.filter((o) => o !== g).map(gname)), answer: gname(g), fact: fill(ui.f.gift, { country: cn(g.c), when: ui.when[g.when] }),
      own: g.c === loc.country });
  }
  // Local items first inside each type.
  for (const k of Object.keys(Q)) Q[k].sort((a, b) => (b.own === true) - (a.own === true));

  const ORDER = ["dish", "carol", "trad", "gift", "dish", "carol", "phrase", "trad"];
  const take = (n, used) => {
    const out = [];
    for (let i = 0; out.length < n && i < n * 6; i++) {
      const k = ORDER[i % ORDER.length], q = Q[k].find((x) => !used.has(x.id));
      if (q) { out.push(q); used.add(q.id); }
    }
    return out;
  };
  const used = new Set();
  const long = take(24, used);
  // Shorts: what the long video left, then anything (a new mix) if a type runs dry.
  const s1 = take(6, used), s2 = take(6, used);
  const clean = (qs) => qs.map(({ own, ...q }) => ({ ...q, theme: "xmas" }));
  const ep = (format, qs, n) => {
    const id = `xmas-${loc.id}${format === "short" ? "-short" : ""}-${String(n).padStart(3, "0")}`;
    return { id, channel: "The Guess Gallery", theme: "xmas", format, lang: L, series: loc.meta.series,
      title: fill(loc.meta.title, { n: qs.length }), created: new Date().toISOString().slice(0, 10), test_only: false,
      ui: { lang: L, question: ui.question, didYouKnow: ui.didYouKnow, unit: ui.unit, seconds: ui.seconds, order: ui.order, all: ui.all,
            ranks: ui.ranks, outroTitle: ui.outroTitle, next: ui.next, cta: ui.cta, thumbSmall: ui.thumbSmall },
      meta: { ...loc.meta, lang: L, title: fill(loc.meta.title, { n: qs.length }) },
      credits: [...new Set(qs.filter((q) => q.credit).map((q) => `${q.answer}: ${q.credit}${q.link ? " (" + q.link + ")" : ""}`))],
      questions: clean(qs) };
  };
  return [ep("long", long, 1), ep("short", s1, 1), ep("short", s2, 2)];
}

const made = [];
for (const loc of LOCALES) {
  if (!want.includes("all") && !want.includes(loc.id)) continue;
  for (const e of build(loc)) {
    fs.writeFileSync(`data/episodes/${e.id}.json`, JSON.stringify(e, null, 1) + "\n");
    const mix = e.questions.reduce((m, q) => { const k = q.clue ? (q.id.includes("carol") ? "carol" : "phrase") : q.id.includes("gift") ? "gift" : "pic"; m[k] = (m[k] || 0) + 1; return m; }, {});
    made.push(`${e.id}: ${e.questions.length} q ${JSON.stringify(mix)}`);
  }
}
console.log(made.join("\n"));
