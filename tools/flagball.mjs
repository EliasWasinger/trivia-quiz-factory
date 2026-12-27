// Flag character Shorts on a PC with Chrome. Usage: node tools/flagball.mjs stills|video <scene|all> [en|es|both] [t1,t2,...]
// Output: out/flagballs/<scene>-<lang>.mp4 or .png. Flags come from tools/fetch_flags.mjs.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { execSync } from "node:child_process"; import { createRequire } from "node:module";
const [mode = "stills", which = "all", lg = "both", times] = process.argv.slice(2), root = path.resolve("."), dir = "out/flagballs"; fs.mkdirSync(dir, { recursive: true });
const { chromium } = createRequire(path.join(execSync("npm root -g").toString().trim(), "@playwright/cli/package.json"))("playwright-core");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png" };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(root, p);
  if (q.method === "POST") return q.pipe(fs.createWriteStream(path.join(dir, path.basename(p)))).on("finish", () => r.end("ok"));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); }).listen(0, "127.0.0.1");
await new Promise((r) => srv.once("listening", r));
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
const scenes = which === "all" ? fs.readdirSync("renderer/flagscenes").map((f) => f.slice(0, -3)) : [which];
try { for (const s of scenes) for (const l of lg === "both" ? ["en", "es"] : [lg]) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); let err = null; p.on("pageerror", (e) => { err = e; }); p.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && console.log("[page]", m.text()));
  await p.goto(`http://127.0.0.1:${srv.address().port}/renderer/flagballs.html?scene=${s}&lang=${l}`); await p.waitForFunction(() => window.ready, null, { timeout: 40000 }).catch(() => { throw err || Error("not ready"); });
  const f = `${s}-${l}`, i = await p.evaluate(() => ({ total, beats, facts }));
  if (mode === "video") console.log(f, JSON.stringify(await p.evaluate((n) => record(n), f + ".mp4")), i.facts ? JSON.stringify(i.facts) : "");
  else { await p.evaluate(([t, n]) => sheet(t, n), [times ? times.split(",").map(Number) : i.beats, f + ".png"]); console.log(f, i.total, i.facts ? JSON.stringify(i.facts) : ""); }
  if (err) throw err; await p.close();
} } finally { await b.close(); srv.close(); }
