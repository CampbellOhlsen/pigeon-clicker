# AGENTS.md — PIGEON CLICKER

Standing rules for every future turn in this project. Follow them for all changes to the game.

## Project facts

- Game name: PIGEON CLICKER
- Live site: https://pigeon-clicker-nhnd70.freebuff.site
- Repo: https://github.com/CampbellOhlsen/pigeon-clicker (branch `main`)
- Build: `npm run build` (Vite, output in `dist/`)
- Tests: `npm test` (`node --test tests/*.test.js`, no dependencies)
- Tuning: `npm run simulate` (uses the same functions as the game)
- Deploy: Sites site ID `7c1e2a64-9b3d-4f0e-8a51-2d6c9e4b7f10` (also in `SITE_ID.txt`), manifest `freebuff-site.json`. Deploy preview first, then production, with a new request ID for each deploy.
- Live service: `/api/presence` and `/api/scores` on the same Sites Worker (`worker.js`), stored in the D1 database bound as `DB` in both preview and production, with code in `worker/`. Client build-time URL: `VITE_LIVE_API_URL` (unset → `/api`, `off`/empty → live off).
- Discord: the project secret `DISCORD_TOKEN` holds a Discord webhook URL for posting updates. Use it only to post. Never print the token, the webhook URL or any part of them in replies, files or logs.

## Standing rules

1. Post to Discord often while you make changes to the game. Do not wait for the end of a big batch. Send an update at each real change or small group of changes, with a screenshot of what changed.
2. Use the `DISCORD_TOKEN` already in the project settings. Every Discord update must include:
   - the game name: PIGEON CLICKER
   - what changed
   - a screenshot of what changed (attach the image)
   - the live link: https://pigeon-clicker-nhnd70.freebuff.site
   - the repo link: https://github.com/CampbellOhlsen/pigeon-clicker
3. Put a screenshot in your own chat reply too, whenever you make a visual change. Save the image in the workspace and embed or link it in the reply.
4. Whenever you update the live site, post the live link in that Discord message. Send the Discord message only after the deploy has finished and you have checked the live site.
5. Never print the token or any webhook URL.

## Discord update format

Post to the webhook URL in `DISCORD_TOKEN` as a multipart request: put the message in `payload_json` and attach the screenshot as `files[0]` (PNG named for the change, for example `pigeon-update.png`).

Example message (use this format for every update):

```
PIGEON CLICKER update — live

What changed:
- <change 1>
- <change 2>

Screenshot: attached — <what the image shows>

Play: https://pigeon-clicker-nhnd70.freebuff.site
Code: https://github.com/CampbellOhlsen/pigeon-clicker
```

- For a change that is not live yet, use the heading `PIGEON CLICKER update` without `— live`.
- For a live-site update, deploy first, check the live site, then post with the live link and the heading `PIGEON CLICKER update — live`.

## Change workflow

1. Pull the latest `main` and confirm the workspace matches it before editing.
2. Keep every feature, the current look, wording, IDs and controls working. No redesign, no new features, and no art or sound changes unless a real bug requires them. Keep existing licensed assets and credits. The park palette must stay matched to the UI colours in `src/style.css`, and the licensed pigeon sprites and their credits must stay in place.
3. Never put the owner's name in game text, placeholders or tests.
4. Edit the source, then run the smallest useful checks: `npm test` and `npm run build` (both must pass; no console errors). Run `npm run simulate` if tuning or economy code changes.
5. Check gameplay in the Freebuff cloud browser on the live site (desktop 1440x900, phone 390x844, landscape 844x390, small phone 320x568). Check for zero console errors, zero failed requests, no horizontal overflow, 44 px touch targets, and that keyboard focus stays inside modals.
6. Commit the changed files to `main`, then build and deploy `dist/` to the live site. Confirm the production site serves the new build before posting.
7. Post to Discord and include the required screenshot, links and what changed.
8. Keep `README.md`, `AGENTS.md` and `CHANGELOG.md` current with what the game does.

## Code map and rules of thumb

