// Publishing queue for The Guess Gallery (data/upload_queue.json).
//   node scripts/publish.mjs add <data/episodes/x.json> [long|short]   queue an episode
//   node scripts/publish.mjs next [--dry-run] [--render]               publish the next items (pace in settings)
//   node scripts/publish.mjs status [--write]                           print the queue [and refresh docs/status.json]
//   node scripts/publish.mjs thumbs                                     set thumbnails that failed earlier
//   node scripts/publish.mjs publicize                                  make every private uploaded video public (owner OK only)
//   node scripts/publish.mjs due                                        "true" when a scheduled slot has something to publish
//   node scripts/publish.mjs refill                                     generate episodes when the queue runs low
// Every "next" run also writes docs/status.json (read by the shared daily report).
// "next" renders the episode (with --render), writes credits/<id>.md, builds the metadata and uploads the video,
// its thumbnail and playlist entry. Uploads are PRIVATE unless YOUTUBE_PRIVACY says otherwise. A video id is
// saved right after upload, so a re-run finishes that video instead of uploading a duplicate.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { buildMetadata, creditsMarkdown } from "./lib/metadata.mjs";
import { freeSlots, liveAt, findLost, checkVideos } from "./lib/keeper.mjs";
import { API, call, hasCredentials, uploadVideo, setThumbnail, addToPlaylist, ensurePlaylist, setVideoPrivacy, bestEffort } from "./lib/youtube.mjs";

const QUEUE = "data/upload_queue.json";
const [cmd, ...rest] = process.argv.slice(2);
const dry = rest.includes("--dry-run") || process.env.DRY_RUN === "true";
const load = () => fs.existsSync(QUEUE) ? JSON.parse(fs.readFileSync(QUEUE, "utf8"))
  : { settings: { long_per_run: 1, short_per_run: 1 }, pending: [], uploaded: [] };
const save = (q) => fs.writeFileSync(QUEUE, JSON.stringify(q, null, 1) + "\n");
const report = [];

