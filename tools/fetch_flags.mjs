// Downloads the approved flags as 960 px PNGs into out/flags/<iso>.png (Wikimedia Commons, licences in data/questions/flags.json).
// Usage: node tools/fetch_flags.mjs jp br ...   (files that are already there are kept)
import fs from "node:fs";
const items = JSON.parse(fs.readFileSync("data/questions/flags.json", "utf8")).items, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync("out/flags", { recursive: true });
let bad = 0;
for (const id of process.argv.slice(2)) {
  const file = `out/flags/${id}.png`, it = items.find((i) => i.id === `flag-${id}` && i.qa.status === "approved");
  if (!it) { console.log(`${id}: not an approved flag`); bad = 1; continue; }
  if (fs.existsSync(file)) continue;
  for (let n = 1; ; n++) {
    const r = await fetch(it.image.replace("/1920px-", "/960px-"), { headers: { "User-Agent": "trivia-quiz-factory/0.1 (video renderer)" } });
    if (r.ok) { fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); break; }
    if (n === 4) { console.log(`${id}: HTTP ${r.status}`); bad = 1; break; }
    await sleep(2000 * n);
  }
  await sleep(250);
}
process.exitCode = bad;
