// Spanish version of an English quiz, as its own video (one post = one language).
// Usage: node scripts/make_spanish.mjs animals-001 flags-004 ...   -> data/episodes/es-<id>.json, same questions and photos
//        node scripts/make_spanish.mjs vowels                      -> es-vowels-001 (50) and two Shorts, built from the Spanish names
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
  vowels: { series: "País sin vocales", q: "¿A qué país le faltan las vocales?", unit: "países", ranks: ["Turista", "Lector", "Descifrador", "Genio de la geografía"], hash: "#geografia", tags: ["adivina el país", "países sin vocales", "quiz de países", "quiz de geografía", "juego de palabras"],
    title: (n) => `¿Adivinas el país sin vocales? | ${n} países`, hook: (n) => `¡Se fueron las vocales! ¿Puedes leer estos ${n} países?`, short: "Adivina el país sin vocales" },
};
const HOOKS = ["¿Cuál te engaña?", "¿Aciertas todas?", "La última es la más difícil", "¡Sin pausar!", "¿Cuántas seguidas?", "Contra el reloj", "¿Fallas alguna?", "Confía en tu primera respuesta"];
const creditEs = (c) => (c || "").replace(/^Photo:/, "Foto:").replace(/^Flag:/, "Bandera:").replace(/public domain/gi, "dominio público");

function write(theme, id, questions, guess = 5) {
  const t = T[theme], n = questions.length, short = id.includes("short"), no = Number(/(\d+)$/.exec(id)[1]);
  const ep = { id, channel: "The Guess Gallery", theme, format: short ? "short" : "long", lang: "es", series: t.series, title: t.title(n, guess), created: today, test_only: false, ...(guess !== 5 ? { guess } : {}),
    ui: { lang: "es", question: "Pregunta", didYouKnow: "¿Sabías que…?", unit: t.unit[0].toUpperCase() + t.unit.slice(1), seconds: `${guess} segundos por pregunta`, order: "de fácil a difícil", all: "Las", ranks: t.ranks,
      outroTitle: "¿Cuántas acertaste?", next: "Juega la próxima galería ▸", cta: "Deja tu puntaje en los comentarios", thumbSmall: "¿Las sabes todas?" },
    meta: { lang: "es", title: t.title(n, guess), shortTitle: `${t.short || t.series} en ${guess} segundos #${no} · ${HOOKS[(no - 1) % HOOKS.length]} #Shorts`,
      hook: `${t.hook(n)} Tienes ${guess} segundos por pregunta${short ? "" : ", y van de fácil a difícil"}. Pausa si necesitas más tiempo y cuéntanos tu puntaje en los comentarios.`,
      chapters: "Capítulos", intro: "Inicio", score: "Tu puntaje", block: n >= 100 ? 40 : n >= 60 ? 20 : 10, blocks: ["Fácil", "Medio", "Difícil", "Experto", "Leyenda"], unitChapter: "Preguntas",
      ...(theme === "vowels" ? {} : { creditsHead: "Créditos de las imágenes (reales y de uso libre; también se ven en pantalla)", creditsAll: "Lista completa con enlaces" }),
      channelLine: "The Guess Gallery: juegos de adivinar con banderas, países, animales, frutas y más.", subscribe: "Suscríbete para jugar la próxima galería", hashtags: `#quiz #trivia ${t.hash}`,
      tags: [...t.tags, "quiz en español", "trivia en español", "juego de adivinar"], playlist: `${t.short || t.series} (español)` },
    credits: [...new Set(questions.filter((q) => q.credit).map((q) => `${q.answer}: ${q.credit}${q.link ? ` (${q.link})` : ""}`))], questions };
  fs.writeFileSync(`data/episodes/${id}.json`, JSON.stringify(ep, null, 1) + "\n");
  console.log(`[spanish] ${id}: ${n} questions`);
}
function translate(id) {
  const ep = J(`data/episodes/${id}.json`), theme = ep.theme, cat = J(`data/questions/${theme}.json`).items, by = Object.fromEntries(cat.map((i) => [i.answer.en, i])), byId = Object.fromEntries(cat.map((i) => [i.id, i]));
  const name = (en) => theme === "flags" ? countryEs(need(by[en], en)) : need(S[theme][en], en)[0];
  const fact = (en, old) => theme !== "flags" ? S[theme][en][1] : S.flags[en] || (en === "Vatican City" ? "Junto con la de Suiza, es una de las dos únicas banderas cuadradas." : `Su capital es ${S.capitals[en] || need(/^Its capital is (.+)\.$/.exec(old)?.[1], `the fact of ${en}`)}.`);
  write(theme, `es-${id}`, ep.questions.map((q) => { const en = q.options[q.correct]; return { ...q, question: T[theme].q, options: q.options.map(name), answer: name(en), fact: fact(en, q.fact), credit: creditEs(q.credit), link: byId[q.id]?.source?.commons }; }), ep.guess);
}
// Seeded, so the same command always gives the same quiz.
let seed = 20261224; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function vowels() {
  const items = J("data/questions/countries.json").items, all = vowelItems(items).filter((i) => S.vowels[i.answer.en]).sort((a, b) => b.popularity - a.popularity), pool = vowelItems(items);
  const alike = (a, b) => (a[0] === b[0] ? 3 : 0) + (a.at(-1) === b.at(-1) ? 1 : 0) - Math.abs(a.length - b.length) / 2 + [...new Set(b)].filter((c) => a.includes(c)).length / 2;
  const ask = (i) => { const wrong = shuffle(pool.filter((p) => p.name !== i.name).sort((a, b) => alike(b.clue, i.clue) - alike(a.clue, i.clue)).slice(0, 6)).slice(0, 3), options = shuffle([i.name, ...wrong.map((p) => p.name)]);
    return { id: i.id.replace("country-", "vowels-"), theme: "vowels", question: T.vowels.q, fit: "contain", clue: i.clue, options, correct: options.indexOf(i.name), answer: i.name, fact: S.vowels[i.answer.en], credit: "", qa: "approved" }; };
  const easyFirst = (a) => a.sort((x, y) => y.popularity - x.popularity);
  write("vowels", "es-vowels-001", all.slice(0, 50).map(ask));
  const s = shuffle(all.slice(0, 24)); write("vowels", "es-vowels-short-001", easyFirst(s.slice(0, 6)).map(ask)); write("vowels", "es-vowels-short-002", easyFirst(s.slice(6, 12)).map(ask));
}
for (const a of process.argv.slice(2)) a === "vowels" ? vowels() : translate(a);