// Walk the recipe plans in settings (long_plan / short_plan: {theme, level?, region?, era?}) so consecutive days
// differ and difficulty climbs; a recipe without enough approved items is skipped. Falls back to settings.themes.
// settings.boost = { until: "YYYY-MM-DD", long_per_run, short_per_run } raises the pace for a season (e.g. Christmas).
function perRun(s, fmt) {
  const b = s.boost, today = new Date().toISOString().slice(0, 10);
  return b && today <= b.until && b[`${fmt}_per_run`] != null ? b[`${fmt}_per_run`] : s[`${fmt}_per_run`] ?? 1;
}
// Scheduled runs (SLOT=true) upload ahead: every free release time (settings.slots, UTC) of the next settings.hours_ahead
// hours gets a video, private until YouTube releases it. One good run a day is enough, however late GitHub starts it.
const room = (q) => Math.max(0, q.settings.max_uploads_24h - [...q.uploaded, ...q.pending].filter((x) => Date.now() - (Date.parse(x.uploaded_at) || 0) < 864e5).length);
const freeFor = (q, fmt) => freeSlots(q.settings.slots[fmt], [...q.uploaded, ...q.pending].filter((x) => x.format === fmt).map((x) => x.publish_at), q.settings.hours_ahead).slice(0, room(q));
// Finished videos (ep.video, e.g. the animated flags) are not rendered here: they come from a draft release and must be the approved file.
function fetchReady(ep, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const r = spawnSync("gh", ["release", "download", ep.video.release, "-p", ep.video.file, "-O", file, "--clobber"], { stdio: "inherit" });
  if (r.status === 0 && createHash("sha256").update(fs.readFileSync(file)).digest("hex") === ep.video.sha256) return 0;
  console.error(`${ep.id}: the finished video could not be fetched or is not the approved file`); fs.rmSync(file, { force: true });
  return 1;
}
// Items that failed less come first, so a broken one never blocks the queue; after 3 failures it waits for a person.
const usable = (q, fmt) => q.pending.filter((x) => x.format === fmt && (x.fails || 0) < 3).sort((a, b) => (a.fails || 0) - (b.fails || 0));
// Looks at the uploaded videos on YouTube: broken ones go back to the queue, late ones are released, the rest is noted.
async function check(q) {
  q.problems = [];
  for (const { item: i, act, why } of await checkVideos(q.uploaded)) {
    if (act === "early") { console.log(`${i.title}: ${why}; its release time ${i.publish_at} is free again`); i.publish_at = new Date().toISOString(); continue; }
    const again = act === "again" && (i.redo || 0) < 2;
    if (again) {
      q.uploaded.splice(q.uploaded.indexOf(i), 1);
      q.pending.unshift({ episode: i.episode, format: i.format, added: i.added, auto: i.auto, redo: (i.redo || 0) + 1, old_ids: [...(i.old_ids || []), i.video_id] });
    }
    if (act === "release") await setVideoPrivacy(i.video_id, "public");
    q.problems.push(`${i.title}: ${why}${again ? "; failed video, uploading it again" : act === "release" ? "; made public now" : " (missing action: check it in YouTube Studio)"}`);
  }
  save(q);
  console.log(q.problems.join("\n") || "every uploaded video is fine");
}
function refill() {
  const q = load(), s = q.settings, made = [];
  for (const fmt of ["long", "short"]) {
    const want = Math.max(perRun(s, fmt), freeFor(q, fmt).length), n = fmt === "long" ? s.long_questions || 40 : s.short_questions || 6;
    const plan = s[`${fmt}_plan`] || (s.themes || ["flags", "countries"]).map((theme) => ({ theme }));
    const key = `${fmt}_plan_next`;
    let have = usable(q, fmt).length;
    for (let tries = 0; have < want && tries < plan.length; tries++) {
      const rec = plan[(s[key] || 0) % plan.length];
      s[key] = ((s[key] || 0) + 1) % plan.length;
      const argv = ["scripts/make_episodes.mjs", "--theme", rec.theme, "--questions", String(rec.questions || n)];
      for (const k of ["level", "region", "era"]) if (rec[k]) argv.push(`--${k}`, String(rec[k]));
      if (fmt === "short") argv.push("--short");
      const r = spawnSync("node", argv, { encoding: "utf8" });
      const m = /\[episodes\] (\S+): \d+ questions/.exec(r.stdout || "");
      const label = [rec.theme, rec.level, rec.region, rec.era].filter(Boolean).join(" ");
      if (r.status !== 0 || !m) { made.push(`- Not enough approved items for "${label}" (${fmt}); skipped.`); continue; }
      q.pending.push({ episode: `data/episodes/${m[1]}.json`, format: fmt, added: new Date().toISOString().slice(0, 10), auto: true });
      made.push(`- Queued new episode ${m[1]} (${fmt}).`); have++;
      // Its Spanish version follows as a video of its own. If it cannot be made, the English one still goes out.
      if (!(s.languages || []).includes("es")) continue;
      const es = spawnSync("node", ["scripts/make_spanish.mjs", m[1]], { encoding: "utf8" });
      if (es.status !== 0) { made.push(`- No Spanish version of ${m[1]}: ${(/Error: (.*)/.exec(es.stderr || "")?.[1] || "unknown error").slice(0, 160)}`); continue; }
      q.pending.push({ episode: `data/episodes/es-${m[1]}.json`, format: fmt, added: new Date().toISOString().slice(0, 10), auto: true });
      made.push(`- Queued new episode es-${m[1]} (${fmt}).`); have++;
    }
  }
  save(q);
  return made;
}

function writeStatus(lines) {
  const q = load(), cat = {};
  for (const t of ["flags", "countries", "animals", "fruits", "food", "celebs", "brands"]) {
    const f = `data/questions/${t}.json`;
    if (!fs.existsSync(f)) continue;
    const items = JSON.parse(fs.readFileSync(f, "utf8")).items;
    cat[t] = items.reduce((m, i) => (m[i.qa.status] = (m[i.qa.status] || 0) + 1, m), {});
  }
  const today = new Date().toISOString().slice(0, 10);
  const status = { channel: "The Guess Gallery", handle: "@TheGuessGallery", updated: new Date().toISOString(),
    // last 24 h: Shorts are spread over the day and the shared report reads this once a day
    published_today: q.uploaded.filter((x) => x.uploaded_at ? liveAt(x) <= Date.now() && Date.now() - liveAt(x) < 864e5 : x.date === today).map((x) => ({ title: x.title, url: `https://youtu.be/${x.video_id}`, privacy: x.privacy, format: x.format })),
    scheduled_next: q.uploaded.filter((x) => x.publish_at && liveAt(x) > Date.now()).sort((a, b) => liveAt(a) - liveAt(b)).map((x) => ({ title: x.title, url: `https://youtu.be/${x.video_id}`, publish_at: x.publish_at })),
    uploaded_total: q.uploaded.length, pending: { long: q.pending.filter((x) => x.format === "long").length, short: q.pending.filter((x) => x.format === "short").length },
    thumbnails_pending: q.uploaded.filter((x) => x.thumb_pending).length, catalog: cat,
    notes: [...lines.filter((l) => !l.startsWith("- **")).map((l) => l.replace(/^- /, "")), ...(q.problems || []),
      ...q.pending.filter((x) => x.fails >= 3).map((x) => `${x.episode} failed 3 times and waits for a person`)] };
  fs.mkdirSync("docs", { recursive: true });
  fs.writeFileSync("docs/status.json", JSON.stringify(status, null, 1) + "\n");
}

