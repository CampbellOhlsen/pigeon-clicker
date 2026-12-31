# Changelog

All notable changes to PIGEON CLICKER are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased] — Path to the Top of the Lawn and Angled Cobblestones (2026-12-31)

### Changed

- The park path now starts at the top of the lawn texture (`PATH_TOP = 148`, the same top edge as the grass at y 148) instead of at the hedge line (y 164). Above the hedge line the same fan angle carries on, so the path narrows into the hedge gap and no longer leaves a grass strip above it. The path edge grass blades now run along the upper section too.
- Cobblestones are now laid in path space: columns are a fixed fraction of the path width and rows grow toward the viewer with perspective (`STONE_ROWS = 8`, `STONES_ACROSS = 9`, staggered every other row). Every stone, lit left joint, shaded right joint, top highlight, bottom shadow and pebble fan out along the path angle and widen as the path widens, instead of using screen-aligned 32×12 bricks. The mortar, edge outlines, palette and path shape below the hedge line are unchanged. `src/art.js` only; gameplay, sprites, items, saves and UI are unchanged.

### Checks

- `npm test`: 108 tests pass. `npm run build`: passes, emits `dist/assets/index-82F5sgAQ.js` and `dist/assets/index-adOSZnSr.css`.
- Rendered the real park background from `src/art.js` in the cloud browser and checked the path top reaches the top of the lawn and the cobblestones fan along the path angle.
- Preview and production both serve the new build; live browser checks at 1440x900, 390x844, 844x390 and 320x568: zero console errors, zero failed requests, no horizontal overflow. Screenshots in `live-shots/` (`path-live-*.png`).

## [Unreleased] — Classic Park Pigeon Hero (2026-12-31)

### Changed

- The hero pigeon (park, brand badge, stage portraits and evolution strip) now uses Option B, the Classic Park Pigeon: "Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge), CC-BY 4.0. `assets/art/hero-pigeon-dusk.png`, `hero-pigeon-fed.png` and `hero-pigeon-cosmic.png` are now the right-facing side-view row (row 1: 3 cells of 32×32, 96×32) of the same source sheet the small park pigeons use, cropped and palette-swapped to the dusk, fed and cosmic colours.
- The hero stays drawn at 2× pixel-exact. Its three walk frames make an idle shuffle; during a peck the walk frames freeze and the whole sprite lunges down in whole-pixel steps with the same `peckP` timing. Accessory anchors are fitted to the new head: compact sunglasses, fedora and crowns shifted onto the head, halo centred over the head, bandage on the wing, and the blink uses an eyelid line in the sprite eye colour. Accessories, cape, aura, peck timing, anchor, hitbox, shadow and evolution numbers are unchanged.
- All item icons (`src/icons.js`), gameplay, saves, Live Scores, audio, layout and UI are unchanged. The earlier hero sheet "Bird" by rmazanek / inmenus (CC0 1.0) stays unchanged in `assets/art/source/` and in `CREDITS.md` as the earlier hero source (no longer drawn).
- `scripts/recolor-art.mjs`: builds the hero sprites from AntumDeluge row 1 (three palettes) and still builds `small-pigeon-dusk.png` unchanged (same bytes). `CREDITS.md`, `README.md`, `AGENTS.md` and the in-game Settings credit line are updated.

### Checks

- `npm test`: 108 tests pass (including updated art asset checks for the 96×32 hero sheets and the AntumDeluge source). `npm run build`: passes, emits `dist/assets/index-ypiRKY-W.js` and `dist/assets/index-adOSZnSr.css`.
- Rendered all 8 evolution stages (idle, peck, blink and every cosmetic) in the cloud browser from the real `src/art.js` code and fitted the accessory anchors to the new head.
- Preview and production both serve the new build. Browser checks on production at 1440x900, 390x844, 844x390 and 320x568: zero console errors, zero failed requests, no horizontal overflow; the new hero renders in the park, brand badge and evolution strip. One Discord update posted with the 1440 px live screenshot.
- Screenshots in `live-shots/` (`hero-live-1440.png`, `hero-live-390.png`, `hero-live-844.png`, `hero-live-320.png` and the preview shots).

## [Unreleased] — Name Card Heading Fix (2026-12-31)

### Fixed

