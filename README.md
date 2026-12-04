# Trying Tile

A color puzzle. Make every tile red.

## How to play

- Click a tile to move it, and every tile in its row and column, one step along the rainbow (red, orange, yellow, green, blue, purple, then back to red).
- Right-click, long-press, or press Shift+Enter on a tile to step backward instead.
- The level number is exactly the fewest clicks that solve the puzzle. Solve it and the next level starts.
- In **Settings** you can pick a starting level, set the volume, and turn on numbers that show how many steps each tile is from red.

## Running locally

Sounds are loaded with `fetch`, which browsers block for `file://` pages, so serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Project layout

| Path | What it is |
| --- | --- |
| `index.html` | Page markup |
| `js/utilities.js` | Board size, colors, small helpers |
| `js/sound.js` | Click and win sounds, background music |
| `js/grid_square.js` | One tile: input, color, flip animation |
| `js/board.js` | The grid and the ripple from a click |
| `js/game.js` | Levels, scrambling, win detection, settings and instructions |
| `css/Sass/main.scss` | Styles (source) |
| `css/css/main.css` | Compiled styles, loaded by the page |

Rebuild the CSS after editing the SCSS:

```sh
npx sass --no-source-map css/Sass/main.scss css/css/main.css
```
