# PIGEON CLICKER

A pixel-art incremental clicker game. Help one scruffy street pigeon rise from zero crumbs to Intergalactic Bread Emperor.

**Play now:** https://pigeon-clicker-nhnd70.freebuff.site  
**Source:** https://github.com/CampbellOhlsen/pigeon-clicker

## Features

- Peck the pigeon to earn crumbs, fill Frenzy and evolve through 8 pigeon forms.
- 10 upgrades with x1, x10 and Max buy modes, plus Migration prestige and Feathers.
- 6 park events, including bread truck and seagull mini-games, golden crumbs and a shopkeeper.
- 13 achievements, offline earnings, automatic saving and licensed music and sound effects.
- Live Scores: a player count pill in the header, a live top-5 board with your own spot, and a player name card with name rules, unique names and a bad-word filter.
- Licensed pixel-art pigeons (hero and small pigeons: "Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge), CC-BY 4.0) in a late-dusk park palette matched to the page UI.
- Built with plain JavaScript, Canvas and CSS. No game engine and no runtime dependencies.

## How to play

- **Peck:** tap or click the pigeon, or focus the park and press **Space** or **Enter**. Fast pecks fill Frenzy (up to x1.50 click power).
- **Buy:** open Pigeon Enterprises, pick x1, x10 or Max, then choose an upgrade. Idle upgrades keep earning while the game is closed.
- **Park events:** claim sandwiches, the old lady's x2 buff (30s) and the Golden Crumb (+1% forever). The shopkeeper cuts production by 40% for 18s. Bread Truck and Seagull Invasion open mini-games.
- **Evolve:** run crumbs unlock 8 stages, each with a permanent production multiplier for that run.
- **Migrate:** at 1,000,000 run crumbs, reset the run for permanent Feathers and cosmetics.
- **Menus:** Trophies, Migration, Sound and Settings sit in the top bar. Settings explains the rules, sets music and sound effect mutes and volumes, and resets all progress (with a second confirmation tap).
- **Offline:** closing or hiding the game earns 50% of idle income, up to 8 hours. The welcome-back window reports what you earned.

## Economy rules

All production goes through `getStats()` in `src/game.js`, so the numbers on screen match the rewards the player receives.

**Global multiplier** = stage multiplier × (1 + 0.10 × feathers) × (1 + 0.01 × golden crumbs) × event multiplier.

- Old Lady Feeding Pigeons: ×2 for 30 seconds.
- Angry Shopkeeper: ×0.6 for 18 seconds.
- Both active together: ×1.2.

**Click power** = (1 + Stronger Beak level) × (1 + 0.12 × Faster Pecking level) × global multiplier × (1 + 0.05 × Frenzy).

- Frenzy has 10 pips. Each peck within 1.5s of the last adds one pip; pips decay every 190ms after the pause.
- Event and mini-game rewards use click and idle power *without* Frenzy.

**Crumbs per second** = sum of (level × upgrade cps) × global multiplier.

| Upgrade | Base cost | Cost × per level | Cps per level |
| --- | ---: | ---: | ---: |
| Stronger Beak | 15 | 1.17 | click +1 |
| Faster Pecking | 120 | 1.45 | click +12% |
| Breadcrumb Trail | 60 | 1.15 | 1 |
| Pigeon Friends |350 | 1.16 | 6 |
| Bread Dealer | 2,200 | 1.16 | 36 |
| Public Bin | 14,000 | 1.16 | 190 |
| Pigeon Army | 90,000 | 1.16 | 1,100 |
| Park Takeover | 600,000 | 1.16 | 6,500 |
| Citywide Network | 4,500,000 | 1.16 | 40,000 |
| Bread Dimension | 35,000,000 | 1.17 | 270,000 |

- Costs use the geometric series: cost(level, qty) = ceil(base × growth^level × (growth^qty − 1) / (growth − 1)).
- x1 buys one level, x10 buys ten and Max buys the largest affordable amount, up to 1000 levels per purchase. A defensive cap of 3000 total levels keeps every cost finite.

| Stage | Name | Run crumbs | Multiplier |
| ---: | --- | ---: | ---: |
| 1 | Scruffy Street Pigeon | 0 | ×1 |
| 2 | Well-Fed Pigeon | 500 | ×1.25 |
| 3 | Fancy Pigeon | 5,000 | ×1.6 |
| 4 | Business Pigeon | 50,000 | ×2 |
| 5 | Rich Pigeon | 500,000 | ×2.6 |
| 6 | Mafia Pigeon | 4,000,000 | ×3.4 |
| 7 | Royal Pigeon | 30,000,000 | ×4.5 |
| 8 | Intergalactic Bread Emperor | 250,000,000 | ×7.5 |

**Offline earnings** = floor(idle crumbs/sec × seconds away × 0.5), with seconds capped at 28,800 (8 hours). Temporary buffs do not apply offline. A clock moved backwards or a missing timestamp gives zero, never a negative balance.

**Migration** = floor(3 × √(run crumbs / 1,000,000)), available at 1,000,000 run crumbs. It resets crumbs, run crumbs, all upgrade levels and active buffs. It keeps Feathers, Golden Crumb bonus, lifetime records, achievements, best stage and stats. Each Feather gives +10% to clicks and idle income forever.

**Cosmetics** unlock with total Feathers: Crimson Scarf (3), Diamond Chain (12), Golden Halo (25), Star Aura (50). They are visual only and stay unlocked forever.

### Park events

| Event | Effect | Weight |
| --- | --- | ---: |
| Dropped Sandwich | Instant reward: max(35 × click, 45 × cps, 40) | 22 |
| Old Lady Feeding Pigeons | ×2 production for 30s | 22 |
| Angry Shopkeeper | −40% production for 18s (applied when the event appears) | 15 |
| Bread Truck | 8s mini-game: each tap pays max(1, 3 × click + 0.2 × cps). One or more taps counts as completed. | 16 |
| Seagull Invasion | 10s mini-game: shoo 5 gulls. Each pays max(1, 2 × click + 0.06 × cps). Win bonus: max(35 × (click + cps), 50). A loss steals floor(min(stash, max(12 × click, 8 × cps, 5))). | 12 |
| Golden Crumb | Tap the moving crumb (or the event button) for max(50 × click, 60 × cps, 25) and +1% production forever. | 14 |

The first event comes from the four friendly events (sandwich, old lady, golden crumb, bread truck). Later events can be any of the six, and the same event never appears twice in a row. Events appear every 34–52 seconds when none is active.

## Live Scores and player names

The game works fully without the live service. When the live service is off, unreachable or disabled at build time, the score board keeps the last list it saw, shows one quiet line ("Live scores are offline."), and hides the player count pill. The name card still works and saves the name on the device.

- **Player count pill:** the header row shows a green dot and `N PLAYING NOW` left of Trophies, where `N` is the number of distinct device tokens seen by the live service in the last 60 seconds. Each open, visible tab pings about every 25 seconds. The pill is hidden while the live service is off or has not answered yet.
- **Live Scores panel:** top of the right column above Pigeon Enterprises on desktop; between Pigeon Evolution and Pigeon Enterprises on phones. It shows a green LIVE tag, the top 5 rows (rank, square initial avatar, name, crumbs per second, best crumb stash) and a gold `YOUR SPOT` row pinned below with your rank, name, YOU chip, crumbs per second and current stash. Pigeon Enterprises keeps its own scroll. A visible tab posts its score about every 10 seconds; the board stores the best stash per name. Footer line: "Scores update live while you play." A small "Change name" control in the footer reopens the name card.
- **First-play name pick:** on first play a themed card asks for a player name before the park counts or saves progress. The name card traps keyboard focus, has no close button, and cannot be dismissed with Escape or the backdrop. On phones and other touch screens its controls are at least 44 px tall.
- **Name rules:** 3 to 16 characters; letters, numbers and spaces only; no space at the start or end. A bad-word filter runs in the browser and again on the Worker. It lowercases the name, strips spaces and punctuation, maps leetspeak (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s) and blocks common profanity, slurs and common variants. Refusals show `Pick a cleaner name.` A refused name never reaches the board or the save.
- **Unique names:** names are unique across all players, case-insensitive, checked by the Worker when the name is claimed. A random device token, created once and saved, owns the name, so the same device keeps its name (including a different capitalisation) and a taken name is refused with `That name is taken. Pick another.` while the text box keeps focus. Renaming releases the old name. A name that goes untouched for 60 days can be claimed by another device.
- **Save fields:** `playerName` and `deviceToken` are stored in the save and validated on load; old saves load with empty values and get the name card on first launch. "Reset all progress" keeps the device token and asks for a new name.
- **Live service:** the same Sites Worker (`worker.js`) serves `POST /api/presence` (device token; returns distinct tokens seen in the last 60 s) and `POST /api/scores` (device token, name, crumbs, crumbs per second; checks the name rules again, stores the best stash per name, returns top 5, your rank and the online count) and `OPTIONS` for CORS. Data is stored in the Cloudflare D1 database bound as `DB` (`worker/d1-store.js`), with rate limits per IP and per device token and a small request body cap. No login, no cookies and no personal data beyond the display name. No secrets are stored in the repo.
- **Build-time URL:** the client reads `VITE_LIVE_API_URL` at build time. Unset means `/api` on the same site; a full URL points at a standalone Worker; an empty value or `off` turns the live service off (pill hidden, one quiet line, name card works locally).
- **Friendly-board note:** a browser can claim any score or crumb stash. This is accepted for a friendly board; there are no replay checks and no server authority over game progress.

### Achievements (13)

First Peck, Crumb Collector (1,000 lifetime), Local Menace (100,000), Bread Baron (10,000,000), Public Enemy (reach Mafia Pigeon), Feathered Billionaire (1,000,000,000), Peck Enthusiast (250 pecks), Golden Tongue (5 Golden Crumbs), Upgrade Addict (50 upgrade levels), Empire Builder (own all 10 upgrade types), Migration Season (complete a Migration), Fashion Icon (unlock a cosmetic), Cosmic Authority (reach Intergalactic Bread Emperor).

## Audio

- The background music is **"Napping on a Cloud"** by congusbongus, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). All sound effects are CC0 from OpenGameArt creators. Every track and sound, with its author, licence, source page and any format changes, is listed in [`CREDITS.md`](CREDITS.md).
- Audio files are real OGG recordings and music bundled under `assets/audio/`. No sound is generated in code, and no AI-generated audio is used. Music is 1.60 MB; each sound effect is under 60 KB.
- Browser autoplay rules are respected: no audio plays before the first tap, click or key press. Music starts on that first interaction (the first peck) and loops. The top-bar speaker button mutes both channels.
- **Settings → Audio** has separate Music and Sound effects mute buttons (`aria-pressed`) and 0–100% volume sliders. Changes apply immediately and are saved in the save file. Reset all progress keeps these audio settings.
- If a sound effect fails to load, the engine falls back to the soft click. If the music file fails to load, the game stays silent but fully playable. Failures never throw or break gameplay.