- Rename card heading ("Change your player name") at 320 and 390 px: the gold kicker and the heading now sit in a shrinkable `.modal-heading-copy` column (`min-width: 0`), and the heading uses `overflow-wrap: anywhere` with `text-wrap: balance`, so it wraps into two clean lines inside the card and never runs under the close button or off the right edge. The kicker has a taller line box and a 4 px gap, so it no longer touches the heading.
- All modal headings (name pick, rename, Trophies, Settings, Migration, welcome back) now share the same header rules and class names: `.modal-heading` can shrink, `.modal-heading-copy` holds the kicker and heading, and both the kicker and heading can break long words instead of clipping. At 460 px and below the heading is 21 px, the kicker 11 px and header gaps are 8 px; at 350 px and below the heading is 19 px, the kicker 10.5 px, the icon 42 px and the count chip is smaller. Desktop and landscape keep the same look with a slightly taller heading line and kicker gap.
- No change to the first-play name card wording, name rules, Worker, scores, gameplay, saves or the Live Scores panel.

### Added

- `tests/modal-layout.test.js`: layout checks that read the real CSS values and the real modal titles from `src/main.js`, measure the bundled Pixelify Sans advance widths, and assert at 320 and 390 px that every kicker and heading word and wrapped line fits inside the card next to the icon and close button, that the rename heading wraps to two lines, and that the CSS and markup keep the heading column shrinkable and wrapping.

### Checks

- `npm test`: 108 tests pass (102 before; 6 new modal layout tests in `tests/modal-layout.test.js`). `npm run build`: passes, emits `dist/assets/index-BMiMKISc.js` and `dist/assets/index-adOSZnSr.css`.
- Preview and production both serve the new build. Browser checks on production at 1440x900, 390x844, 844x390 and 320x568: first-play name card, rename card, Trophies, Migration and Settings headings measured against the card, icon, count chip and close button: every heading and kicker fits, no line overlaps the close button or count chip, the kicker clears the first heading line, zero console errors, zero failed requests and no horizontal overflow. Rename heading at 390 px wraps to two lines (134 px and 131 px in a 236 px column); at 320 px two lines (121 px and 119 px in a 170 px column); Migration at 320 px takes three clean lines.
- Screenshots in `live-shots/` (`prod-fix-390-rename.png`, `prod-fix-320-*.png`, `prod-fix-844-rename.png`, `prod-fix-1440-rename.png`, plus preview shots); one Discord update posted with the 390 px rename card.
- The four friendly names claimed during the production live checks (`Desk Fix 1440`, `Phone Fix 390`, `Wide Fix 844`, `Tiny Fix 320`) remain on the live board with 0 crumbs and sort below real players.

## [Unreleased] — Live Scores, Player Count and Player Names (2026-12-31)

### Added

- **Player count pill:** header action row, left of Trophies, with a green dot and `N PLAYING NOW`, where `N` is the number of distinct device tokens seen by the live service in the last 60 seconds. Each visible tab pings about every 25 s. Hidden while the live service is off or has not answered.
- **Live Scores panel:** top of the right column above Pigeon Enterprises on desktop, between Pigeon Evolution and Pigeon Enterprises on phones; compact landscape scrolls the right column as one with Live Scores on top. Title, green LIVE tag, top 5 rows (rank, square initial avatar, name, crumbs per second, best crumb stash), a pinned gold `YOUR SPOT` row with rank, name, YOU chip, crumbs per second and stash, the footer line "Scores update live while you play." and a small "Change name" control. Pigeon Enterprises keeps its own scroll. When the service is off, the last list stays and one quiet line explains it.
- **First-play name card:** themed modal in the existing panel style that asks for a player name before the park counts. The rules are shown (3 to 16 characters, letters, numbers and spaces only, no leading or trailing spaces). Keyboard focus is trapped, 44 px touch targets, and it cannot be dismissed until a name is accepted. "Change name" reopens the same card.
- **Name rules shared by browser and Worker** (`worker/names.js`): length, charset, leading/trailing spaces, a bad-word filter that normalises case, spaces, punctuation and leetspeak, and device tokens. Refusals show `Pick a cleaner name.` and never reach the board or the save.
- **Unique names:** checked by the Worker on claim, case-insensitive, owned by a random device token created once and saved. A taken name is refused with `That name is taken. Pick another.` and keeps focus in the box. The same device keeps its own name, renaming releases the old name, and a name untouched for 60 days can be released.
- **Live service:** `/api/presence` and `/api/scores` on the same Sites Worker (`worker.js`), stored in D1 (`DB` binding, tables created lazily), with rate limits per IP and token, a 2 KB body cap, CORS and `503` fallback when no database is bound. Optional standalone Worker entry, `wrangler.toml` and deploy notes in `worker/README.md`.
- **Client module** `src/live.js`: Live Scores client with offline fallback, name input evaluation and the name claim gate. `VITE_LIVE_API_URL` sets the Worker URL at build time (unset → `/api`, `off` or empty → live off).
- **Tests:** `tests/names.test.js` (length, charset, spaces, case-insensitive duplicates, leet/punctuation bypasses, clean names, tokens, save fields, old saves, hostile stored values) and `tests/live.test.js` (Worker handler with a fake store: presence window, dedupe, best stash, top 5, rank, name ownership, 60-day release, rename release, validation re-check, rate limits, size caps, CORS; client offline fallback, gate behaviour, refused names never reaching the board).

