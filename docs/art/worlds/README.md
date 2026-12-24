# Seven levels, seven art styles (2026-12-23)

Drawing code for the level plan in the Project file `claude/LEVELS.md`. Not part of the app.

| File | What it is |
|---|---|
| `js/climb-rules.js` | The rules of the 8-bit climb, with a robot player. No drawing in it |
| `js/climb.js` | The climb's sprites, tower, sounds and tune |
| `js/wet.js` | Level 1, Wet Ink |
| `js/reel.js` | Level 2, Midnight Matinee |
| `js/rush.js` | Level 4, Rush Hour |
| `js/pop.js` | Level 5, Paper Creek |
| `js/gale.js` | Level 6, The Blue Norther |
| `js/iron.js` | Level 7, The Iron Triceratops |
| `js/core.js`, `golden.js`, `paper.js`, `ink.js`, `poster.js` | Shared helpers from the earlier showdown |
| `film.py` | Steps the clock, takes every frame and makes a 10-second film |
| `site/build.py` | Writes the page. The words live in the list at the top |

## Run it
1. Fonts are not stored here. Get these from the `@fontsource` packages (all open license) and put the `.woff2` files in `fonts/`: Atkinson Hyperlegible Next 400 and 700, Bowlby One, Chango, Dela Gothic One, Gochi Hand, Grandstander 800, Limelight, National Park 800, Pixelify Sans 700.
2. Make the films (needs Python with Playwright, and ffmpeg): `mkdir clips`, then for example `python3 film.py wet ink 3.15 30`. The arguments are the script, the film's name, the second to use for the still picture, and how much to compress (higher is smaller). The set on the page: `wet ink 3.15 30`, `reel cartoon 4.6 30`, `rush poster 4.05 31`, `pop paper 4.2 27`, `gale anime 2.45 27`, `iron finale 4.8 28`.
3. Copy `js/climb-rules.js`, `js/climb.js`, `clips/` and `fonts/` into `site/`, add the small pictures for the top of the page in `site/tiles/` (640 by 432, one per level, and `climb.png`), and run `python3 site/build.py`.
4. Open `site/index.html` through any small web server.

Everything is original and drawn by code. No image tool, no reference pictures, no outside art.
