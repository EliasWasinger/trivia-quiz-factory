# The Guess Gallery — Trivia Quiz Factory

Automated trivia videos (flags, countries, typical food, celebrities and brands 1940–2010) for YouTube.
Long videos (16:9) and Shorts (9:16) are rendered in GitHub Actions with Playwright and FFmpeg.

- `renderer/template.html` holds the scene (contract `initScene(cfg)` / `renderAtTime(t)`) with 5 theme skins,
  real licensed images and silhouettes built from the real image.
- `renderer/preview.html` previews all themes. Run `npm run preview` and open http://localhost:8766/renderer/preview.html.
- `renderer/render_episode.mjs` renders an episode: one clip per question in parallel, then concat and an SFX track.
  Long videos add the intro, outro and `thumb.jpg` from `renderer/cards.html` (`?kind=intro|outro|thumb`).
- `data/episodes/*.json` has one file per video. `sample.json` holds one question per theme.
- `.github/workflows/render.yml` is a manual dry-run render that uploads the MP4s as an artifact.
- `docs/plan.md` is the channel plan.

Every image must be real and license-checked, with credits on screen and in the description. The guess must
depend on the image alone.
