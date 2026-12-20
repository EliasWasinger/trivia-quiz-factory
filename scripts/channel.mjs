// Channel page setup through the YouTube Data API: description, keywords, banner, watermark, playlist
// descriptions and home-page sections. Credentials come only from the environment (GitHub Secrets).
//   node scripts/channel.mjs inspect        -> out/channel.md (current state, read-only)
//   node scripts/channel.mjs apply [--dry]  -> applies data/channel.json (+ out/branding/*.png if rendered)
// The profile picture can't be set through the API: the owner uploads out/branding/avatar.png in Studio.
import fs from "node:fs";
import { API, UP, call, accessToken, hasCredentials } from "./lib/youtube.mjs";

const cmd = process.argv[2] || "inspect", dry = process.argv.includes("--dry");
if (!hasCredentials()) { console.error("YouTube secrets are missing."); process.exit(1); }
const L = [], log = (x) => { L.push(x); console.log(x); };
fs.mkdirSync("out", { recursive: true });

async function all(path, what) {
  let page = "", items = [];
  do {
    const j = await call("GET", `${API}/${path}${path.includes("?") ? "&" : "?"}maxResults=50${page ? "&pageToken=" + page : ""}`, null, what);
    items = items.concat(j.items || []); page = j.nextPageToken || "";
  } while (page);
  return items;
}
const channel = async () => (await call("GET", `${API}/channels?part=snippet,brandingSettings,statistics,status&mine=true`, null, "channels.list")).items[0];
const playlists = () => all("playlists?part=snippet,status,contentDetails&mine=true", "playlists.list");

async function inspect() {
  const c = await channel();
  const b = c.brandingSettings || {};
  log(`## Channel: ${c.snippet.title} (${c.snippet.customUrl || "no handle"})`);
  log(`- Stats: ${c.statistics.subscriberCount} subs · ${c.statistics.viewCount} views · ${c.statistics.videoCount} videos`);
  log(`- Country: ${b.channel?.country || c.snippet.country || "–"} · default language: ${b.channel?.defaultLanguage || "–"} · made for kids: ${c.status?.madeForKids ?? "–"}`);
  log(`- Description (${(b.channel?.description || "").length} chars): ${(b.channel?.description || "–").replace(/\n/g, " / ").slice(0, 400)}`);
  log(`- Keywords: ${b.channel?.keywords || "–"}`);
  log(`- Banner: ${b.image?.bannerExternalUrl ? "set" : "not set"} · trailer: ${b.channel?.unsubscribedTrailer || "–"}`);
  log(`- Avatar: ${c.snippet.thumbnails?.high?.url || "–"}`);
  log("", "## Playlists");
  for (const p of await playlists())
    log(`- ${p.snippet.title} · ${p.status.privacyStatus} · ${p.contentDetails.itemCount} videos · desc ${p.snippet.description.length} chars`);
  log("", "## Home sections");
  try {
    for (const s of await all("channelSections?part=snippet,contentDetails&mine=true", "channelSections.list"))
      log(`- ${s.snippet.type} ${s.snippet.title || ""} ${(s.contentDetails?.playlists || []).length} playlist(s)`);
  } catch (e) { log(`- could not list: ${e.message.slice(0, 160)}`); }
}

async function apply() {
  const cfg = JSON.parse(fs.readFileSync("data/channel.json", "utf8"));
  const c = await channel();
  const ch = { ...(c.brandingSettings?.channel || {}), description: cfg.description, keywords: cfg.keywords.map((k) => (k.includes(" ") ? `"${k}"` : k)).join(" "),
               country: cfg.country, defaultLanguage: cfg.default_language };
  const branding = { channel: ch };
  // Banner: upload the image, then point brandingSettings at it.
  if (fs.existsSync("out/branding/banner.png")) {
    if (dry) log("- [dry] would upload banner.png");
    else {
      const r = await fetch(`${UP}/channelBanners/insert`, { method: "POST", headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "image/png" },
                                                              body: fs.readFileSync("out/branding/banner.png") });
      const j = await r.json();
      if (r.ok) { branding.image = { bannerExternalUrl: j.url }; log("- Banner uploaded."); } else log(`- Banner failed: HTTP ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
    }
  }
  if (dry) log(`- [dry] would set description (${cfg.description.length} chars), ${cfg.keywords.length} keywords, country ${cfg.country}`);
  else { await call("PUT", `${API}/channels?part=brandingSettings`, { id: c.id, brandingSettings: branding }, "channels.update"); log("- Description, keywords, country and language set."); }

  // Watermark ("subscribe" logo on every video), shown for the whole video.
  if (fs.existsSync("out/branding/watermark.png")) {
    if (dry) log("- [dry] would set the watermark");
    else {
      const boundary = "tqf" + Date.now();
      const meta = JSON.stringify({ timing: { type: "offsetFromStart", offsetMs: 0 }, position: { type: "corner", cornerPosition: "topRight" } });
      const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: image/png\r\n\r\n`),
                                  fs.readFileSync("out/branding/watermark.png"), Buffer.from(`\r\n--${boundary}--`)]);
      const r = await fetch(`${UP}/watermarks/set?channelId=${c.id}&uploadType=multipart`, { method: "POST",
        headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": `multipart/related; boundary=${boundary}` }, body });
      log(r.ok ? "- Watermark set." : `- Watermark failed: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    }
  }

  // Playlist descriptions (searchable text) for the series playlists that exist.
  const pls = await playlists();
  for (const p of pls) {
    const key = Object.keys(cfg.playlists).find((k) => p.snippet.title === k || p.snippet.title.startsWith(k + " ·"));
    if (!key) continue;
    const desc = cfg.playlists[key] + (p.snippet.title.endsWith("Shorts") ? " Quick 5-second Shorts." : "") + "\n\n" + cfg.playlist_footer;
    if (p.snippet.description === desc) continue;
    if (dry) { log(`- [dry] playlist description: ${p.snippet.title}`); continue; }
    await call("PUT", `${API}/playlists?part=snippet`, { id: p.id, snippet: { title: p.snippet.title, description: desc } }, "playlists.update");
    log(`- Playlist description set: ${p.snippet.title}`);
  }

  // Home page: one shelf per main series playlist (only if there are none yet).
  try {
    const sections = await all("channelSections?part=snippet,contentDetails&mine=true", "channelSections.list");
    const have = new Set(sections.flatMap((s) => s.contentDetails?.playlists || []));
    let pos = sections.length;
    for (const title of cfg.home_shelves) {
      const p = pls.find((x) => x.snippet.title === title && x.status.privacyStatus === "public" && x.contentDetails.itemCount);
      if (!p || have.has(p.id)) continue;
      if (dry) { log(`- [dry] home shelf: ${title}`); continue; }
      await call("POST", `${API}/channelSections?part=snippet,contentDetails`,
        { snippet: { type: "singlePlaylist", position: pos++ }, contentDetails: { playlists: [p.id] } }, "channelSections.insert");
      log(`- Home shelf added: ${title}`);
    }
  } catch (e) { log(`- Home shelves skipped: ${e.message.slice(0, 200)}`); }
}

try { await (cmd === "apply" ? apply() : inspect()); }
catch (e) { log(`- Error: ${e.message.slice(0, 300)}`); process.exitCode = 1; }
fs.writeFileSync("out/channel.md", L.join("\n") + "\n");