### Changed

- Save gains `playerName` and `deviceToken` inside version 1 with safe defaults; old saves load with an empty name and get the name card on first launch. Refused or invalid stored names are dropped. Reset all progress keeps the device token and asks for a new name.
- Game simulation pauses while the mandatory name card is open, so the park counts only after a name is accepted.
- README, AGENTS and worker/README document the live service, name rules, build-time URL and deploy notes.

### Not changed

- Economy, tuning, upgrades, evolution, events, achievements, Migration, audio, licensed art, palette, save seal and the read-only production debug API. The game works as before when the live service is off.

### Notes

- The browser can claim any score or stash; this is accepted for a friendly board. No replay checks were added, and there is no server authority over game progress.
- The bad-word list is not printed in the UI, replies or docs.

### Checks

- `npm test`: 102 tests pass. `npm run build`: passes, emits `dist/assets/index-DQW0byFT.js` and `dist/assets/index-YiXYuKLB.css`.
- Live API on preview and production: `POST /api/presence` 200; `POST /api/scores` claims 200; a case-insensitive duplicate name 409 `That name is taken. Pick another.`; a rude name 400 `Pick a cleaner name.`; `OPTIONS` 204. Production serves the new build and `window.__PIGEON__` still exposes only the five read-only keys.
- Browser checks on production at 1440x900, 390x844, 844x390 and 320x568: mandatory first-play name card with focus in the input, disabled button on short or refused names, refused bad word, refused duplicate (focus stays in the box), name and device token kept after reload, rename to another name and same-device own name, Escape and backdrop blocked on the mandatory card and allowed on the rename card, focus trap, header pill, Live Scores panel and YOUR SPOT row, Pigeon Enterprises own scroll, zero console errors, zero failed requests, no horizontal overflow and 44 px touch targets.
- Offline fallback checked with `/api/*` blocked: last list kept with one quiet line and recovery when the API returns; first-play offline accepts the name locally.
- Screenshots in `live-shots/` for desktop, phone, compact landscape and small phone; three Discord updates posted with screenshots; GitHub `main` synced to the same tree.

## [Unreleased] — Dusk Park Palette and Licensed Pixel Art (2026-12-31)

### Changed

- Recoloured the park window to match the page UI (colours sampled from `src/style.css`): deep indigo and violet sky bands with a warm gold glow on the horizon, a UI-gold sun/moon and halo, dusty-lavender clouds, navy and purple skyline buildings with gold lit windows, deep teal-green lawn, trees and hedge with gold rim light and gold-lit trunks, a warm brown cobbled path with gold top edges, navy/gold bench and bin, a gold lantern and glow, purple-grey flower-bed stones with UI-accent flowers, and gold particles, floaters, rings, tap marker and Golden Crumb. The pigeon accessories use the same gold, cream, ink, coral and violet values. Positions, sizes, hitboxes, layout, numbers and game logic are unchanged.
- Replaced the code-drawn hero pigeon with the licensed "Bird" sprite by rmazanek / inmenus (CC0 1.0): Idle Stand and Idle Peck rows, cropped and palette-swapped to the dusk, fed and cosmic palettes, drawn at 2× pixel-exact. Idle frames cycle slowly and Idle Peck frames follow the existing `peckP` timing; accessories (sunglasses, fedora, crowns, halo, tie, chain, scarf, diamond, aura) and the blink follow the sprite's head per frame.
- Replaced the code-drawn Pigeon Friends and Pigeon Army with the licensed "Pigeon (Blue Bird Rework)" sprite by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge) (CC-BY 4.0), palette-swapped to the dusk colours, drawn at 1× pixel-exact with the existing helmet and scarf overlays.
- Kept the park backdrop, props, event markers, particles, floaters, evolution accessories and UI icons drawn in code (no licensed set matched the fixed layout without clashing); the code-drawn pigeon body remains only as a fallback if a sprite fails to load.

