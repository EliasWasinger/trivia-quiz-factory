// YouTube metadata for an episode: title, description (chapters, score ladder, image credits), tags.
// Full credits (with a link per image) are written to credits/<id>.md in the repo and linked from the
// description, because 50 attributions do not fit in YouTube's 5,000-character limit.
import fs from "node:fs";

export const CHANNEL = "The Guess Gallery";
export const HANDLE = "@TheGuessGallery";
const REPO = "https://github.com/EliasWasinger/trivia-quiz-factory";
const INTRO = 4, qLen = (ep) => 4 + (ep.guess || 5); // seconds; must match cards.html / template.html

const UNIT = { flags: "flags", countries: "countries", food: "dishes", celebs: "stars", brands: "logos", states: "states", capitals: "capitals", animals: "animals", fruits: "fruits", vowels: "countries" };
const RANKS = {
  flags: ["Tourist", "Traveler", "Diplomat", "Ambassador"], countries: ["Tourist", "Navigator", "Cartographer", "Geography genius"],
  food: ["Snacker", "Foodie", "Chef", "Master chef"], celebs: ["Fan", "Film buff", "Critic", "Hollywood legend"],
  brands: ["Shopper", "Trend spotter", "Marketer", "Brand guru"],
  states: ["Tourist", "Road tripper", "Local", "All-American expert"], capitals: ["Tourist", "Globetrotter", "Diplomat", "Capital master"],
  animals: ["Visitor", "Explorer", "Ranger", "Zoologist"], fruits: ["Snacker", "Shopper", "Gardener", "Fruit master"],
  vowels: ["Tourist", "Word fan", "Codebreaker", "Geography genius"],
};
const HOOK = {
  flags: (n) => n >= 190 ? `Can you name ${n} flags of the world, almost every country there is?` : `Can you name these ${n} world flags?`,
  countries: (n) => `Can you recognise ${n} countries from their shape alone?`,
  food: (n) => `Can you guess which country ${n} famous dishes come from?`,
  celebs: (n, era) => `Can you name ${n} ${era ? era + " " : ""}stars from their silhouette?`,
  brands: (n, era) => `Can you name ${n} ${era ? era + " " : ""}brands from their logo alone?`,
  states: (n) => `Can you name ${n} US states from their shape alone?`,
  capitals: (n) => `Can you name ${n} world capitals from a dot on the map?`,
  animals: (n) => `Can you name ${n} animals from a photo, from the lion to the ones almost nobody knows?`,
  fruits: (n) => `Can you name ${n} fruits, from the kitchen table to the tropics?`,
  vowels: (n) => `The vowels are gone! Can you still read these ${n} countries?`,
};
// Short titles: a challenge and a number per episode, so no two Shorts of a series share a title.
const SHORT_HOOKS = ["Which One Tricks You?", "Can You Get All 6?", "The Last One Is the Hardest", "No Pausing!", "How Many in a Row?",
  "Beat the Clock", "Will You Miss One?", "Trust Your First Guess"];
const shortTitle = (ep, base, n, tag) => {
  const no = Number(/(\d+)$/.exec(ep.id)?.[1] || 1);
  const hook = SHORT_HOOKS[(no - 1) % SHORT_HOOKS.length].replace("All 6", `All ${n}`);
  return `${ep.theme === "vowels" ? "Guess the " : ""}${base} in ${ep.guess || 5} Seconds${tag ? " · " + tag : ""} #${no} · ${hook} #Shorts`;
};
const TAGS = {
  flags: ["guess the flag", "flag quiz", "flags of the world", "world flags quiz", "geography quiz", "country flags"],
  countries: ["guess the country", "country shape quiz", "geography quiz", "map quiz", "countries of the world"],
  food: ["guess the food", "food quiz", "guess the country by food", "world cuisine quiz", "national dishes"],
  celebs: ["guess the celebrity", "celebrity quiz", "guess the star", "silhouette quiz", "old hollywood quiz"],
  brands: ["guess the logo", "logo quiz", "brand quiz", "guess the brand", "retro logos"],
  states: ["guess the state", "us states quiz", "50 states quiz", "state shapes quiz", "usa geography quiz"],
  capitals: ["capital cities quiz", "world capitals quiz", "guess the capital", "geography quiz", "map quiz"],
  animals: ["guess the animal", "animal quiz", "animals quiz", "guess the animal in 3 seconds", "wildlife quiz"],
  fruits: ["guess the fruit", "fruit quiz", "exotic fruits", "fruits quiz", "food quiz"],
  vowels: ["guess the country", "country without vowels", "missing vowels quiz", "geography quiz", "word quiz"],
};
const HASH = { flags: "#guesstheflag", countries: "#geographyquiz", food: "#foodquiz", celebs: "#celebrityquiz", brands: "#logoquiz", states: "#usstates", capitals: "#capitalcities", animals: "#animalquiz", fruits: "#fruitquiz", vowels: "#geographyquiz" };

