# Credits and licenses

PIGEON CLICKER uses real, freely licensed audio files, bundled locally in `assets/audio/`. No sound is generated in code, and no AI-generated audio is used.

## Music

**"Carefree"** — Kevin MacLeod ([incompetech.com](https://incompetech.com/))

- Licence: [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)
- Source page: <https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400037>
- File: `assets/audio/music-carefree.ogg` (loop)
- Changes: re-encoded from the original 256 kbps MP3 to OGG Vorbis at 56 kbps so it loads quickly on the web. The music itself is unchanged.
- Required credit: **"Carefree" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License. <http://creativecommons.org/licenses/by/4.0/>**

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

## Art and code

- All pixel art is drawn in code (`src/art.js`, `src/icons.js`, `src/pixel.js`). The favicon is original SVG.
- Built with [Vite](https://vite.dev/) as a development and build tool.