## Art

- The park window is set at late dusk so it sits inside the dark navy, purple and gold UI: deep indigo and violet sky with a warm gold glow on the horizon, a UI-gold sun/moon with a gold halo, dusty-lavender clouds, navy and purple buildings with gold lit windows, deep teal-green trees, hedge and lawn with gold rim light, a warm brown and gold cobbled path, a gold lantern glow, and a grey-blue pigeon with lavender shadows and gold wing streaks. Colours come from the page CSS variables in `src/style.css`. Every prop keeps its exact position, size and behaviour.
- The hero pigeon is the licensed "Pigeon (Blue Bird Rework)" sprite by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge) (CC-BY 4.0), cropped to its right-facing side-view row and palette-swapped to the dusk, fed and cosmic colours. It is drawn at 2× with smoothing off; its three walk frames make an idle shuffle, and during a peck the walk frames freeze and the whole sprite lunges down in whole-pixel steps with the existing peck timing. The small Pigeon Friends and Pigeon Army birds use the same sheet in the dusk colours, drawn at 1×.
- All evolution accessories (cape, chain, tie, sunglasses, hat, crowns, cosmetics), the park backdrop and props, the event markers, particles, floaters and UI icons stay drawn in code. The old code-drawn pigeon body is kept only as a fallback if a sprite file fails to load. `assets/art/source/` holds the unchanged original sheets; `scripts/recolor-art.mjs` rebuilds the game files with a crop and palette swap only. No AI-generated art is used.
- Credits for every art file, author, licence, source link and modification are in [`CREDITS.md`](CREDITS.md) and in the in-game Settings credit line.
- With `prefers-reduced-motion: reduce`, the idle sprite uses its still first frame, particles, confetti, floaters and ambient motion stay off, and screen shake is disabled.