const ts = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const loadCatalog = (theme) => {
  const f = `data/questions/${theme}.json`;
  return fs.existsSync(f) ? Object.fromEntries(JSON.parse(fs.readFileSync(f, "utf8")).items.map((i) => [i.id, i])) : {};
};

export function credits(ep) {
  const cat = loadCatalog(ep.theme);
  return ep.questions.map((q, i) => {
    const it = cat[q.id] || {};
    const free = /public domain|cc0|^pd/i.test(it.license || q.credit || "");
    return { n: i + 1, answer: (!ep.lang && it.answer && it.answer.en) || q.answer, credit: q.credit, license: it.license || "",
             link: (it.source && it.source.commons) || q.link || "", attribution: !free && !!q.credit };
  });
}

export function creditsMarkdown(ep) {
  const rows = credits(ep).filter((c) => c.credit).map((c) => `| ${c.n} | ${c.answer} | ${c.credit.replace(/\|/g, "/")} | ${c.link ? `[source](${c.link})` : ""} |`);
  return `# Image credits: ${ep.title}\n\nVideo by ${CHANNEL}. Every image is real and freely licensed; the credit is also shown on screen.\n` +
    (ep.theme === "brands" ? "\nLogos are trademarks of their owners, shown only to identify them in a quiz. No affiliation or endorsement.\n" : "") +
    `\n| # | Answer | Credit · licence | Source |\n|---|---|---|---|\n${rows.join("\n")}\n`;
}

export function buildMetadata(ep) {
  if (ep.ready) return ep.ready; // written by hand with the video
  if (ep.meta) return localMetadata(ep);
  const Q = qLen(ep), n = ep.questions.length, theme = ep.theme, short = ep.format === "short";
  const era = ep.level || ep.region ? "" : (ep.series.split(" · ")[1] || "").trim();
  const tag = (ep.series.split(" · ").slice(1).join(" · ") || "").trim(); // level / region / era label
  const base = ep.series.split(" · ")[0];
  const title = (short ? shortTitle(ep, base, n, tag) : ep.title).slice(0, 100);
  const LV = ["easy", "medium", "hard", "expert"];
  const hook = ep.level || ep.region
    ? `Can you name these ${n} ${UNIT[theme]}${ep.region ? " of " + ep.region : ""}?${ep.level ? ` This is the ${ep.level} level (${LV.indexOf(ep.level) + 1} of 4).` : ""}`
    : HOOK[theme](n, era);

  const lines = [];
  lines.push(`${hook} You have ${ep.guess || 5} seconds for each one${short ? "" : ", and the questions go from easy to hard"}. ` +
             `Pause if you need more time, and tell us your score in the comments!`);
  if (!short) {
    const blocks = n >= 100 ? 40 : n >= 60 ? 20 : n >= 20 ? 10 : n;
    const levels = ["Easy", "Medium", "Hard", "Expert", "Legend"];
    lines.push("", "⏱ Chapters", "0:00 Intro");
    for (let s = 0, b = 0; s < n; s += blocks, b++) {
      const e = Math.min(n, s + blocks);
      lines.push(`${ts(INTRO + s * Q)} Questions ${s + 1}–${e}${blocks < n && !ep.level ? ` · ${levels[Math.min(b, levels.length - 1)]}` : ""}`);
    }
    lines.push(`${ts(INTRO + n * Q)} Your score`);
    const cut = [0, Math.round(0.4 * n), Math.round(0.7 * n), n - 1], r = RANKS[theme];
    lines.push("", `🏆 ${r.map((name, i) => `${i === 3 ? `All ${n}` : `${cut[i] + (i ? 1 : 0)}–${cut[i + 1]}`} ${name}`).join(" · ")}`);
  }

  // Credits: name the ones that need attribution, summarise public-domain ones, link the full list.
  const cr = credits(ep), file = `${REPO}/blob/main/credits/${ep.id}.md`;
  const head = theme === "vowels" ? [] : ["", "📸 Image credits (real, freely licensed images; also shown on screen)"];
  const tail = [];
  const pd = cr.filter((c) => !c.attribution).length;
  if (pd && theme !== "vowels") tail.push(["countries", "states", "capitals"].includes(theme) ? `${pd === n ? "All" : "Other"} maps: Natural Earth (public domain)${theme === "capitals" ? "; city coordinates: Wikidata (CC0)" : ""}.`
                     : `${pd === n ? "All" : "Other"} images: public domain (Wikimedia Commons).`);
  if (theme !== "vowels") tail.push(`Full list with links: ${file}`);
  if (theme === "brands") tail.push("Logos are trademarks of their owners, shown only to identify them in a quiz. No affiliation or endorsement.");
  const outro = ["", `${CHANNEL}: picture quizzes about flags, countries, animals, fruits and more.`,
                 `Subscribe for a new gallery: https://www.youtube.com/${HANDLE}?sub_confirmation=1`, "",
                 `#quiz #trivia ${HASH[theme]}`];
  let attr = cr.filter((c) => c.attribution).map((c) => `• ${c.answer}: ${c.credit.replace(/ · Wikimedia Commons$/, "")}`);
  const size = (a) => [...lines, ...head, ...a, ...tail, ...outro].join("\n").length;
  while (attr.length && size(attr) > 4900) attr = attr.slice(0, -1); // the full list is always in the linked file
  const description = [...lines, ...head, ...attr, ...tail, ...outro].join("\n");

  const tags = [];
  let len = 0;
  for (const t of [...TAGS[theme], ...(era ? [`${era} quiz`, `${base.toLowerCase()} ${era}`] : []), "quiz", "trivia", "picture quiz",
                   "guessing game", "5 second quiz", short ? "quiz shorts" : "trivia quiz", CHANNEL.toLowerCase()]) {
    const cost = t.length + (t.includes(" ") ? 2 : 0) + 1;
    if (!tags.includes(t) && len + cost <= 490) { tags.push(t); len += cost; }
  }
  return { title, description, tags, categoryId: "24", defaultLanguage: "en", playlist: `${base}${era ? " · " + era : ""}${short ? " · Shorts" : ""}` };
}

