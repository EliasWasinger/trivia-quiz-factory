// Apply human review decisions to a catalog.
// Usage: node scripts/apply_review.mjs <theme> <decisions.json>
// decisions.json: { "<item id>": "approved" | "rejected", ... } (exported from renderer/review.html)
import fs from "node:fs";

const [theme, file] = process.argv.slice(2);
if (!theme || !file) { console.error("Usage: node scripts/apply_review.mjs <theme> <decisions.json>"); process.exit(1); }
const path = `data/questions/${theme}.json`;
const cat = JSON.parse(fs.readFileSync(path, "utf8"));
const dec = JSON.parse(fs.readFileSync(file, "utf8"));
const date = new Date().toISOString().slice(0, 10);
let n = 0;
for (const it of cat.items) {
  const v = dec[it.id];
  if (v !== "approved" && v !== "rejected") continue;
  it.qa = { status: v, by: "human", date, notes: it.qa.notes };
  n++;
}
fs.writeFileSync(path, JSON.stringify(cat, null, 1) + "\n");
console.log(`[review] ${theme}: ${n} decisions applied`);
