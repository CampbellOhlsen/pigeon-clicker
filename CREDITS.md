# Credits and licenses

PIGEON CLICKER uses real, freely licensed audio files, bundled locally in `assets/audio/`. No sound is generated in code, and no AI-generated audio is used.

## Music

**"Napping on a Cloud"** — congusbongus

- Licence: [CC0 1.0 Universal (public domain dedication)](https://creativecommons.org/publicdomain/zero/1.0/)
- Source page: <https://opengameart.org/content/napping-on-a-cloud>
- File: `assets/audio/music-napping-on-a-cloud.ogg` (loop)
- Changes: none. The original OGG Vorbis file (1,595,355 bytes, stereo 44.1 kHz, about 4:08) is used as downloaded.
- Credit: **"Napping on a Cloud" by congusbongus** (CC0 1.0; credit is not required by the licence, but it is given here with thanks).

## Sound effects

All sound effects are released under [CC0 1.0 Universal (public domain dedication)](https://creativecommons.org/publicdomain/zero/1.0/). Credit is not required by the licence, but every creator is credited here.

| Game sound | File | Source sound and page | Author | Licence | Changes |
| --- | --- | --- | --- | --- | --- |
| Peck | `assets/audio/sfx-peck.ogg` | "Bubbles 'pop'" — <https://opengameart.org/content/bubbles-pop> | farfadet46 | CC0 1.0 | Renamed; audio unchanged. |
| Upgrade buy | `assets/audio/sfx-buy.ogg` | "Purchasing Sound Effect" — <https://opengameart.org/content/purchasing-sound-effect> | Spring Spring | CC0 1.0 | Re-encoded from WAV to OGG Vorbis at 64 kbps. |
| Event appear | `assets/audio/sfx-event.ogg` | "chimes.ogg" from "UI Sound Effects (Button Clicks, User Feedback, Notifications)" — <https://opengameart.org/content/ui-sound-effects-button-clicks-user-feedback-notifications> | Robin Lamb | CC0 1.0 | Renamed; audio unchanged. |
| Golden crumb | `assets/audio/sfx-golden.ogg` | "Plingy Coin" — <https://opengameart.org/content/plingy-coin> | Fupi | CC0 1.0 | Re-encoded from WAV to OGG Vorbis at 64 kbps. |
| Mini-game win | `assets/audio/sfx-win.ogg` | "WinBanjo.ogg" from "Win Jingle" — <https://opengameart.org/content/win-jingle> | Fupi | CC0 1.0 | Renamed; audio unchanged. |
| Mini-game lose | `assets/audio/sfx-lose.ogg` | "Game Over Trumpet SFX" (`losetrumpet.ogg`) — <https://opengameart.org/content/game-over-trumpet-sfx> | 0new4y | CC0 1.0 | Renamed; audio unchanged. |
| Evolution | `assets/audio/sfx-evolution.ogg` | "New thing get!" — <https://opengameart.org/content/new-thing-get> | congusbongus | CC0 1.0 | Re-encoded from OGG to 64 kbps OGG Vorbis. |
| Achievement | `assets/audio/sfx-achievement.ogg` | "Achievement" — <https://opengameart.org/content/achievement> | mdkieran | CC0 1.0 | Re-encoded from WAV to 64 kbps OGG Vorbis. |
| Migration prestige | `assets/audio/sfx-migrate.ogg` | "WinStrings.ogg" from "Win Jingle" — <https://opengameart.org/content/win-jingle> | Fupi | CC0 1.0 | Renamed; audio unchanged. |
| Soft UI click | `assets/audio/sfx-click.ogg` | "click_001.ogg" from "Interface Sounds" — <https://opengameart.org/content/interface-sounds> | Kenney ([kenney.nl](https://kenney.nl/)) | CC0 1.0 | Renamed; audio unchanged. |

Playback notes:

- The Bread Truck tap reuses `sfx-peck.ogg` at varied playback rates.
- Shooing a seagull reuses `sfx-click.ogg` at a higher playback rate.
- A failed upgrade click and the old-lady claim reuse `sfx-click.ogg` and `sfx-golden.ogg` at different playback rates.
- If an audio file fails to load, sound effects fall back to `sfx-click.ogg` and music stays silent. The game continues normally.

## Fonts

- **Pixelify Sans** — bundled locally from [Google Fonts](https://fonts.google.com/specimen/Pixelify+Sans) under the [SIL Open Font License 1.1](https://openfontlicense.org/). Files: `src/assets/fonts/pixelify-sans-latin.woff2`.
- **Nunito** — bundled locally from [Google Fonts](https://fonts.google.com/specimen/Nunito) under the [SIL Open Font License 1.1](https://openfontlicense.org/). Files: `src/assets/fonts/nunito-latin.woff2`.

## Pixel art

PIGEON CLICKER's hero pigeon and its small park pigeons are real, hand-made pixel-art sprites with clear licences. No AI-generated art is used. The unchanged source sheets are kept in `assets/art/source/`. The game-ready files in `assets/art/` are produced by `scripts/recolor-art.mjs` with a crop and a palette swap only; no pixel is moved, scaled or redrawn.

### Hero pigeon

**"Pigeon (Blue Bird Rework)"** — Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge)

- Licence: [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) (the source page also offers CC-BY 3.0 and OGA-BY 3.0; PIGEON CLICKER uses CC-BY 4.0)
- Source page: <https://opengameart.org/content/pigeon-blue-bird-rework>
- Original file: `assets/art/source/antumdeluge-pigeon.png` — 96×128, 3×4 cells of 32×32, 1,201 bytes, SHA-256 `fd0f43089a24cbaef92112ddf590c8e928632e6b61d72930980b5e6c34fcc0b7`. Bytes unchanged (downloaded from <https://opengameart.org/sites/default/files/pigeon.png>).
- Files used by the game: `assets/art/hero-pigeon-dusk.png`, `assets/art/hero-pigeon-fed.png`, `assets/art/hero-pigeon-cosmic.png` — 96×32 each, 3×1 cells of 32×32: the right-facing side-view row (row 1), a three-frame walk cycle.
- Changes (modification): cropped to the right-facing side-view row (row 1) and palette swap only. The dusk colours match the small pigeons below; well-fed and above uses a brighter blue-grey, lavender and mint palette; the cosmic form uses the existing cosmic palette language. The exact per-colour maps are in `scripts/recolor-art.mjs`.
- In the game: drawn at 2× with image smoothing off (pixel-exact). The three walk frames make an idle shuffle; during a peck (`peckP`) the walk frames freeze and the whole sprite lunges down in whole-pixel steps with the same timing; the blink stays procedural. Accessories (sunglasses, fedora, crowns, halo, tie, chain, scarf, diamond, aura) follow the sprite's head per frame.
- Credit: **"Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge)**, licensed CC-BY 4.0, modified (cropped and palette swap), source: <https://opengameart.org/content/pigeon-blue-bird-rework>.

### Small pigeons (Pigeon Friends and Pigeon Army)

**"Pigeon (Blue Bird Rework)"** — Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge)

- Licence: [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Source page and original file: the same `assets/art/source/antumdeluge-pigeon.png` sheet as the hero pigeon above (unchanged bytes, same SHA-256).
- File used by the game: `assets/art/small-pigeon-dusk.png` — 96×128 (the whole sheet).
- Changes (modification): palette swap only, to match the dusk park: greys → blue-grey/lavender ramp, purple-grey wing bar → lavender, green neck → UI mint/teal (`#6fe3c0`, `#58b9a8`), orange feet and beak → warm gold, reds → UI coral/red, whites → UI cream, blacks → UI ink. No pixel moved or redrawn. Exact map in `scripts/recolor-art.mjs`.
- In the game: right-facing side view (row 1) drawn at 1×, pixel-exact. Its three frames make a small shuffle in place; the existing helmet and scarf overlays stay on top.
- Credit: **"Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge)**, licensed CC-BY 4.0, modified (palette swap), source: <https://opengameart.org/content/pigeon-blue-bird-rework>.

### Earlier hero source (no longer drawn by the game)

**"Bird"** — rmazanek (inmenus)

- Licence: [CC0 1.0 Universal (public domain dedication)](https://creativecommons.org/publicdomain/zero/1.0/)
- Source page: <https://opengameart.org/content/bird-2> (also <https://inmenus.itch.io/bird>)
- Original file: `assets/art/source/rmazanek-bird_v001_blue_and_yellow.png` — 528×256, 11×8 cells of 48×32, 18,727 bytes, SHA-256 `a33f9c6e6daeb6580386c0341655b8c8b880e742ca61ccb0d9bf5c11ade050b7`. Bytes unchanged (downloaded from <https://opengameart.org/sites/default/files/bird_v001_blue_and_yellow.png>).
- This sheet was the hero pigeon in earlier builds. It stays in `assets/art/source/` and is credited with thanks, but the game no longer draws it.

### Drawn in code (kept)

- The park backdrop and props in `src/art.js` (sky bands, sun, clouds, far and near skyline, lawn, trees, hedge, cobbled path, bench, bin, lamp, flower bed, tiny lawn flowers, particles, floaters, Golden Crumb, tap ring, event markers and park extras such as bunting, portal, satellite and falling leaves) are still drawn in code. No licensed CC0/CC-BY pixel-art set matched the fixed 480×270 layout and the prop positions and sizes, and mixing unrelated sets would clash with the sprite pigeons. They were recoloured to the same late-dusk palette.
- The code-drawn pigeon body in `src/art.js` remains only as a fallback if a sprite file fails to load. Evolution accessories (cape, chain, tie, sunglasses, hat, crowns, scarf, diamond chain, halo and star aura) stay code-drawn and sit on the licensed sprite.
- Upgrade, event, achievement and cosmetic icons (`src/icons.js`) and the favicon (original SVG) are drawn in code.
- Palette source: the page UI colours in `src/style.css` (`--ink #17131f`, `--panel #2a2440`, `--panel-2 #342d4f`, `--panel-3 #3e365e`, `--edge #4a416c`, `--cream #fff3d6`, `--muted #a99bc4`, `--gold #ffd23f`, `--gold-l #fff1a6`, `--gold-d #c88a24`, `--coral #ff6b5e`, `--mint #6fe3c0`, `--sky #7bdcff`, `--violet #a78bfa`, `--red #e2464f`).

## Code and tools

- Built with [Vite](https://vite.dev/) as a development and build tool.
