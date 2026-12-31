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

**"Bird"** — rmazanek (inmenus)

- Licence: [CC0 1.0 Universal (public domain dedication)](https://creativecommons.org/publicdomain/zero/1.0/)
- Source page: <https://opengameart.org/content/bird-2> (also <https://inmenus.itch.io/bird>)
- Original file: `assets/art/source/rmazanek-bird_v001_blue_and_yellow.png` — 528×256, 11×8 cells of 48×32, 18,727 bytes, SHA-256 `a33f9c6e6daeb6580386c0341655b8c8b880e742ca61ccb0d9bf5c11ade050b7`. Bytes unchanged (downloaded from <https://opengameart.org/sites/default/files/bird_v001_blue_and_yellow.png>).
- Files used by the game: `assets/art/hero-pigeon-dusk.png`, `assets/art/hero-pigeon-fed.png`, `assets/art/hero-pigeon-cosmic.png` — 528×64 each, 11×2 cells: Idle Stand and Idle Peck.
- Changes (modification): cropped to the Idle Stand (row 2) and Idle Peck (row 3) animation rows, then palette swap only:
  - blue body → grey-blue (`#6c7ca8`; fed `#6c84b8`; cosmic `#4e4cb0`), light blue → crisp light grey-blue (`#96a8d0`; fed `#a6bee8`; cosmic `#7775e6`), dark blue → lavender-navy shadows (`#4a4a78`; fed `#3c3a68`; cosmic `#2b2a6a`)
  - yellow wing streaks → UI gold rim light (`#ffd23f`) and UI gold highlight (`#fff1a6`)
  - golden breast → lavender (`#9a8cd2`; fed `#b4a8e8`; cosmic `#b9b5ff`)
  - beak and feet → warm gold (`#f0b85c` / `#b87a28`), eye white → UI cream (`#fff3d6`), dark lines → UI ink (`#17131f`)
  - the exact per-colour map is in `scripts/recolor-art.mjs`.
- In the game: drawn at 2× with image smoothing off (pixel-exact). Idle Stand frames cycle for the idle and blink stays procedural; Idle Peck frames follow the existing peck timing (`peckP`).
- Credit: **"Bird" by rmazanek / inmenus** (CC0 1.0; credit is not required by the licence, given with thanks).

### Small pigeons (Pigeon Friends and Pigeon Army)

**"Pigeon (Blue Bird Rework)"** — Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge)

- Licence: [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) (the source page also offers CC-BY 3.0 and OGA-BY 3.0; PIGEON CLICKER uses CC-BY 4.0)
- Source page: <https://opengameart.org/content/pigeon-blue-bird-rework>
- Original file: `assets/art/source/antumdeluge-pigeon.png` — 96×128, 3×4 cells of 32×32, 1,201 bytes, SHA-256 `fd0f43089a24cbaef92112ddf590c8e928632e6b61d72930980b5e6c34fcc0b7`. Bytes unchanged (downloaded from <https://opengameart.org/sites/default/files/pigeon.png>).
- File used by the game: `assets/art/small-pigeon-dusk.png` — 96×128.
- Changes (modification): palette swap only, to match the dusk park: greys → blue-grey/lavender ramp, purple-grey wing bar → lavender, green neck → UI mint/teal (`#6fe3c0`, `#58b9a8`), orange feet and beak → warm gold, reds → UI coral/red, whites → UI cream, blacks → UI ink. No pixel moved or redrawn. Exact map in `scripts/recolor-art.mjs`.
- In the game: right-facing side view (row 1) drawn at 1×, pixel-exact. Its three frames make a small shuffle in place; the existing helmet and scarf overlays stay on top.
- Credit: **"Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge)**, licensed CC-BY 4.0, modified (palette swap), source: <https://opengameart.org/content/pigeon-blue-bird-rework>.

### Drawn in code (kept)

- The park backdrop and props in `src/art.js` (sky bands, sun, clouds, far and near skyline, lawn, trees, hedge, cobbled path, bench, bin, lamp, flower bed, tiny lawn flowers, particles, floaters, Golden Crumb, tap ring, event markers and park extras such as bunting, portal, satellite and falling leaves) are still drawn in code. No licensed CC0/CC-BY pixel-art set matched the fixed 480×270 layout and the prop positions and sizes, and mixing unrelated sets would clash with the sprite pigeons. They were recoloured to the same late-dusk palette.
- The code-drawn pigeon body in `src/art.js` remains only as a fallback if a sprite file fails to load. Evolution accessories (cape, chain, tie, sunglasses, hat, crowns, scarf, diamond chain, halo and star aura) stay code-drawn and sit on the licensed sprite.
- Upgrade, event, achievement and cosmetic icons (`src/icons.js`) and the favicon (original SVG) are drawn in code.
- Palette source: the page UI colours in `src/style.css` (`--ink #17131f`, `--panel #2a2440`, `--panel-2 #342d4f`, `--panel-3 #3e365e`, `--edge #4a416c`, `--cream #fff3d6`, `--muted #a99bc4`, `--gold #ffd23f`, `--gold-l #fff1a6`, `--gold-d #c88a24`, `--coral #ff6b5e`, `--mint #6fe3c0`, `--sky #7bdcff`, `--violet #a78bfa`, `--red #e2464f`).

## Code and tools

- Built with [Vite](https://vite.dev/) as a development and build tool.
