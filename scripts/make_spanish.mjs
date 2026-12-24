// Spanish version of an English quiz, as its own video (one post = one language).
// Usage: node scripts/make_spanish.mjs animals-001 flags-004 ...   -> data/episodes/es-<id>.json, same questions and photos
//        node scripts/make_spanish.mjs vowels-002 vowels-short-003 -> same number, but built from the Spanish names
// The queue does this by itself for every new quiz (refill in scripts/publish.mjs, settings.languages).
// Names and facts live in data/spanish.json; a missing one stops the script, so no English text can reach a Spanish video.
import fs from "node:fs";
import { countryEs, vowelItems } from "./lib/spanish.mjs";
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8")), S = J("data/spanish.json"), today = new Date().toISOString().slice(0, 10);
const need = (v, what) => { if (!v) throw new Error(`no Spanish text for ${what}`); return v; };
const T = {
  animals: { series: "Adivina el animal", q: "¿Qué animal es?", unit: "animales", ranks: ["Visitante", "Explorador", "Guardaparques", "Zoólogo"], hash: "#adivinaelanimal", tags: ["adivina el animal", "quiz de animales", "animales", "trivia de animales", "adivina el animal en 3 segundos"],
    title: (n, g) => `Adivina ${n} animales en ${g} segundos | Fácil, medio, difícil, imposible`, hook: (n) => `¿Puedes nombrar ${n} animales con solo ver una foto?` },
  fruits: { series: "Adivina la fruta", q: "¿Qué fruta es?", unit: "frutas", ranks: ["Curioso", "Comprador", "Jardinero", "Maestro frutero"], hash: "#adivinalafruta", tags: ["adivina la fruta", "quiz de frutas", "frutas exóticas", "trivia de frutas", "quiz de comida"],
    title: (n) => `Adivina ${n} frutas | De las más fáciles a las más exóticas`, hook: (n) => `¿Puedes nombrar ${n} frutas, de las de todos los días a las más exóticas?` },
  flags: { series: "Adivina la bandera", q: "¿De qué país es esta bandera?", unit: "banderas", ranks: ["Turista", "Viajero", "Diplomático", "Embajador"], hash: "#banderas", tags: ["adivina la bandera", "quiz de banderas", "banderas del mundo", "banderas de países", "quiz de geografía"],
    title: (n, g) => `Adivina ${n} banderas del mundo en ${g} segundos | De fácil a imposible`, hook: (n) => `¿Puedes nombrar ${n} banderas del mundo?` },
  countries: { series: "Adivina el país", q: "¿Qué país tiene esta forma?", unit: "países", ranks: ["Turista", "Navegante", "Cartógrafo", "Genio de la geografía"], hash: "#geografia", tags: ["adivina el país", "quiz de países", "países del mundo", "quiz de geografía", "quiz de mapas"],
    title: (n) => `Adivina el país por su forma | ${n} países`, hook: (n) => `¿Puedes reconocer ${n} países solo por su forma?` },
  vowels: { series: "País sin vocales", q: "¿A qué país le faltan las vocales?", unit: "países", ranks: ["Turista", "Lector", "Descifrador", "Genio de la geografía"], hash: "#geografia", tags: ["adivina el país", "países sin vocales", "quiz de países", "quiz de geografía", "juego de palabras"],
    title: (n) => `¿Adivinas el país sin vocales? | ${n} países`, hook: (n) => `¡Se fueron las vocales! ¿Puedes leer estos ${n} países?`, short: "Adivina el país sin vocales" },
};
const LEVEL = { easy: "Fácil", medium: "Medio", hard: "Difícil", expert: "Experto" }, LEVELS = Object.keys(LEVEL);
const REGION = { Europe: "Europa", Asia: "Asia", Africa: "África", "North America": "América del Norte", "South America": "América del Sur", "Central America": "Centroamérica", Caribbean: "el Caribe", Oceania: "Oceanía" };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const HOOKS = ["¿Cuál te engaña?", "¿Aciertas todas?", "La última es la más difícil", "¡Sin pausar!", "¿Cuántas seguidas?", "Contra el reloj", "¿Fallas alguna?", "Confía en tu primera respuesta"];
const creditEs = (c) => (c || "").replace(/^Photo:/, "Foto:").replace(/^Flag:/, "Bandera:").replace(/^Map data:/, "Mapa:").replace(/public domain/gi, "dominio público");