### Added

- `assets/art/` with the game-ready sprites and the unchanged source sheets in `assets/art/source/`; `scripts/recolor-art.mjs` rebuilds them (crop and palette swap only).
- `CREDITS.md` pixel-art section (titles, authors, licences, source URLs, repo paths, modifications and checksums), in-game Settings art credit, and README art section.
- `tests/art.test.js`: checks the source sheets are the unchanged originals (SHA-256), the sprite sizes, the imports and the credits.

### Not changed

- Gameplay, tuning, saves, save seal, read-only production debug API, audio, controls, layout and reduced-motion behaviour.

## [Unreleased] — Security Hardening (2026-12-31)

### Fixed

- Closed cheats found with browser developer tools on the live build:
  - `window.__PIGEON__` exposed the live game state and mutating helpers in production, so `__PIGEON__.addCrumbs(1e12)`, `__PIGEON__.state.feathers = 500` and repeated `forceEvent('golden')` + `claimEvent()` gave unlimited crumbs, multiplier and Golden Crumbs. Production now exposes only frozen read-only copies (`getState`, `getStats`, `goldenPos`, `getAudioStatus`); mutating helpers exist only in the Vite dev server.
  - The `localStorage` save was unsigned, so editing crumbs, feathers, Golden Crumbs, upgrades, achievements, cosmetics or `lastSeen` (up to 8 hours of offline crumbs) loaded as a valid save. Saves now include an integrity seal (`_seal`, FNV-1a 64 checksum over every stored field in fixed key order). Edited or damaged seals are rejected with status `tampered` and the game starts fresh with the message "Save data was changed outside the game". Unsealed saves from older builds still load once and receive a seal on the next save.
- Checks that already held and stay in place: negative or oversized upgrade buys are rejected, Migration cannot run below 1,000,000 run crumbs, locked cosmetics cannot be equipped even after enabling the button in the DOM, save fields are clamped and filtered, and `__proto__` save payloads do not pollute objects.

### Changed

- Boot handling in `src/main.js` shows a specific message for a tampered save, separate from a damaged save.
- `README.md` and `AGENTS.md` document the save seal and the read-only production debug API.

### Tests

- `tests/save.test.js`: added tests that sealed saves round-trip, that editing any field or seal is rejected as `tampered`, that key reordering still verifies, and that legacy unsealed saves load once and are sealed on the next save.

### Not changed

- Gameplay, tuning, visuals, audio, controls and save fields are unchanged for normal players. Offline earnings, Migration, upgrades, events and mini-games work as before.

### Checks

- `npm test`: 66 tests pass (64 before; 2 new save-seal tests). `npm run build`: passes, emits `dist/assets/index-B6fgGY1Z.js`.
- Preview and live production (http sites): `window.__PIGEON__` exposes only `readOnly`, `getState`, `getStats`, `goldenPos` and `getAudioStatus`; snapshots are frozen and cannot change live state. A forged localStorage save (crumbs 1e15, 1000 feathers, 1000 Golden Crumbs, 1000 upgrade levels, achievements, aura, `lastSeen` 8 hours back) is rejected with "Save data was changed outside the game" and a fresh 0-crumb state. Legit play works: 20 keyboard pecks, buying Stronger Beak, audio starts on the first peck, and progress survives reload with a valid `_seal`. Unsealed legacy saves still load once and are resealed by autosave.
- Live production at 1440x900, 390x844, 844x390 and 320x568: zero console errors, zero failed requests, no horizontal overflow, all touch targets at least 44 px, focus stays inside modals, new music credit line present.
- Remaining limits (documented in `README.md`): the game has no server authority, so the seal stops casual save editing and console cheats, not a player who edits the game code or the device clock, or who strips the seal to imitate an older save.

## [Unreleased] — New Main Music (2026-12-31)

### Changed