## Saving and recovery

- Save key: `pigeon-clicker-save-v1`, format version 1, in `localStorage`. A full save is about 700–1000 bytes and does not grow over time.
- Autosave runs every 4 seconds while the game is visible, and also on purchases, achievements, event results, migration, reset, hiding the tab and leaving the page.
- Saves are validated field by field: unknown fields and IDs are dropped, numbers are clamped to finite ranges, upgrade levels are capped, saved buffs can last at most 60 seconds past load, and a save inside the future or with no `lastSeen` timestamp earns no offline crumbs.
- Unversioned (version 0) saves are migrated by filling missing sections. Future-version saves are still normalized field by field, never trusted blindly.
- Every new save carries an integrity seal (`_seal`) computed from all stored fields in a fixed order. A save whose seal does not match, for example after editing `localStorage` in browser tools, is rejected with the "Save data was changed outside the game" message and a fresh run starts. Saves written before seals existed have no seal, still load once, and get a seal on their next save.
- A save that is not valid JSON, is not an object or is larger than 64 KB is treated as damaged: the game starts fresh, tells the player with the "Save data was damaged" message and writes a fresh save.
- If browser storage is blocked or full, the game stays playable and shows "Saving unavailable" once plus "Save failed: storage blocked or full" in the shop footer. The message goes away after a later save succeeds.
- A crash during an event loses only the event screen: events are not persisted in the save, saved crumbs and buffs stay valid, and buff end times are clamped when the save loads.
- Audio preferences saved in the save: `soundOn`, `musicOn`, `musicVolume` and `soundVolume` (0–100). Old saves without the new fields default to music on at 60% and sound at 80%; an old save with `soundOn: false` keeps music muted too.
- "Reset all progress" asks for a second tap, clears the save, and starts a fresh run while keeping the audio settings.

