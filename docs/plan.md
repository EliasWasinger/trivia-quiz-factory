# The Guess Gallery — Trivia Quiz Channel Plan (draft, 2026-12-18)

Main channel in **English**; **Spanish** tested in phase 2. Fully automated, cloud-run, reusing the
`birthday-video-factory` / `christmas-video-factory` architecture (skill `automated-video-channel`).

## 1. What the research says (verified 2026-12-18 on YouTube "Popular" tabs)
| Topic | Proof it works |
|---|---|
| Logos / brands | Quiz Plug: 23M, 16M, 11M ("Guess the Logo in 3 Seconds", 100–300 items); The Quiz Show 6.7M |
| Flags / countries | The Quiz Channel 5.4M; The Quiz Show 4.2M + 3.5M; Quiz Plug 1.3M; "Guess the Country on the Map" 2.1M |
| Celebrities | Quiz Plug "Guess the Celebrity in 3 Seconds" 3.2M + 2.9M; childhood-photo quiz 1.8M |
| Food | Quiz.Trivia Shorts: candy 7.4M, soft drinks 4.2M (brand-food crossover) |

Winning traits: long compilations (13–39 min, 100+ items), "in 3/5 seconds" hook, counter + score,
evergreen titles, few but strong videos (Quiz Plug: 106 videos, 283K subs). Shorts work as a separate
funnel (Quiz.Trivia: Shorts-only, 385K subs).

## 2. Content series (one template per theme)
| Series | What is shown during the 5 s | Reveal | Video ideas |
|---|---|---|---|
| **Flags** | Full flag | Country + capital + 1 fact | 100 flags; by continent; "similar flags" hard mode |
| **Countries** | Country **silhouette** (outline, no borders around) | Map zoom showing location | 50 countries by shape; islands; Europe/Africa/LatAm |
| **Typical food** | Full dish photo | Dish + country + flag | "Guess the country by its dish"; desserts; street food |
| **Celebrities 1940–2010** | Person **silhouette** | Photo + name + decade + known for | One video per decade (40s…2000s); actors, musicians, athletes |
| **Brands 1940–2010** | Logo **silhouette** / logo with name masked | Full logo + year + fact | "Guess the 80s brand"; vintage vs modern logo |

Question mechanics (all series):
1. Intro card (question N/100, category).
2. Image or silhouette + **4 multiple-choice options (A–D)** + **5 s ring timer** with tick sound.
3. Reveal (~3 s): correct option lights up, silhouette dissolves into the full image, one-line fun fact.
4. Every 10 questions: score checkpoint ("8/10? You're in the top 10%").
5. Distractors picked from the same region/decade so they are plausible (difficulty tiers easy → hard).

Formats: long video 16:9 (50–100 questions, ~9–17 min) + Shorts 9:16 (5–8 questions, < 60 s), cut from
the same catalog but with **different question sets** (no re-cut duplicates).

## 3. Templates ("elegant game show", one look per theme)
Shared grammar: score bar, question counter, A–D option pills, circular timer, reveal glow, same fonts
(serif display + clean sans). Different skin per theme:
- **Flags** — "embassy": navy + brushed gold, flag on a silk-like waving panel.
- **Countries** — "atlas": parchment, engraved compass rose, silhouette in ink; reveal = globe zoom.
- **Food** — "bistro menu": cream card, copper accents, plate-on-table framing.
- **Celebrities** — "era stage": art-deco frame whose palette changes per decade
  (40s noir, 50s pastel, 60s mod, 70s disco, 80s neon, 90s grunge, 2000s chrome).
- **Brands** — "vintage billboard": retro ad paper per decade, logo on a lightbox.

HTML templates with the `initScene(cfg)` / `renderAtTime(t)` contract → Playwright frames → FFmpeg.
Optimisation: most of each question is static, so render the static layer once per question and
animate only the timer/reveal (big render-time saving vs per-frame full renders).

## 4. Image sourcing and rights (the main risk)
| Theme | Source | Risk |
|---|---|---|
| Flags | `flag-icons` SVGs (MIT) / Wikimedia (mostly public domain) | Low |
| Countries | Natural Earth (public domain) via `world-atlas` TopoJSON | Low |
| Food | Wikimedia Commons, license-filtered (PD, CC0, CC BY, CC BY-SA) with attribution in description | Low–medium |
| Celebrities | Wikimedia Commons photos with free licenses; many 1940s–60s studio publicity photos are PD-US (published without notice). **No AI-generated likenesses of real people.** | Medium: right of publicity → quiz/editorial use only, never imply endorsement |
| Brands | Commons `PD-textlogo` / simple logos only; complex logos excluded | Medium–high: trademark + logo artwork copyright; big channels do it, but claims are possible |

