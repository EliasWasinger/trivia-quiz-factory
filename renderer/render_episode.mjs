// Render a trivia episode (data/episodes/<id>.json) to MP4.
// Each question is rendered as its own clip (in parallel), then the clips are concatenated and
// a synthesized SFX track (countdown ticks + reveal chime) is laid under them.
//
// Usage: node renderer/render_episode.mjs <episode.json> [--format long|short|both] [--out out/<id>]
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
const templateUrl = `http://127.0.0.1:${server.address().port}/renderer/template.html?render=1`;

async function renderQuestion(browser, format, i, outFile) {
  const [width, height] = formats[format];
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error(`[page q${i + 1}] ${e.message}`));
  try {
    await page.goto(templateUrl, { waitUntil: "networkidle" });
    const q = episode.questions[i];
    const cfg = { theme: q.theme || episode.theme, format, series: q.series || episode.series,
                  q: { ...q, n: i + 1, total: N } };
    await page.evaluate((c) => window.initScene(c), cfg);
    const duration = await page.evaluate(() => window.SCENE_DURATION);
    const frames = Math.round(duration * fps);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-vcodec", "mjpeg", "-r", String(fps), "-i", "-",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "faster", "-crf", "20", "-tune", "animation", "-an", outFile],
      { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((res, rej) => { ff.on("error", rej); ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg ${c}`)))); });
    for (let f = 0; f < frames; f++) {
      await page.evaluate((t) => window.renderAtTime(t), f / fps);
      const buf = await page.screenshot({ type: "jpeg", quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (format === "long" && i === 0 && f === Math.round(3 * fps)) fs.writeFileSync(path.join(outDir, "thumb.jpg"), buf);
    }
    ff.stdin.end();
    await done;
    return duration;
  } finally {
    await page.close();
  }
}

async function makeSfx(duration, file) {
  // Countdown ticks at 0.5–4.5 s (higher pitch for the last two), then a two-tone chime at the reveal (5.5 s).
  const expr = "0.3*sin(2*PI*if(gte(t,3.5),1600,1200)*t)*exp(-60*mod(t-0.5,1))*between(t,0.5,5.49)" +
               "+0.35*(sin(2*PI*880*t)+0.6*sin(2*PI*1320*t))*exp(-4*(t-5.5))*gte(t,5.5)";
  await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `aevalsrc='${expr}':s=48000:d=${duration}`, "-ac", "2", file]);
}

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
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
    const list = path.join(segDir, "list.txt");
    fs.writeFileSync(list, segs.map((s) => `file '${s.replace(/\\/g, "/")}'`).join("\n"));
    const sfx = path.join(segDir, "sfx.wav");
    await makeSfx(duration, sfx);
    const out = path.join(outDir, `${episode.id}-${format}.mp4`);
    await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list,
      "-stream_loop", String(N - 1), "-i", sfx, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
      "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out]);
    console.log(`[render] ${format}: ${N} questions, ${(N * duration).toFixed(0)} s of video in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`);
  }
} finally {
  await browser.close();
  server.close();
}