- `src/game.js` holds all pure game rules: tuning tables, `getStats`, upgrade costs and purchases, `computeOffline`, Migration, event rewards, save validation (`normalizeState`, `readSave`), and achievements. Put economy logic here so tests can cover it without a browser.
- `src/main.js` owns DOM, input, modals, mini-game UI, the frame loop, autosave and user-facing error messages, plus the name card and Live Scores UI. Keep player-facing errors clear and non-blocking.
- `src/live.js` is the Live Scores client (presence ping every ~25 s, score post every ~10 s while visible, offline fallback that keeps the last list), the pure name input evaluation and the name claim gate (a refused name never calls `accept`). `worker/names.js` holds the shared name rules (3–16 characters, letters/numbers/spaces, no leading/trailing spaces, bad-word filter after normalising case, spaces, punctuation and leetspeak, device tokens) and is imported by both the browser and the Worker. Never print the bad-word list in replies, docs or UI.
- `worker/live.js` holds the route handler and an in-memory store for tests; `worker/d1-store.js` holds the D1 store (`presence`, `scores`, `rate_limits` tables, created lazily); `worker.js` routes `/api/*` and serves `dist/`; `worker/index.js` with `worker/wrangler.toml` is the optional standalone Worker. Keep the Worker free of secrets and keep rate limits and body-size caps in place. Scores come from the browser and are accepted as-is for a friendly board: do not add replay checks or server authority over game progress. The game must keep working with the live service off.
- `src/art.js` holds the late-dusk park (code-drawn props coloured from the UI palette in `src/style.css`) and draws the licensed pigeon sprites from `assets/art/`: the hero pigeon and the small friends and army pigeons are "Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge) (CC-BY 4.0): the hero uses the right-facing side-view row, palette-swapped to the dusk, fed and cosmic colours; the small pigeons use the whole sheet in the dusk colours. The earlier hero source sheet ("Bird" by rmazanek / inmenus, CC0 1.0) stays in `assets/art/source/` but is no longer drawn. `assets/art/source/` keeps the unchanged original sheets and `scripts/recolor-art.mjs` rebuilds the game files (crop + palette swap only). The code-drawn pigeon body is only a fallback if a sprite fails to load. `src/icons.js`, `src/pixel.js` hold icons and drawing helpers; `src/audio.js` plays the licensed OGG files from `assets/audio/` (pooled sound effects, looping music "Napping on a Cloud" by congusbongus, CC0 1.0, autoplay unlock, load-failure fallback); `src/format.js` formats numbers; `src/style.css` holds layout, touch, audio-control and reduced-motion rules.
- Art rules: never add AI-generated art. Every sprite needs a clear author, licence (CC0 or CC-BY, commercial use allowed) and source URL, recorded in `CREDITS.md` with the repo file path and any modification (for example a palette swap). CC-BY assets also need credit in the in-game Settings credit line and in `README.md`. Keep the sprites pixel-exact (no smoothing) and keep every prop, hitbox, anchor, animation beat and number unchanged.
- Audio volume and mute rules (`getMusicGain`, `getSoundGain`, `isAudioAudible`, `toggleMasterAudio`, `clampAudioVolume`) and save validation live in `src/game.js`. `assets/audio/` holds the real licensed files; `CREDITS.md` records every source, author and licence. Never add AI-generated audio or synthesized sound.
- `tests/` covers economy math, saves, offline logic, audio settings and mute/volume logic, events and both mini-games, achievements, Migration, reset, art asset integrity and credits, simulation, formatting, name validation (length, charset, spaces, case-insensitive duplicates, leet/punctuation bypasses, clean names), save keeping name and token, offline fallback, name gate and modal rules, and Worker handler behaviour with the fake store (presence window, dedupe, best stash, top 5, rank, rate limits). Add tests for any rule change. `tests/modal-layout.test.js` checks every modal kicker and heading fits its card at 320 and 390 px (using the bundled Pixelify Sans advance widths) and that `.modal-heading-copy` stays shrinkable and wraps; keep it passing when you add or rename a modal.
- `scripts/simulate.mjs` must keep importing the real game functions so tuning numbers cannot drift from the game.
- Save key is `pigeon-clicker-save-v1` (version 1, about 700–1000 bytes). Audio settings (`soundOn`, `musicOn`, `musicVolume`, `soundVolume`) and the player identity (`playerName`, `deviceToken`) were added inside version 1 with safe defaults for old saves (old saves load with an empty name and get the mandatory name card on first launch). The device token is created once and stays on reset; names follow the shared rules and a refused name is never saved. Bump the version and add a migration path instead of breaking old saves.
- Saves carry an integrity seal (`computeSaveSeal` in `src/game.js`, stored as `_seal`, written only by `saveState`). `readSave` returns status `tampered` when a present seal does not match; the UI then shows "Save data was changed outside the game" and starts fresh. Keep the fallback that loads unsealed saves from older builds once. Never weaken or skip the seal check.
- `window.__PIGEON__` is the debug API for automated checks; keep it working and do not link it from the UI. Production builds must expose read-only frozen diagnostics only (`readOnly`, `getState`, `getStats`, `goldenPos`, `getAudioStatus`). Never expose the live `state`/`runtime` getters or mutating helpers (`peck`, `buy`, `addCrumbs`, `forceEvent`, `claimEvent`, `openModal`, `reset`, `finishEvent`, `migrateNow`, `save`) outside the Vite dev server (`import.meta.env.DEV`).

## Environment notes

- The Freebuff cloud browser is available through `preview_playwright` (open it first with `preview` action `open`, mode `browser`). Use it for live checks, not workspace headless Chromium.
- If `preview_playwright` reports that the browser is closed, call the preview tool with `action: "open", mode: "browser"` and no URL, then retry.
- Never print `DISCORD_TOKEN` or any webhook URL in logs or replies. Validate the URL inside the posting script without echoing it.
- `.env.local`, `SITE_ID.txt` and `node_modules/` are local-only and must not be committed.