- Replaced the looping background music with `assets/audio/music-napping-on-a-cloud.ogg` ("Napping on a Cloud" by congusbongus, CC0 1.0). The original OGG Vorbis file (1,595,355 bytes, stereo 44.1 kHz, about 4:08) is used unchanged.
- Removed the previous music file and every reference to the old track from `src/audio.js`, the in-game credit line, `CREDITS.md`, `README.md`, `AGENTS.md` and this changelog.
- All 10 sound effects and their files are unchanged. Lazy loading, first-gesture unlock, looping, the music and sound toggles, the volume sliders, saved settings and the fallback to silence are unchanged. `CREDITS.md` now names "Napping on a Cloud" by congusbongus, CC0 1.0, with the source page and unchanged-file note.

### Tests

- `tests/audio.test.js`: added a check that the music file exists, starts with `OggS`, is the original 1,595,355-byte file, is the track imported by `src/audio.js`, the old file is absent, all 10 sound effects remain, and `CREDITS.md` names the new track. 64 tests pass.

### Checks

- `npm test`: 64 tests pass.
- `npm run build`: passes and emits the new music file as a separate `.ogg` asset.
- Live production build `index-CuhvlYk8.js` at 1440x900, 390x844, 844x390 and 320x568: no audio before the first peck; music starts on the first peck, loops and advances; the new music file is served as `audio/ogg` and the old file is gone; zero console errors and zero failed requests.
- Fallback check on the live site (new music file blocked): music stays silent and the game stays playable with zero page errors.

## [Unreleased] — Licensed Audio (2026-12-31)

### Added

- Real, licensed audio in `assets/audio/`: looping music `music-napping-on-a-cloud.ogg` ("Napping on a Cloud" by congusbongus, CC0 1.0) and ten OGG sound effects under 60 KB: `sfx-peck.ogg`, `sfx-buy.ogg`, `sfx-event.ogg`, `sfx-golden.ogg`, `sfx-win.ogg`, `sfx-lose.ogg`, `sfx-evolution.ogg`, `sfx-achievement.ogg`, `sfx-migrate.ogg` and `sfx-click.ogg` (all CC0, from OpenGameArt creators).
- `CREDITS.md` with every track and sound, its author, licence, source page and format changes, plus the existing font credits.
- Settings → Audio with separate Music and Sound effects mute buttons (`aria-pressed`) and 0–100% volume sliders. Toggle and slider targets are at least 44 px tall. Choices apply immediately and are saved.
- Save fields `musicOn`, `musicVolume` and `soundVolume` alongside the existing `soundOn`. Old saves get defaults; an old save with `soundOn: false` keeps music muted. Reset all progress keeps all audio settings.
- `tests/audio.test.js`: 8 tests for audio defaults in saves, save/load round-trips, old-save compatibility, clamped hostile values, channel gains, zero-volume mute, master mute/unmute and the bundled music file.

### Changed

- `src/audio.js` no longer synthesizes sound with WebAudio. It plays the licensed OGG files through pooled `Audio` voices and one looping music element, with no audio before the first user interaction. Music starts on the first peck or tap.
- The top-bar speaker button now mutes or unmutes both channels together; the Settings "Sound" button keeps its `data-action="toggle-sound"` and now mutes sound effects only, with `data-action="toggle-music"` for music.
- Load-failure fallback: a missing or broken sound effect falls back to `sfx-click.ogg`; failed music stays silent. Playback errors are caught and never block play.
- `vite.config.js` sets `assetsInlineLimit: 0` so audio and fonts are always served as separate files.
- Bread Truck taps reuse the peck sound at varied rates; seagull shoo, error and old-lady claim reuse the click and golden files at different rates.
- Updated `README.md` and `AGENTS.md` for the audio engine, credits, settings and test count (64 tests).

### Checks

- `npm test`: 64 tests pass.
- `npm run build`: passes and emits 11 separate `.ogg` assets (music 1,595,355 bytes; every sound effect under 60,000 bytes).
- Live production at 1440x900, 390x844, 844x390 and 320x568: silent before the first gesture; music starts on the first peck and loops; peck, buy, event appear, golden crumb, win, lose, evolution, achievement, Migration and soft click each play their real file (all 11 audio files served with HTTP 200/206 and `audio/ogg`); volume sliders and mutes work, save and restore; audio controls are 44 px and labelled; no horizontal overflow; zero console errors and zero failed requests.
- Fallback check with the music and buy files blocked: the game stayed playable, music stayed silent, the buy sound fell back to the soft click, and there were zero page errors.