if (cmd === "due") { // cheap check before installing anything: does this scheduled slot have something to publish?
  const q = load();
  console.log(["long", "short"].some((f) => freeFor(q, f).length) ? "true" : "false");
} else if (cmd === "refill") {
  console.log(refill().join("\n") || "queue is full enough");
} else if (cmd === "add") {
  const [file, format] = rest.filter((a) => !a.startsWith("--"));
  const ep = JSON.parse(fs.readFileSync(file, "utf8"));
  if (ep.test_only) { console.error(`${file} uses items not approved yet (test_only): not queued`); process.exit(1); }
  const q = load(), fmt = format || ep.format || "long";
  if ([...q.pending, ...q.uploaded].some((x) => x.episode === file && x.format === fmt)) { console.log(`already queued: ${file} ${fmt}`); process.exit(0); }
  q.pending.push({ episode: file.replace(/\\/g, "/"), format: fmt, added: new Date().toISOString().slice(0, 10) });
  save(q); console.log(`[queue] added ${file} (${fmt}); ${q.pending.length} pending`);
} else if (cmd === "status") {
  if (rest.includes("--write")) writeStatus([]); // refresh docs/status.json without publishing
  const q = load();
  console.log(`pending ${q.pending.length}:`); q.pending.forEach((x) => console.log(`  ${x.format.padEnd(5)} ${x.episode}${x.video_id ? " (uploaded, finishing)" : ""}`));
  console.log(`uploaded ${q.uploaded.length}:`); q.uploaded.slice(-10).forEach((x) => console.log(`  ${x.format.padEnd(5)} ${x.episode} -> https://youtu.be/${x.video_id} (${x.privacy})`));
} else if (cmd === "publicize") {
  if (!hasCredentials()) { console.error("YouTube secrets are missing."); process.exit(1); }
  const q = load();
  for (const item of q.uploaded.filter((x) => x.privacy !== "public")) {
    try {
      await setVideoPrivacy(item.video_id, "public");
      item.privacy = "public";
      const ep = JSON.parse(fs.readFileSync(item.episode, "utf8"));
      const m = buildMetadata({ ...ep, format: item.format });
      await bestEffort(() => ensurePlaylist(m.playlist, "public"), `playlist ${m.playlist}`);
      report.push(`- **${item.title}** is now public → https://youtu.be/${item.video_id}`);
    } catch (e) { report.push(`- Error making ${item.title} public: ${e.message.slice(0, 200)}`); }
  }
  save(q);
  if (!report.length) report.push("- No private videos to publish.");
  fs.mkdirSync("out", { recursive: true });
  fs.writeFileSync("out/report.md", `## Made public\n${report.join("\n")}\n`);
  writeStatus(report);
  console.log(report.join("\n"));
  if (report.some((l) => l.startsWith("- Error"))) process.exitCode = 1;
} else if (cmd === "thumbs") {
  if (!hasCredentials()) { console.error("YouTube secrets are missing."); process.exit(1); }
  const q = load(), todo = q.uploaded.filter((x) => x.thumb_pending);
  for (const item of todo) {
    const ep = JSON.parse(fs.readFileSync(item.episode, "utf8")), outDir = `out/${ep.id}`, thumb = path.join(outDir, "thumb.jpg");
    if (!fs.existsSync(thumb)) spawnSync("node", ["renderer/render_episode.mjs", item.episode, "--thumb-only", "--out", outDir], { stdio: "inherit" });
    try { await setThumbnail(item.video_id, thumb); delete item.thumb_pending; report.push(`- Thumbnail set: ${item.title}`); }
    catch (e) { report.push(`- Thumbnail still failing for ${item.title}: ${e.message.slice(0, 160)}`); }
  }
  save(q);
  if (!todo.length) report.push("- No pending thumbnails.");
  fs.mkdirSync("out", { recursive: true });
  fs.writeFileSync("out/report.md", `## Thumbnails\n${report.join("\n")}\n`);
  console.log(report.join("\n"));
} else if (cmd === "next") {
  if (!dry && !hasCredentials()) { console.error("YouTube secrets are missing: run scripts/get_youtube_token.mjs in your own terminal first (see docs/publishing.md)."); process.exit(1); }
  const slot = process.env.SLOT === "true" && !dry, due = {}, when = {};
  if (slot) await bestEffort(() => check(load()), "check of the uploaded videos");
  for (const fmt of ["long", "short"]) { when[fmt] = slot ? freeFor(load(), fmt) : []; due[fmt] = slot ? when[fmt].length : perRun(load().settings, fmt); }
  if (!due.long && !due.short) { console.log("Every release time ahead is filled."); if (slot) writeStatus([]); process.exit(0); }
  if (!dry && process.env.AUTO_REFILL !== "false") report.push(...refill());
  const q = load(), privacy = process.env.YOUTUBE_PRIVACY || "private";
  const take = (fmt, n) => usable(q, fmt).slice(0, n);
  const batch = [...take("long", due.long), ...take("short", due.short)].slice(0, slot ? room(q) : undefined);
  if (!batch.length) { report.push("- Queue is empty: nothing to publish. Add episodes with `node scripts/publish.mjs add`."); }
  for (const item of batch) {
    const ep = JSON.parse(fs.readFileSync(item.episode, "utf8"));
    if (ep.test_only) { report.push(`- Skipped ${ep.id}: it uses items that are not approved.`); continue; }
    const outDir = `out/${ep.id}`, video = path.join(outDir, `${ep.id}-${item.format}.mp4`);
    if (rest.includes("--render") && !item.video_id && !fs.existsSync(video)) {
      const r = ep.video ? { status: fetchReady(ep, video) } : spawnSync("node", ["renderer/render_episode.mjs", item.episode, "--format", item.format, "--out", outDir], { stdio: "inherit" });
      if (r.status !== 0) { if (!dry) { item.fails = (item.fails || 0) + 1; save(q); } report.push(`- Render failed for ${ep.id} (${item.format}).`); continue; }
    }
    fs.mkdirSync("credits", { recursive: true });
    fs.writeFileSync(`credits/${ep.id}.md`, creditsMarkdown(ep));
    const m = buildMetadata({ ...ep, format: item.format });
    const status = { privacyStatus: privacy, selfDeclaredMadeForKids: false, containsSyntheticMedia: false,
                     license: "youtube", embeddable: true, publicStatsViewable: true };
    const snippet = { title: m.title, description: m.description, tags: m.tags, categoryId: m.categoryId,
                      defaultLanguage: m.defaultLanguage, defaultAudioLanguage: m.defaultLanguage };
    if (dry) {
      console.log(`\n[DRY RUN] ${item.format} ${ep.id} | privacy ${privacy} | playlist "${m.playlist}" | ${m.tags.length} tags | video ${fs.existsSync(video) ? video : "(not rendered)"}`);
      console.log(`Title: ${m.title}\n${m.description}\nTags: ${m.tags.join(", ")}`);
      report.push(`- Dry run: ${m.title}`);
      continue;
    }
    if (!fs.existsSync(video) && !item.video_id) { report.push(`- Missing ${video}: render it first (--render).`); continue; }
    try {
      if (!item.video_id) {
        const at = slot && when[item.format].shift();
        if (at) Object.assign(status, { privacyStatus: "private", publishAt: at });
        const lost = await findLost(m.title, [...q.uploaded, ...q.pending].flatMap((x) => [x.video_id, ...(x.old_ids || [])]));
        if (lost) console.log(`[youtube] already on the channel: ${lost}`);
        item.video_id = lost || await uploadVideo(video, snippet, status);
        if (lost && at) await call("PUT", `${API}/videos?part=status`, { id: lost, status }, "videos.update");
        if (at) item.publish_at = at;
        delete item.fails;
        item.privacy = at ? "public" : privacy; item.uploaded_at = new Date().toISOString(); save(q); // never upload the same video twice
        console.log(`[youtube] uploaded ${ep.id} -> ${item.video_id}`);
      }
      const thumb = path.join(outDir, "thumb.jpg");
      if (item.format === "long" && fs.existsSync(thumb))
        item.thumb_pending = (await bestEffort(() => setThumbnail(item.video_id, thumb).then(() => true), "thumbnail")) ? undefined : true;
      await bestEffort(() => addToPlaylist(item.video_id, m.playlist, privacy), `playlist ${m.playlist}`);
      q.pending.splice(q.pending.indexOf(item), 1);
      q.uploaded.push({ ...item, title: m.title, date: new Date().toISOString().slice(0, 10) });
      save(q);
      report.push(`- **${m.title}** → https://youtu.be/${item.video_id} (${item.publish_at ? "public at " + item.publish_at : privacy})`);
    } catch (e) {
      report.push(`- Error on ${ep.id} (${item.format}): ${e.message}`);
      console.error(e.message);
      if (/uploadLimitExceeded|quotaExceeded/.test(e.message)) break;
    }
  }
  fs.mkdirSync("out", { recursive: true });
  fs.writeFileSync("out/report.md", `## Published\n${report.join("\n")}\n\n${load().pending.length} items still in the queue.\n`);
  if (!dry) writeStatus(report);
  console.log(report.join("\n"));
  if (report.some((l) => l.startsWith("- Error") || l.startsWith("- Render failed"))) process.exitCode = 1;
} else {
  console.log("Usage: node scripts/publish.mjs add <episode.json> [long|short] | next [--dry-run] [--render] | status | thumbs");
}
