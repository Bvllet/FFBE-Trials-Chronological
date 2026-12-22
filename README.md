https://bvllet.github.io/FFBE-Trials-Chronological/

## Saltlantern

`game/` holds an original pixel art, turn-based roguelike. Open `game/index.html` in a browser; there is nothing to install or build.

| File | What it holds |
| --- | --- |
| `data.js` | Heroes, skills, foes, bosses, charms, items, events. Start here to add content. |
| `engine.js` | The rules: map, battles, shops, rewards. No drawing. |
| `sprites.js`, `scenes.js` | All art, painted in code |
| `audio.js` | Music and sound effects, made in the browser |
| `ui.js`, `style.css` | Screens, input and animation |
| `test.mjs` | `node game/test.mjs` plays full runs with a bot and prints win rates |

To use your own hero art, put `custom/<heroId>.png` inside `game/`: six equal frames in a row (idle, idle 2, strike, cast, guard, down), facing left. That folder is ignored by git, so the art stays on your machine.

To add a foe: add an entry to `FOES`, put it in a `PACKS` list, and give it a painter in `FOE_ART`.
