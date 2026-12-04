# Trying Tile

A color puzzle. Make every tile red.

## How to play

- Click a tile to move it, and every tile on the lines through it, one step along the rainbow (red, orange, yellow, green, blue, purple, then back to red). On squares the lines are the row and column; on hexagons, the three straight lines through the tile; on triangles, the three bands of triangles it sits in, one along each edge direction.
- Right-click, long-press, or press Shift+Enter on a tile to step backward instead.
- Hover over a tile (or focus it with the keyboard) to see which tiles it will change.
- The level number is how many clicks scrambled the puzzle, so that many always solve it. Solve it and the next level starts.
- In **Settings** you can pick hexagons, squares or triangles, the side length (3 to 9), a starting level and the volume, and turn on numbers that show how many steps each tile is from red.

On most boards some sets of clicks cancel each other out, so a puzzle can sometimes be solved in fewer clicks than its level. The 6 x 6 square board is the one where every puzzle has a single solution, and there the level is exactly the fewest clicks; the instructions say which applies to the board you're on (`Grid.build` works it out).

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
| `js/utilities.js` | Colors, small helpers |
| `js/sound.js` | Click and win sounds, background music |
| `js/grid.js` | Board shapes: where tiles go and which tiles a click changes (no DOM, loads in Node too) |
| `js/grid_square.js` | One tile: input, color, spin animation |
| `js/board.js` | Tiles on the page, layout, highlight and the ripple from a click |
| `js/game.js` | Levels, scrambling, win detection, settings and instructions |
| `css/Sass/main.scss` | Styles (source) |
| `css/css/main.css` | Compiled styles, loaded by the page |

Rebuild the CSS after editing the SCSS:

```sh
npx sass --no-source-map css/Sass/main.scss css/css/main.css
```

The page loads its CSS and JS with a `?v=N` query string because the site sits
behind a CDN cache. After changing any of those files, raise the number in
`index.html` so visitors get the new copies.
