// Build the New Year Shorts: a country silhouette plus a clue about how it welcomes the year (2 Shorts, each in EN and ES).
// Usage: node scripts/make_newyear.mjs   → data/episodes/[es-]newyear-short-NNN.json (not queued)
// Facts checked 2026-12-25 against Wikipedia and travel/folklore sources. Distractors avoid countries that share the tradition.
import fs from "node:fs";
import { countryEs } from "./lib/spanish.mjs";

const cat = Object.fromEntries(JSON.parse(fs.readFileSync("data/questions/countries.json", "utf8")).items.map((i) => [i.id.replace("country-", ""), i]));

// code, distractors, [question, fact] in English and Spanish
const SETS = [
  [
    ["jp", ["kr", "id", "vn"], ["Temple bells ring 108 times 🔔 Where?", "The bell ritual is called Joya no Kane."],
      ["Las campanas suenan 108 veces 🔔 ¿Dónde?", "El ritual de las campanas se llama Joya no Kane."]],
    ["es", ["fr", "it", "tr"], ["12 grapes at midnight 🍇 Which\u00a0country?", "One grape for each chime of the clock. It took off in 1909."],
      ["12 uvas a medianoche 🍇 ¿Qué\u00a0país?", "Una uva por campanada. Se hizo popular en 1909."]],
    ["br", ["ar", "pe", "bo"], ["Wear white, jump 7 waves 🌊 Which\u00a0country?", "Many people make a wish with each wave."],
      ["Ropa blanca y 7 olas 🌊 ¿Qué\u00a0país?", "Muchos piden un deseo con cada ola."]],
    ["gr", ["it", "hr", "tr"], ["A lucky coin hides in a cake 🪙 Where?", "The cake is called vasilopita. Find the coin and luck is yours."],
      ["Una moneda escondida en el pastel 🪙 ¿Dónde?", "Se llama vasilópita. Quien halla la moneda tiene suerte."]],
    ["ph", ["my", "jp", "id"], ["Polka dots and round fruit for luck ⚪ Where?", "Round shapes stand for coins and money."],
      ["Lunares y frutas redondas para la suerte ⚪ ¿Dónde?", "Las formas redondas representan monedas y dinero."]],
    ["ec", ["uy", "py", "bo"], ["Giant dolls burn at midnight 🔥 Which\u00a0country?", "The dolls are called años viejos: the old year goes up in flames."],
      ["Queman muñecos a medianoche 🔥 ¿Qué\u00a0país?", "Los llaman años viejos: el año que termina arde."]],
  ],
  [
    ["us", ["ca", "mx", "au"], ["A giant ball drops at midnight 🎇 Where?", "The first ball drop in Times Square was in 1907."],
      ["Una bola gigante baja a medianoche 🎇 ¿Dónde?", "La primera bola de Times Square bajó en 1907."]],
    ["it", ["es", "gr", "hr"], ["Lentils for good luck 🍀 Which\u00a0country?", "The round lentils stand for coins."],
      ["Lentejas para la buena suerte 🍀 ¿Qué\u00a0país?", "Las lentejas redondas representan monedas."]],
    ["de", ["pl", "fr", "cz"], ["The same comedy sketch every year 📺 Where?", "Dinner for One has been a New Year's Eve fixture since 1972."],
      ["El mismo sketch en la tele cada año 📺 ¿Dónde?", "Dinner for One es un clásico de fin de año desde 1972."]],
    ["th", ["vn", "my", "id"], ["New Year in April, with water fights 💦 Where?", "The festival is called Songkran and starts on April 13."],
      ["Año Nuevo en abril, con guerra de agua 💦 ¿Dónde?", "La fiesta se llama Songkran y empieza el 13 de abril."]],
    ["co", ["uy", "py", "gy"], ["A walk with a suitcase at midnight 🧳 Where?", "It is said to bring a year full of travel."],
      ["Una vuelta con la valija a medianoche 🧳 ¿Dónde?", "Dicen que trae un año lleno de viajes."]],
    ["et", ["ke", "eg", "sd"], ["New Year is in September 🌼 Which\u00a0country?", "Its calendar has 13 months."],
      ["El Año Nuevo es en septiembre 🌼 ¿Qué\u00a0país?", "Su calendario tiene 13 meses."]],
  ],
];

