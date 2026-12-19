# Publishing to YouTube (The Guess Gallery)

The pipeline is built and runs in dry-run mode. Real uploads need the owner's one-time setup and OK.

## One-time setup (owner only)
1. **Create the channel** in YouTube as a Brand Account named *The Guess Gallery*, handle `@TheGuessGallery`,
   and verify the phone (needed for custom thumbnails and a higher daily upload limit).
   The API cannot create channels, set handles or profile pictures.
2. **Google Cloud project**: enable *YouTube Data API v3*. In *Google Auth Platform* choose *External*,
   add the scopes `youtube.upload` and `youtube`, and create an OAuth client of type **Desktop**.
   Publish the app to *In production* (in *Testing* the refresh token expires after 7 days).
   Download the client JSON.
3. **Secrets, from your own terminal** (nothing is pasted in chat; the script prints no secret):
   `node scripts/get_youtube_token.mjs path/to/client_secret.json` → sign in with the Google account that
   owns the channel and **pick The Guess Gallery** in the account chooser. It stores `YOUTUBE_CLIENT_ID`,
   `YOUTUBE_CLIENT_SECRET` and `YOUTUBE_REFRESH_TOKEN` with `gh secret set`. Delete the JSON afterwards.

## Day to day
- Queue an approved episode: `node scripts/publish.mjs add data/episodes/flags-001.json long`
  (`test_only` episodes, which use unapproved items, are refused).
- See the queue: `node scripts/publish.mjs status`.
- **Publish** workflow (Actions → Publish → Run workflow): renders the next items (`settings.long_per_run`,
  `settings.short_per_run`), writes `credits/<id>.md`, uploads video + thumbnail + series playlist, commits the
  queue and opens a report issue. Defaults: dry run on, privacy *private*.
- A video id is saved right after upload, so a re-run finishes that video instead of uploading it twice.

## What each upload sets
- Title, description (chapters, score ladder, credits, subscribe link, hashtags), tags ≤ 500 chars,
  category Entertainment (24), language `en`.
- `selfDeclaredMadeForKids: false` (general audience trivia) and `containsSyntheticMedia: false`
  (real photos, no AI voices or AI imagery). Revisit if narration or AI imagery is added.
- Playlist per series (`Guess the Flag`, `Guess the Star · 1950s`, `… · Shorts`).
- End screens cannot be set through the API: add them once in YouTube Studio over the outro's empty zone, then
  use *Import from video* on later uploads.

## Approval gates
- First real upload: private, checked by the owner in YouTube Studio.
- Going public and enabling the daily schedule (commented `cron` in `publish.yml`) each need the owner's OK.