Pipeline: Wikidata query (popularity = sitelink count, era, country) → Commons API (image + license
metadata) → license whitelist filter → attribution stored per item → silhouette generation.
Silhouettes: background removal model (e.g. `rembg`) — **must pass `audit-claude-extension` first**.
Alternative without a model: prefer Commons images that already have transparent backgrounds.
Not legal advice: the brand series should start small and be watched for claims.

### Visual quality rules (user requirement, 2026-12-18: realistic images, the guess must depend on the visual)
- **Real images only**: photos for food and celebrities, official artwork for flags, real cartography for
  countries, real logos for brands. No illustrations, clip-art or AI-generated images of real things.
- **Answerable from the image alone**: no visible text that gives the answer away (captions, watermarks,
  brand names inside logos → crop to the symbol for the guess phase, show the full logo at reveal).
- **Silhouettes are built from the real image** (the true outline of the country, the person or the symbol).
  The prototype uses an edge flood-fill that works on plain backdrops (verified with Grace Kelly and Atari);
  production uses a segmentation model (candidate `rembg`, which must be audited first) plus a manual approval flag per item.
- **Minimum quality**: ≥ 1200 px on the long side, sharp, the subject fills ≥ 50 % of the frame,
  celebrity photos face visible and taken in the era of the episode, food photos close-up and appetising.
- **Per-item QA gate in the catalog**: `image_ok`, `silhouette_ok` and `license_ok` must be true before
  an item can enter an episode; the dry-run render shows a contact sheet of each episode's images for approval.
- Prototype images (verified licenses): Flag of Brazil (PD), Italy blank + EU-Italy (CC BY-SA 3.0),
  01 Paella Valenciana original (Jan Harenburg, CC BY-SA 4.0), Grace Kelly MGM photo (PD), Atari 2012 logo (PD, trademark).

## 5. Audio
- Narrator (adds value vs mass-produced templates): Azure Speech F0 neural voices, EN (and ES in phase 2).
  Gemini TTS quota stays reserved for the Christmas channel.
- Music: own generated loops (FluidSynth/MIDI like the birthday backing) → no Content ID risk.
- SFX: own synthesized tick / correct / whoosh.

## 6. Policy guardrails (YouTube)
- **Inauthentic content:** each video has a different question set, theme skin, narration and facts;
  no re-uploads of the same items in another order. Run `youtube-policy-auditor` on this plan before building.
- **Not made for kids:** general-audience wording, no cartoon mascots or kid characters
  (avoid the Great Quiz path: kids' characters = madeForKids, lower revenue).
- **Altered/synthetic disclosure:** set `containsSyntheticMedia=true` if AI voice is used.
- **Credits:** image attributions in every description (auto-generated from the catalog).

## 7. Cloud architecture (copy from existing factories)
- Repo `trivia-quiz-factory`. **Recommendation: public repo** → unlimited free GitHub Actions minutes
  (the 2,000 private minutes/month are taken by the Christmas channel). Secrets stay in GitHub Secrets;
  catalog/templates being public is harmless.
- Workflows: `build-catalog.yml` (Wikidata/Commons fetch, license filter, silhouettes, commit-back),
  `render.yml` (manual, dry-run), `daily-upload.yml` (cron, paced queue, daily report issue), `notify.yml`.
- Data: `data/questions/<theme>.json` (item, options, era, image, license, attribution, fact + source),
  `data/episodes/*.json` (question sets per video), `data/upload_queue.json`.
- Publishing: skill `youtube-data-api-publishing` (new OAuth app or reuse pattern, phone-verified brand channel).

## 8. Phases
1. **Decide** (user): channel name, public repo, voice yes/no, include brands series now or later.
2. **Prototype templates**: one static preview per theme (local HTML) → user approves the look.
3. **Catalog v1**: 300 flags/countries items + 150 foods (low-risk themes first).
4. **Render pipeline + dry-run**: 1 long + 1 Short per theme, sent for approval.
5. **Launch EN**: 3 long videos/week + 1 Short/day; flags & countries first, then food, then celebrities by decade.
6. **Brands series** after a few weeks with no claims.
7. **Spanish test**: either a second channel (same catalog, ES voice/titles) or multi-language audio
   tracks on the main channel — to verify with `docs-researcher` (feature availability via API).
8. **Measure**: daily stats report (reuse `channel_stats.py`), double down on the winning series.

## 9. Open decisions
- [x] Channel name: **The Guess Gallery** (handle `@TheGuessGallery`, free on 2026-12-19; the user creates the channel).
- [ ] ES strategy (2nd channel vs audio tracks); a Spanish name could be "La Galería de Adivinanzas".
- [x] Public repo, decided 2026-12-18. Secrets live only in GitHub Secrets.
- [ ] Narrator voice vs music-only (voice recommended for policy + retention).
- [ ] Brands series: start now or after launch.
