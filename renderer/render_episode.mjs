// Render a trivia episode (data/episodes/<id>.json) to MP4.
// Each question is rendered as its own clip (in parallel), then the clips are concatenated and
// a synthesized SFX track (countdown ticks + reveal chime) is laid under them.
//
// Long videos get a branded intro (4 s) and outro (10 s, room for YouTube end-screen elements) from cards.html,
// plus thumb.jpg (1280×720). Shorts start straight on question 1 (no intro: the first second must hook).
//
// Usage: node renderer/render_episode.mjs <episode.json> [--format long|short|both] [--out out/<id>] [--no-cards] [--thumb-only]
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const episodePath = args.find((a) => !a.startsWith("--"));
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
if (!episodePath) {
  console.error("Usage: node renderer/render_episode.mjs <episode.json> [--format long|short|both] [--out dir]");
  process.exit(1);
}
const episode = JSON.parse(fs.readFileSync(episodePath, "utf8"));
const formats = { long: [1920, 1080], short: [1080, 1920] };
const wanted = (opt("format", "both") === "both" ? ["long", "short"] : [opt("format")]).filter((f) => formats[f]);
const outDir = path.resolve(opt("out", `out/${episode.id}`));
const fps = Number(process.env.RENDER_FPS || 25);
const WORKERS = Math.max(1, Number(process.env.RENDER_WORKERS || 3));
const N = episode.questions.length;
if (!N) throw new Error("episode has no questions");

function run(cmd, argv) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, argv, { stdio: ["ignore", "inherit", "inherit"] });
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}`))));
  });
}

// Serve the renderer folder over http so canvas reads of CORS images behave like in the browser preview.
const root = path.resolve(".");
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json" };
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/renderer`;
const templateUrl = `${base}/template.html?render=1`, cardsUrl = `${base}/cards.html?render=1`;
const cards = !args.includes("--no-cards");

// Render one clip: load a page, initScene(cfg), then one JPEG per frame piped into x264.
async function renderClip(browser, format, url, cfgFn, outFile, label, durationExpr) {
  const [width, height] = formats[format];
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error(`[page ${label}] ${e.message}`));
  try {
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(cfgFn.fn, cfgFn.arg);
    const duration = await page.evaluate(durationExpr);
    const frames = Math.round(duration * fps);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-vcodec", "mjpeg", "-r", String(fps), "-i", "-",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "faster", "-crf", "20", "-tune", "animation", "-an", outFile],
      { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((res, rej) => { ff.on("error", rej); ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))); });
    for (let f = 0; f < frames; f++) {
      await page.evaluate((t) => window.renderAtTime(t), f / fps);
      const buf = await page.screenshot({ type: "jpeg", quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    }
    ff.stdin.end();
    await done;
    return duration;
  } finally {
    await page.close();
  }
}

const cardFn = { fn: async ([kind, ep]) => window.initScene(await window.cardCfg(kind, ep)) };
const renderCard = (browser, kind, outFile) => renderClip(browser, "long", cardsUrl, { ...cardFn, arg: [kind, episode] }, outFile, kind,
  `window.CARD_DURATION["${kind}"]`);

async function renderThumb(browser, file) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  try {
    await page.goto(cardsUrl, { waitUntil: "networkidle" });
    await page.evaluate(cardFn.fn, ["thumb", episode]);
    const big = file.replace(/\.jpg$/, "-1920.png");
    await page.screenshot({ path: big });
    await run("ffmpeg", ["-y", "-loglevel", "error", "-i", big, "-vf", "scale=1280:720:flags=lanczos", "-q:v", "2", file]);
    fs.rmSync(big);
  } finally { await page.close(); }
}

function renderQuestion(browser, format, i, outFile) {
  const q = episode.questions[i];
  const cfg = { theme: q.theme || episode.theme, format, series: q.series || episode.series, ui: episode.ui || {}, guess: episode.guess, q: { ...q, n: i + 1, total: N } };
  return renderClip(browser, format, templateUrl, { fn: (c) => window.initScene(c), arg: cfg }, outFile, `q${i + 1}`, "window.SCENE_DURATION");
}

async function makeSfx(duration, file) {
  // One tick per second while guessing (higher pitch for the last two), then a two-tone chime at the reveal.
  const g = 0.5 + (episode.guess || 5);
  const expr = `0.3*sin(2*PI*if(gte(t,${g - 2}),1600,1200)*t)*exp(-60*mod(t-0.5,1))*between(t,0.5,${g - 0.01})` +
               `+0.35*(sin(2*PI*880*t)+0.6*sin(2*PI*1320*t))*exp(-4*(t-${g}))*gte(t,${g})`;
  await synth(expr, duration, file);
}
const synth = (expr, d, file) => run("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc='${expr}':s=48000:d=${d}`, "-ac", "2", file]);
// Intro: rising three-note arpeggio. Outro: soft four-note fanfare, then quiet under the end screen.
const note = (f, t0, k = 3) => `(sin(2*PI*${f}*t)+0.4*sin(2*PI*${2 * f}*t))*exp(-${k}*(t-${t0}))*gte(t,${t0})`;
const introSfx = (file) => synth("0.18*(" + [[523, 0.3], [659, 0.55], [784, 0.8], [1047, 1.05]].map(([f, t]) => note(f, t)).join("+") + ")", 4, file);
const outroSfx = (file) => synth("0.16*(" + [[784, 0.2], [988, 0.45], [1175, 0.7], [1568, 0.95, 1.5]].map(([f, t, k]) => note(f, t, k)).join("+") + ")", 10, file);

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
if (args.includes("--thumb-only")) { // just thumb.jpg, e.g. to set it later on an uploaded video
  try { await renderThumb(browser, path.join(outDir, "thumb.jpg")); console.log(`[render] thumb -> ${outDir}/thumb.jpg`); }
  finally { await browser.close(); server.close(); }
  process.exit(0);
}
try {
  for (const format of wanted) {
    const t0 = Date.now();
    const segDir = path.join(outDir, `segments-${format}`);
    fs.mkdirSync(segDir, { recursive: true });
    const segs = episode.questions.map((_, i) => path.join(segDir, `q${String(i + 1).padStart(3, "0")}.mp4`));
    let next = 0, duration = 9;
    await Promise.all(Array.from({ length: Math.min(WORKERS, N) }, async () => {
      while (next < N) { const i = next++; duration = await renderQuestion(browser, format, i, segs[i]); }
    }));
    const sfx = path.join(segDir, "sfx.wav");
    await makeSfx(duration, sfx);
    let video = segs, audio = segs.map(() => sfx);
    if (format === "long" && cards) {
      const [iv, ov, ia, oa] = ["intro.mp4", "outro.mp4", "intro.wav", "outro.wav"].map((n) => path.join(segDir, n));
      await Promise.all([renderCard(browser, "intro", iv), renderCard(browser, "outro", ov), introSfx(ia), outroSfx(oa),
                         renderThumb(browser, path.join(outDir, "thumb.jpg"))]);
      video = [iv, ...segs, ov]; audio = [ia, ...audio, oa];
    }
    const listOf = (name, files) => { const p = path.join(segDir, name); fs.writeFileSync(p, files.map((s) => `file '${s.replace(/\\/g, "/")}'`).join("\n")); return p; };
    const out = path.join(outDir, `${episode.id}-${format}.mp4`);
    await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listOf("video.txt", video),
      "-f", "concat", "-safe", "0", "-i", listOf("audio.txt", audio), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
      "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out]);
    console.log(`[render] ${format}: ${N} questions${video.length > N ? " + intro/outro" : ""} in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`);
  }
} finally {
  await browser.close();
  server.close();
}