const UI = {
  en: { lang: "en", question: "Question", didYouKnow: "Did you know?", unit: "Countries" },
  es: { lang: "es", question: "Pregunta", didYouKnow: "¿Sabías que…?", unit: "Países" },
};
const META = {
  en: { series: "New Year Quiz", title: "Guess the Country by Its New Year Tradition | 6 Countries", playlist: "New Year Quiz",
    short: ["Guess the Country by Its New Year Tradition 🎆 Can You Get All 6? #Shorts", "New Year Around the World 🎆 Guess the Country in 5 Seconds #Shorts"],
    hook: "How does the world welcome the New Year? Guess 6 countries from their shape and one tradition. You have 5 seconds for each one. Pause if you need more time, and tell us your score in the comments!",
    creditsHead: "Image credits (also shown on screen)", creditsAll: "Full list with links",
    channelLine: "The Guess Gallery: picture quizzes about flags, countries, animals, fruits and more.", subscribe: "Subscribe for a new gallery",
    hashtags: "#newyear #quiz #geographyquiz",
    tags: ["new year quiz", "new year traditions", "new years eve trivia", "new year around the world", "guess the country", "country shape quiz", "geography quiz", "5 second quiz", "quiz shorts"] },
  es: { series: "Quiz de Año Nuevo", title: "Adivina el país por su tradición de Año Nuevo | 6 países", playlist: "Quiz de Año Nuevo (español)",
    short: ["Adivina el país por su tradición de Año Nuevo 🎆 ¿Las sabes todas? #Shorts", "Año Nuevo en el mundo 🎆 Adivina el país en 5 segundos #Shorts"],
    hook: "¿Cómo recibe el mundo el Año Nuevo? Adivina 6 países por su forma y una tradición. Tienes 5 segundos por pregunta. Pausa si necesitas más tiempo y cuéntanos tu puntaje en los comentarios.",
    creditsHead: "Créditos de las imágenes (también se ven en pantalla)", creditsAll: "Lista completa con enlaces",
    channelLine: "The Guess Gallery: juegos de adivinar con banderas, países, animales, frutas y más.", subscribe: "Suscríbete para jugar la próxima galería",
    hashtags: "#añonuevo #quiz #geografia",
    tags: ["quiz de año nuevo", "tradiciones de año nuevo", "fin de año", "año nuevo en el mundo", "adivina el país", "quiz de países", "quiz de geografía", "quiz en español", "trivia en español"] },
};
const CREDIT = { en: "Map data: Natural Earth · public domain", es: "Mapa: Natural Earth · dominio público" };
// The catalog map of the US has no neighbours drawn (it crosses the 180° line), so its reveal shows the shape in colour.
const POS = [[2, 0, 3, 1, 0, 2], [1, 3, 0, 2, 3, 1]]; // position of the right answer, spread over A-D

for (const [s, set] of SETS.entries()) for (const lang of ["en", "es"]) {
  const { short, ...m } = META[lang], n = s + 1;
  const name = (c) => { if (!cat[c]) throw new Error(`no country ${c}`); return lang === "es" ? countryEs(cat[c]) : cat[c].answer.en; };
  const questions = set.map(([c, others, en, es], i) => {
    const [question, fact] = lang === "es" ? es : en, options = others.map(name);
    options.splice(POS[s][i], 0, name(c));
    return { id: `newyear-${c}`, theme: "newyear", question, image: c === "us" ? "/assets/newyear/us.svg" : cat[c].image, fit: "contain", sil: cat[c].sil, options, correct: POS[s][i],
             answer: name(c), fact, credit: CREDIT[lang], qa: "approved" };
  });
  const id = `${lang === "es" ? "es-" : ""}newyear-short-${String(n).padStart(3, "0")}`;
  const ep = { id, channel: "The Guess Gallery", theme: "newyear", format: "short", lang, series: m.series, title: m.title, created: "2026-12-25", test_only: false,
    ui: UI[lang], meta: { ...m, lang, shortTitle: short[s] }, credits: questions.map((q) => `${q.answer}: ${q.credit}`), questions };
  fs.writeFileSync(`data/episodes/${id}.json`, JSON.stringify(ep, null, 1) + "\n");
  console.log(id, "|", ep.meta.shortTitle, ep.meta.shortTitle.length, "|", questions.map((q) => q.options.join("/")).join(" ; "));
}