## Accessibility and controls

- Focus the park and press **Space** or **Enter** to peck; with a Golden Crumb active this catches it. Tab and Shift+Tab stay inside open dialogs; Escape closes them and focus returns to the button that opened it.
- Mini-games move focus to their main control and then to "Back to pecking" when the result shows.
- Touch controls are at least 44×44 px on touch screens, including mini-game buttons in compact landscape.
- The park canvas blocks page scroll, text selection and the long-press context menu; it also uses `touch-action: none`.
- With `prefers-reduced-motion: reduce`, CSS animation and transitions stop, and the game turns off screen shake, particles, confetti, drifting floaters, blinking and ambient canvas motion.
- The Frenzy meter exposes `role="meter"` with its current value and text.
- Settings audio controls are labelled: the Music and Sound effects buttons show ON/OFF with `aria-pressed`, volume sliders are 44 px tall with `aria-valuetext`, and arrow keys adjust a focused slider. The top-bar speaker button reports "Mute sound" or "Turn sound on".

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run build      # production build in dist/
npm test           # 108 Node tests: economy, saves and save integrity, offline, events, achievements, reset, audio settings, art assets, simulation, formatting, name rules, Live Scores, the Worker handler and modal heading layout
npm run simulate   # tuning runs at 0, 2 and 5 clicks/sec (2 hours of game time)
```

- Tests use the built-in `node:test` runner (Node 20+; developed on Node 24). No test dependencies.
- Live Scores build-time setting: `VITE_LIVE_API_URL=/api npm run build` (the default when unset), a full Worker URL for a separately hosted Worker, or `off` to disable live scores.
- The simulation imports the same `getStats`, `getUpgradeCost`, `buyUpgrade` and `addCrumbs` functions as the game. At 5 clicks/sec it reaches Intergalactic Bread Emperor in 24m 49s.
- `window.__PIGEON__` is a debug API for automated checks; it is not linked from the UI. Production builds expose read-only frozen copies only (`readOnly`, `getState()`, `getStats()`, `goldenPos()`, `getAudioStatus()`), so a console user cannot give themselves crumbs or change live state. The mutating helpers (`peck`, `buy`, `addCrumbs`, `forceEvent`, `claimEvent`, `openModal`, `reset`, `finishEvent`, `migrateNow`, `save`) and live `state`/`runtime` getters exist only in the local dev server (`npm run dev`).
- PIGEON CLICKER is a single-player game that runs fully in the browser, with no server authority. The save seal and the read-only production debug API stop casual console and save-editing cheats. A player who edits the game code or the device clock can still change their own copy.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/game.js` | Pure game rules: tuning tables, production math, upgrades, evolution, offline earnings, Migration, events and mini-game rewards, achievements, save validation (including player name and device token) and migration |
| `src/main.js` | DOM rendering, input, modals, mini-game UI, frame loop, autosave, error messages, name card and Live Scores UI |
| `src/live.js` | Live Scores client (presence ping, score post, offline fallback), name input evaluation and the name claim gate |
| `src/art.js` | Late-dusk park background cache (code-drawn, UI palette), licensed pigeon sprites, scene rendering, particles and floaters |
| `src/icons.js`, `src/pixel.js` | Pixel icon set and drawing helpers |
| `src/audio.js` | Licensed audio engine: looping music, pooled effects, autoplay unlock, volume/mute syncing and load-failure fallback |
| `assets/audio/` | Real licensed OGG files: `music-napping-on-a-cloud.ogg` and `sfx-*.ogg` sound effects |
| `assets/art/` | Game-ready licensed pigeon sprites (`hero-pigeon-*.png`, `small-pigeon-dusk.png`) and the unchanged source sheets in `assets/art/source/` |
| `src/format.js` | Number, rate, duration, percent and multiplier formatting |
| `src/style.css` | Layout, theme, phone/landscape rules, touch targets and reduced motion |
| `index.html` | Static page shell, landmarks, ARIA attributes and modal container |
| `scripts/simulate.mjs` | Tuning simulation exported for tests and runnable from the CLI |
| `scripts/recolor-art.mjs` | Rebuilds the licensed pixel-art sprites (crop + palette swap) from `assets/art/source/` |
| `tests/` | Automated tests for economy, saves, offline earnings, events, achievements, reset, audio, art assets, simulation, formatting, name rules, Live Scores client, Worker handler and modal heading layout at 320 and 390 px |
| `worker.js`, `worker/live.js`, `worker/d1-store.js`, `worker/names.js` | Sites Worker: serves `dist/` and the `/api/presence` and `/api/scores` routes; the live handler with an in-memory store for tests, the D1 store and the shared name rules |
| `worker/index.js`, `worker/wrangler.toml`, `worker/README.md` | Optional standalone Cloudflare Worker entry, config and deploy notes for the live service |
| `freebuff-site.json` | Sites deploy manifest (Worker entry, modules and `dist/` assets) |
| `CREDITS.md`, `AGENTS.md`, `CHANGELOG.md` | Audio/font credits and licences, working rules and change history |