// Spanish line for a country: ours, or the population from the catalog in round numbers.
function countryFact(en, old) {
  if (S.countries[en]) return S.countries[en];
  const m = /^About ([\d,.]+)( million)? people/.exec(old || ""), n = m && Number(m[1].replace(/,/g, ""));
  need(n, `the fact of ${en}`);
  if (m[2]) return n === 1 ? "Vive allí cerca de un millón de personas." : `Viven allí unos ${n.toLocaleString("es-AR")} millones de personas.`;
  const step = n >= 1e5 ? 1e4 : n >= 1e4 ? 1e3 : 100;
  return `Viven allí unas ${(Math.max(1, Math.round(n / step)) * step).toLocaleString("es-AR")} personas.`;
}
function write(theme, id, questions, { guess = 5, level, region } = {}) {
  const t = T[theme], n = questions.length, short = id.includes("short"), no = Number(/(\d+)$/.exec(id)[1]);
  const place = region && need(REGION[region], `the region ${region}`), lv = level && LEVEL[level], tag = [place && cap(place), lv].filter(Boolean).join(" · ");
  const title = place ? `${cap(t.unit)} de ${place}${lv ? ` · ${lv}` : ""} | ¿Aciertas las ${n}?` : lv ? `${t.series} · Nivel ${lv.toLowerCase()} (${LEVELS.indexOf(level) + 1}/4) | ¿Aciertas las ${n}?` : t.title(n, guess);
  const hook = place || lv ? `¿Puedes nombrar ${n} ${t.unit}${place ? ` de ${place}` : ""}?${lv ? ` Este es el nivel ${lv.toLowerCase()} (${LEVELS.indexOf(level) + 1} de 4).` : ""}` : t.hook(n);
  const ep = { id, channel: "The Guess Gallery", theme, format: short ? "short" : "long", lang: "es", series: [t.series, tag].filter(Boolean).join(" · "), title, level: level || null, region: region || null, created: today, test_only: false, ...(guess !== 5 ? { guess } : {}),
    ui: { lang: "es", question: "Pregunta", didYouKnow: "¿Sabías que…?", unit: t.unit[0].toUpperCase() + t.unit.slice(1), seconds: `${guess} segundos por pregunta`, order: lv ? `nivel ${lv.toLowerCase()}` : "de fácil a difícil", all: "Las", ranks: t.ranks,
      outroTitle: "¿Cuántas acertaste?", next: "Juega la próxima galería ▸", cta: "Deja tu puntaje en los comentarios", thumbSmall: "¿Las sabes todas?" },
    meta: { lang: "es", title, shortTitle: `${t.short || t.series} en ${guess} segundos${tag ? ` · ${tag}` : ""} #${no} · ${HOOKS[(no - 1) % HOOKS.length]} #Shorts`,
      hook: `${hook} Tienes ${guess} segundos por pregunta${short || lv ? "" : ", y van de fácil a difícil"}. Pausa si necesitas más tiempo y cuéntanos tu puntaje en los comentarios.`,
      chapters: "Capítulos", intro: "Inicio", score: "Tu puntaje", block: n >= 100 ? 40 : n >= 60 ? 20 : 10, blocks: lv ? null : ["Fácil", "Medio", "Difícil", "Experto", "Leyenda"], unitChapter: "Preguntas",
      ...(theme === "vowels" ? {} : { creditsHead: "Créditos de las imágenes (reales y de uso libre; también se ven en pantalla)", creditsAll: "Lista completa con enlaces" }),
      channelLine: "The Guess Gallery: juegos de adivinar con banderas, países, animales, frutas y más.", subscribe: "Suscríbete para jugar la próxima galería", hashtags: `#quiz #trivia ${t.hash}`,
      tags: [...t.tags, "quiz en español", "trivia en español", "juego de adivinar"], playlist: `${t.short || t.series} (español)` },
    credits: [...new Set(questions.filter((q) => q.credit).map((q) => `${q.answer}: ${q.credit}${q.link ? ` (${q.link})` : ""}`))], questions };
  fs.writeFileSync(`data/episodes/${id}.json`, JSON.stringify(ep, null, 1) + "\n");
  console.log(`[spanish] ${id}: ${n} questions`);
}
function translate(id) {
  const ep = J(`data/episodes/${id}.json`), theme = ep.theme, cat = J(`data/questions/${theme}.json`).items, by = Object.fromEntries(cat.map((i) => [i.answer.en, i])), byId = Object.fromEntries(cat.map((i) => [i.id, i]));
  const name = (en) => ["flags", "countries"].includes(theme) ? countryEs(need(by[en], en)) : need(S[theme][en], en)[0];
  const fact = (en, old) => theme === "countries" ? countryFact(en, old) : theme !== "flags" ? S[theme][en][1] : S.flags[en] || (en === "Vatican City" ? "Junto con la de Suiza, es una de las dos únicas banderas cuadradas." : `Su capital es ${S.capitals[en] || need(/^Its capital is (.+)\.$/.exec(old)?.[1], `the fact of ${en}`)}.`);
  write(theme, `es-${id}`, ep.questions.map((q) => { const en = q.options[q.correct]; return { ...q, question: T[theme].q, options: q.options.map(name), answer: name(en), fact: fact(en, q.fact), credit: creditEs(q.credit), link: byId[q.id]?.source?.commons }; }), { guess: ep.guess, level: ep.level, region: ep.region });
}
// Missing vowels: a quiz of its own, because the clue depends on the Spanish name. Countries used least in earlier Spanish ones come
// first, best known first among them. The id is the seed, so the same command always gives the same quiz.
function vowels(id) {
  const out = `es-${id}`, short = id.includes("short"), n = short ? 6 : 50, times = {};
  for (const f of fs.readdirSync("data/episodes").filter((f) => f.startsWith(short ? "es-vowels-short-" : "es-vowels-0") && f !== `${out}.json`)) for (const q of J(`data/episodes/${f}`).questions) times[q.id] = (times[q.id] || 0) + 1;
  let seed = [...out].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483648, 7); const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pool = vowelItems(J("data/questions/countries.json").items), qid = (i) => i.id.replace("country-", "vowels-");
  const alike = (a, b) => (a[0] === b[0] ? 3 : 0) + (a.at(-1) === b.at(-1) ? 1 : 0) - Math.abs(a.length - b.length) / 2 + [...new Set(b)].filter((c) => a.includes(c)).length / 2;
  const best = [...pool].sort((a, b) => (times[qid(a)] || 0) - (times[qid(b)] || 0) || b.popularity - a.popularity);
  const picked = shuffle(best.slice(0, Math.ceil(n * 1.5))).slice(0, n).sort((a, b) => b.popularity - a.popularity);
  write("vowels", out, picked.map((i) => { const wrong = shuffle(pool.filter((p) => p.name !== i.name).sort((a, b) => alike(b.clue, i.clue) - alike(a.clue, i.clue)).slice(0, 6)).slice(0, 3), options = shuffle([i.name, ...wrong.map((p) => p.name)]);
    return { id: qid(i), theme: "vowels", question: T.vowels.q, fit: "contain", clue: i.clue, options, correct: options.indexOf(i.name), answer: i.name, fact: countryFact(i.answer.en, i.fact), credit: "", qa: "approved" }; }));
}
for (const a of process.argv.slice(2)) a.startsWith("vowels") ? vowels(a) : translate(a);