## [Unreleased] — Audit Round 1 (2026-12-31)

### Fixed

- **Economy guards:** upgrade levels are capped at 3000, all values at 1e150, and costs always return a finite number, so prices never display as 0 or Infinity. Max and x10 purchases respect the level cap; `buyUpgrade` rejects non-finite or fractional-invalid quantities. The old-lady buff now extends with `Math.max` instead of accidentally shortening a longer active buff.
- **Offline earnings edge cases:** clock moved backwards, missing/future `lastSeen` and `NaN` timestamps now give zero; idle income overflow is capped instead of turning into zero. A save with `lastSeen` of 0 no longer receives the 8-hour cap on load.
- **Save validation:** saves are validated field by field. Arrays and non-objects are rejected; oversized saves (over 64 KB) are treated as damaged; buff timestamps are limited to 60 seconds past load; upgrade levels are capped; unlock times are clamped; only known cosmetic IDs are allowed. Prototype pollution attempts in JSON cannot touch `Object.prototype`.
- **Save recovery messages:** a damaged save now shows "Save data was damaged", starts a fresh park and writes a clean save at once. Blocked or full storage shows "Saving unavailable" and "Save failed: storage blocked or full" while the game stays playable; the warning clears after a later save succeeds.
- **Version migration:** `migrateSave` upgrades version 0 (unversioned) saves by filling missing sections. Future-version saves are normalized field by field.
- **Crash recovery:** event screens are not restored after a crash, saved crumbs and buffs stay valid, and buffs past their end time stop affecting production.
- **Reset:** clears the evolution banner timer, last achievement check, evolution stage key and frenzy decay state, then saves a clean initial state.
- **Focus and keyboard:** Tab and Shift+Tab now stay inside open dialogs, Escape closes them and focus returns to the opener. Mini-games focus their main control when they start and focus "Back to pecking" when the result appears; finishing an event returns focus to the park.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, shaking, particles, confetti, drifting floaters, blinking, canvas rings and ambient canvas motion stop. CSS transitions and animations were already disabled.
- **Touch targets in phone landscape:** mini-game result buttons are 44 px tall (were 38 px) and seagull buttons are at least 44 px wide (one was 43 px) at 844x390 and 568x320.
- **Loop resilience and waste:** the frame loop now reschedules itself in `finally`, so one thrown update cannot freeze the game. Removed the duplicate 120 ms `setInterval` UI refresh, the empty `window.blur` listener, the duplicate `updateUI` function, the unused `updateStageChipUnused` stub and the unused `getFeathersForRunTotal` call in Migration.
- **Accessibility metadata:** the park canvas declares `aria-keyshortcuts="Space Enter"`; the Frenzy meter is now `role="meter"` with live `aria-valuenow` and `aria-valuetext`.

### Added

- Automated test suite using `node:test`: 56 tests covering economy math, upgrade costs and buying in x1/x10/Max, evolution thresholds, offline earnings, Migration and Feathers, events and both mini-games, achievements, save validation and migration, reset and number formatting.
- `npm test` and `npm run simulate` scripts.
- `CHANGELOG.md`; expanded `README.md` with economy rules, event tables, saving rules, accessibility notes, project structure and credits.
- `AGENTS.md` change workflow, code map and environment notes.

### Changed

- `scripts/simulate.mjs` now imports `getStats`, `getUpgradeCost`, `buyUpgrade`, `addCrumbs` and `getStageIndex` from the game, so tuning numbers cannot drift from production. It exports `simulateRun()` for tests and only prints when run directly. The 5 clicks/sec pace is unchanged (Intergalactic Bread Emperor at 24m 49s).
- `src/game.js` now owns pure event helpers: `pickEventType`, reward calculators for sandwich, golden crumb, bread truck and seagull, `claimRewardEvent`, and the old-lady/shopkeeper duration constants. `src/main.js` uses these helpers so tests cover the same code the game runs.
- Documentation credits bundled fonts (Pixelify Sans and Nunito, SIL Open Font License 1.1) and states that pixel art and sound are generated in code.

### Live checks

- Checked in the Freebuff cloud browser at 1440x900, 390x844, 844x390 and 320x568 on the production site: focus trap, keyboard peck, damaged-save recovery, blocked storage, offline cases (2h, 20h cap, clock back, missing timestamp), reduced motion, Seagull Invasion and Bread Truck flows, all modal views, and touch target sizes.