## Deploying

The live site is a static build served by the Sites Worker (`worker.js`), which also handles `/api/presence` and `/api/scores` with the D1 database bound as `DB` (the binding is already attached to the preview and production environments). Run `npm run build`, deploy `dist/` with `freebuff-site.json` (preview first, then production), check the live site, and post the update to Discord. See `AGENTS.md` for the standing workflow and `worker/README.md` for the live service and standalone Worker deploy notes.

## Credits and licenses

Full details for every file, including authors, licences, source links and format changes, are in [`CREDITS.md`](CREDITS.md).

- **Music:** "Napping on a Cloud" by congusbongus, CC0 1.0 (public domain dedication), <https://opengameart.org/content/napping-on-a-cloud>. The original OGG Vorbis file is used unchanged.
- **Sound effects:** CC0 1.0 from OpenGameArt: farfadet46 (peck pop), Spring Spring (purchase jingle), Robin Lamb (chimes), Fupi (Plingy Coin and Win Jingle), 0new4y (lose trumpet), congusbongus (evolution chime), mdkieran (achievement), Kenney / kenney.nl (soft UI click).
- **Pixel art (hero pigeon and small pigeons):** "Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge), CC-BY 4.0, <https://opengameart.org/content/pigeon-blue-bird-rework>. Hero: cropped to the right-facing side-view row and palette-swapped to the dusk, fed and cosmic colours. Small pigeons: palette-swapped to the dusk colours (`scripts/recolor-art.mjs`).
- **Pixel art (earlier hero source, no longer drawn by the game):** "Bird" by rmazanek / inmenus, CC0 1.0, <https://opengameart.org/content/bird-2>. Kept unchanged in `assets/art/source/`.
- **Fonts:** **Pixelify Sans** and **Nunito** are bundled locally from Google Fonts under the SIL Open Font License 1.1.
- The park backdrop and props, evolution accessories, event markers, particles and UI icons (`src/art.js`, `src/icons.js`, `src/pixel.js`) are drawn in code. The favicon is original SVG.
- Built with [Vite](https://vite.dev/) as a development and build tool.
