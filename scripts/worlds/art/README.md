# How the nine levels are drawn

Every picture in `assets/worlds/` is drawn by code in this folder, in a browser, and saved as sheets of small pictures. No picture came from the internet or an image service.

```bash
npm run worlds:art ink            # draw one level again
npm run worlds:art ink:hero,boss  # or only some of its sheets
npm run worlds:cards              # then make the picture on its card again
```

Needs Python with Playwright and Pillow, and Chrome.

| Level | Its drawings | What to cut out, and how big |
|---|---|---|
| Wet Ink | `wet.js` | `kit-ink.js` |
| Midnight Matinee | `reel.js` | `kit-cartoon.js` |
| The 8-Bit Climb | `climb.js` (`climb-rules.js` for its map) | `kit-climb.js` |
| Rush Hour | `rush.js` | `kit-poster.js` |
| Paper Creek | `pop.js` | `kit-paper.js` |
| The Blue Norther | `gale.js` | `kit-anime.js` |
| The Iron Triceratops | `iron.js` | `kit-finale.js` |
| The Quilting Bee | `puppets/quilt.c`, `quilt_place.py` | `puppets/build.py` |
| Piñata Drop | `puppets/pinata.c`, `shop.py` | `puppets/build.py` |

The last two are made in another way, described in [`puppets/README.md`](puppets/README.md).

- `core.js`, `golden.js`, `ink.js`, `paper.js` and `poster.js` are shared brushes: washes, cut paper, dot screens and so on. `export.html` is the page they are drawn in. `../export.py` runs it.
- A kit lists sheets. Each sheet has a size in game units, an anchor (where the feet are), and sets of pictures with names. The looks in `src/lib/worlds/looks/` ask for pictures by those names, and a test fails if one is missing.
- `pad` is an empty border around each picture, filled with its own edge. Tiles that touch need it, or a thin line shows between them.
- The two pixel levels are drawn at one dot per unit and stored three or four times larger, so they stay sharp.
- Keep every side of a sheet at 4096 dots or less. Older phones cannot show more.
- Rush Hour has words in its pictures, so its letters exist in English and Spanish. Do the same for any new drawn word.
- `fonts/` holds Bowlby One and its license (SIL Open Font License 1.1). It is only used to draw Rush Hour's letters; the app does not contain it.
