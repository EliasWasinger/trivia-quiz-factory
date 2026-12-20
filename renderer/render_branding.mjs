// Renders the channel art from renderer/branding.html into out/branding/:
// banner.png (2560x1440), avatar.png (800x800, uploaded by hand in Studio), watermark.png (150x150).
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const TYPES = { ".html": "text/html", ".svg": "image/svg+xml", ".js": "text/javascript", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/renderer/branding.html`;
const out = path.join(ROOT, "out", "branding");
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [what, w, h] of [["banner", 2560, 1440], ["avatar", 800, 800], ["watermark", 150, 150]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${base}?what=${what}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, `${what}.png`), omitBackground: what === "watermark" });
  console.log(`[branding] ${what}.png`);
  await page.close();
}
await browser.close();
server.close();
