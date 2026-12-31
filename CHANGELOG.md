# Changelog

All notable changes to PIGEON CLICKER are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