// Episodes that carry their own localized strings (ep.meta, ep.ui), e.g. the Christmas quizzes.
function localMetadata(ep) {
  const Q = qLen(ep), m = ep.meta, ui = ep.ui || {}, n = ep.questions.length, short = ep.format === "short";
  const lines = [m.hook, ""];
  if (!short) {
    lines.push(`⏱ ${m.chapters}`, `0:00 ${m.intro}`);
    const b = m.block || 6;
    for (let s = 0; s < n; s += b) lines.push(`${ts(INTRO + s * Q)} ${m.unitChapter || ui.unit} ${s + 1}–${Math.min(n, s + b)}${m.blocks ? " · " + m.blocks[Math.min(s / b, m.blocks.length - 1)] : ""}`);
    lines.push(`${ts(INTRO + n * Q)} ${m.score}`);
    const cut = [0, Math.round(0.4 * n), Math.round(0.7 * n), n - 1];
    lines.push("", `🏆 ${ui.ranks.map((name, i) => `${i === 3 ? `${ui.all} ${n}` : `${cut[i] + (i ? 1 : 0)}–${cut[i + 1]}`} ${name}`).join(" · ")}`);
  }
  const cr = credits(ep).filter((c) => c.credit), file = `${REPO}/blob/main/credits/${ep.id}.md`;
  const head = m.creditsHead ? ["", `📸 ${m.creditsHead}`] : [], tail = m.creditsHead ? [`${m.creditsAll}: ${file}`] : [];
  const outro = ["", m.channelLine, `${m.subscribe}: https://www.youtube.com/${HANDLE}?sub_confirmation=1`, "", m.hashtags];
  let attr = cr.filter((c) => c.attribution).map((c) => `• ${c.answer}: ${c.credit.replace(/ · Wikimedia Commons$/, "")}`);
  const size = (a) => [...lines, ...head, ...a, ...tail, ...outro].join("\n").length;
  while (attr.length && size(attr) > 4900) attr = attr.slice(0, -1);
  const tags = []; let len = 0;
  for (const t of [...m.tags, CHANNEL.toLowerCase()]) {
    const cost = t.length + (t.includes(" ") ? 2 : 0) + 1;
    if (!tags.includes(t) && len + cost <= 490) { tags.push(t); len += cost; }
  }
  return { title: (short ? m.shortTitle : m.title).slice(0, 100), description: [...lines, ...head, ...attr, ...tail, ...outro].join("\n"),
           tags, categoryId: "24", defaultLanguage: m.lang, playlist: m.playlist + (short ? " · Shorts" : "") };
}
