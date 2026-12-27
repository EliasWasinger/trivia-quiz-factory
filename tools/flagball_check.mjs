// Checks the finished flag Shorts in Chrome: size, length, frozen or missing frames, sound level. Saves a sheet per video.
// It also plays each video once and lists every hole of more than 0.1 s between frames.
// Usage: node tools/flagball_check.mjs [folder]
import fs from "node:fs"; import path from "node:path"; import { execSync } from "node:child_process"; import { createRequire } from "node:module";
const dir = process.argv[2] || "out/flagballs", { chromium } = createRequire(path.join(execSync("npm root -g").toString().trim(), "@playwright/cli/package.json"))("playwright-core");
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] }); let bad = 0;
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".mp4"));
const one = async (f) => {
  const p = await b.newPage(); await p.route("http://v/**", (r) => (r.request().url().endsWith(".mp4") ? r.fulfill({ body: fs.readFileSync(path.join(dir, f)), contentType: "video/mp4" }) : r.fulfill({ body: "<p>", contentType: "text/html" }))); await p.goto("http://v/");
  const r = await p.evaluate(async () => {
    const blob = await (await fetch("/a.mp4")).blob(), v = document.createElement("video"); v.muted = true; v.src = URL.createObjectURL(blob); await new Promise((q, e) => { v.onloadeddata = q; v.onerror = () => e(Error("cannot be played")); });
    if (!isFinite(v.duration)) { v.currentTime = 1e5; await new Promise((q) => (v.onseeked = q)); }
    const d = v.duration, n = 24, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = 8 * 180; c.height = 3 * 320; let last = null, still = [], dark = 0;
    for (let i = 0; i < n; i++) { await new Promise((q) => { v.requestVideoFrameCallback(q); v.currentTime = Math.min(d - .05, (i + .5) * d / n); }); const X = (i % 8) * 180, Y = Math.floor(i / 8) * 320; g.drawImage(v, X, Y, 180, 320); const a = g.getImageData(X, Y, 180, 320).data; let s = 0, m = 0; for (let k = 0; k < a.length; k += 4) { m += a[k + 1]; if (last) s += Math.abs(a[k + 1] - last[k + 1]); } if (last && s / 57600 < .05) still.push(+v.currentTime.toFixed(1)); if (m / 57600 < 3) dark++; last = a; }
    const T = [], cb = (_, m) => { T.push(m.mediaTime); v.requestVideoFrameCallback(cb); }; v.currentTime = 0; await new Promise((q) => (v.onseeked = q)); v.requestVideoFrameCallback(cb); await v.play(); await new Promise((q) => (v.onended = q)); const holes = []; for (let i = 1; i < T.length; i++) if (T[i] - T[i - 1] > .1) holes.push([+T[i - 1].toFixed(2), +T[i].toFixed(2)]);
    const A = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(await blob.arrayBuffer()), x = A.getChannelData(0); let pk = 0, sq = 0, quiet = 0; for (let i = 0; i < x.length; i++) { pk = Math.max(pk, Math.abs(x[i])); sq += x[i] * x[i]; }
    for (let i = 0; i + 24000 < x.length; i += 24000) { let q = 0; for (let j = 0; j < 24000; j++) q += x[i + j] ** 2; if (Math.sqrt(q / 24000) < .004) quiet++; }
    return { w: v.videoWidth, h: v.videoHeight, sec: +d.toFixed(2), audioSec: +A.duration.toFixed(2), frozen: still, played: T.length, holes, black: dark, peak: +pk.toFixed(2), rmsDb: +(10 * Math.log10(sq / x.length)).toFixed(1), quietHalfSeconds: quiet, sheet: c.toDataURL("image/jpeg", .85) };
  });
  fs.writeFileSync(path.join(dir, f.replace(".mp4", "-check.jpg")), Buffer.from(r.sheet.split(",")[1], "base64")); delete r.sheet;
  const ok = r.w === 1080 && r.h === 1920 && r.sec > 10 && r.sec < 30 && Math.abs(r.sec - r.audioSec) < .4 && !r.holes.length && !r.black && r.peak < 1 && r.rmsDb > -22 && r.quietHalfSeconds < 3; if (!ok) bad = 1; console.log(ok ? "PASS" : "FAIL", f, JSON.stringify(r)); await p.close();
};
await Promise.all([0, 1, 2, 3].map(async () => { while (files.length) await one(files.shift()); }));
await b.close(); process.exitCode = bad;
