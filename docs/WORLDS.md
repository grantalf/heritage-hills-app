# The seven drawn rescue levels

Written 2026-12-24. Plain language first, for the board and the founder. Then how to change things, where they are, how they were checked, and what is not verified.

## What it is
Seven short rescue levels, each drawn in its own art style, each about one to three minutes long. Dilly the armadillo runs, jumps and rescues caged critters. All seven are built and in the app. **Since 2026-12-24 all seven are switched on, so the founder can try them.** The app is still a private draft, so no neighbor sees them. Before the first real release, choose each switch again on purpose, then set `JUST_TRYING` to false in the same file. Until then the code checks refuse a build for neighbors.

| # | Level | Where on the map | Drawn like | The trick | The monster | Who is freed |
|---|---|---|---|---|---|---|
| 1 | Wet Ink | The Mighty Bridge | Pen and watercolor | Paint the missing pieces of the bridge | The Big Smudge | Cottontails |
| 2 | Midnight Matinee | Frontier Trail | 1930s-style cartoon | Jump on the beat, then run on the record | The Gramoghoul | Cottontails |
| 3 | The 8-Bit Climb | To the Big City | 1980s-style pixel game | Climb up instead of across | Blackout | Bats |
| 4 | Rush Hour | The Roaring Wall | Three-ink concert poster | It runs by itself; just jump | Gridlock | Raccoons |
| 5 | Paper Creek | The Creek | Pop-up book | Hop between two pages, pull tabs | The Fortune Teller | A heron and monarchs |
| 6 | The Blue Norther | Lookout Hill | Anime | Glide on the wind | The Norther | Cardinals and blue jays |
| 7 | The Iron Triceratops | The statue | Pixel art with real light | Let the statue crash into a stone, then run up its back | The Iron Triceratops | Everyone |

- **Where to find them:** More > Critter Rescue shows the list. The storybook map also opens each one at its place.
- **Nobody can lose.** A fall goes back a little. On Gentle, falling twice in the same gap makes a bridge appear.
- **Gentle and Classic,** sound and music switches, **"Watch it play"** for anyone who cannot use the buttons, English and Spanish.
- **A stamp and a fact** for every kind of critter set free. A stamp is not a field guide sighting (D-072).

## How to release a level
Open `src/lib/worlds/release.ts`. Each level has one word:

| Write | What happens |
|---|---|
| `'off'` | Nobody sees it. |
| `'on'` | Everybody sees it. |
| `'2027-03-01'` | Everybody sees it from the start of that day, Austin time. |

- Change the word, run `npm run check`, and release the app as usual.
- **Dates are the easy way to do a series.** Put a date on each level once. Phones that already have the app open each level on its day, with no new download.
- A typing mistake keeps the level off. It can never release one by accident.
- While the app is a draft (`expo.extra.demo` in `app.json` is true), levels that are off still show, with a "Not out yet" tag, so they can be tried.
- While none is out, neighbors see only the Frontier Trail, and the map does not mention the others. The Roaring Wall says its mission is coming later.
- When the app has a real backend, move these words there. Then a level can be switched without a new version of the app.

## Tone and safety
The rules of the first level hold (see `BRAWLER.md`): made-up monsters that go poof, no blood, no human or animal enemies, critters never hurt, nothing at the school, homes or the garden (D-056, D-072, D-073). All characters, tunes and pictures are our own. The words never name another game, film or studio.

**Flashing.** `npm run worlds:flash` plays every level and counts flashes the way the checkers for television do (WCAG 2.3.1: never more than three in a second). The most in any level is 1.5.
**Reduce Motion.** With the phone's setting on, nothing shakes and the far hills stay still. Checked in tests.

## Privacy
The levels collect nothing, need no account and contact no outside service. Stamps, the most things found, and the settings stay on the phone, in the same place as the first level's. "Download my information" includes them and "Delete my information" erases them.

## How it is built
The rules know nothing about drawing. The looks turn the game into a plain list of pictures, back to front. Two painters show that list: a canvas in browsers, plain views on phones. No game library (D-057).

| Path | What it holds |
|---|---|
| `src/lib/worlds/release.ts` | **The release switches.** |
| `src/lib/worlds/catalog.ts` | Names, stories, tips, monsters, critters and colors, in English and Spanish. |
| `src/lib/worlds/across.ts`, `core.ts`, `tricks.ts` | Rules of the six levels that go across, and each one's trick and monster. |
| `src/lib/worlds/across-levels.ts` | Where every platform, ghoul and hidden thing is. |
| `src/lib/worlds/climb.ts` | Rules and map of the climb. |
| `src/lib/worlds/looks/` | One file per level: which picture goes where. |
| `src/lib/worlds/news.ts` | The line under the picture, and which sound goes with what. |
| `src/lib/worlds/music.ts` | The seven tunes, written as notes, and the small synthesizer that plays them. |
| `src/lib/worlds/session.ts` | One game in progress; "Watch it play"; the photo on the rescue card. |
| `src/lib/worlds/robot.ts` | The robot player for tests and recordings. |
| `src/components/worlds/` | The screen parts: level card, page, game, buttons, painters, music players. |
| `src/app/rescue/` | The list and the level page. |
| `assets/worlds/` | Pictures (9 MB), cards, and tunes for phones (3.4 MB). |
| `scripts/worlds/` | Tools that make and check all this. The drawings themselves are in `scripts/worlds/art/` (see its README). |

## How to change things
| To change | Do this |
|---|---|
| Words | `catalog.ts`, or `src/lib/i18n/worlds.en.ts` and `worlds.es.ts`. |
| Where things are in a level, or how hard it is | `across-levels.ts`, `tricks.ts` or `climb.ts`. Then `npm run worlds:record` (new "Watch it play"), `npm run worlds:robots` (forty robot runs) and `npm run worlds:cards`. |
| A drawing | The level's file in `scripts/worlds/art/`, then `npm run worlds:art ink` (or another level). |
| A tune | `music.ts`, then `npm run sounds` (makes the phones' files). |
| To look at a level without playing it | `python3 scripts/worlds/shots.py ink out.png "2 8 14 20"` paints those seconds side by side. |

The drawing tools need Python with Playwright and Pillow, and Chrome.

## Checks run (2026-12-24)
- `npm run check`: type-check, code style and 360 unit tests, 24 of them new (`tests/worlds.test.ts`): switches and dates, words in both languages, map places, recordings that match the rules, no way to lose, the helping bridge in every look, every picture exists at every width, Reduce Motion, screen fit, stamps, tunes.
- `npm run worlds:robots`: a robot finished every level **40 of 40** times, careful and clumsy, on Gentle and Classic, on narrow and wide screens. Average falls: 0 to 2 on Gentle, 0 to 5 on Classic (Rush Hour is the hardest).
- `npm run worlds:flash`: at most 1.5 flashes in any second.
- `scripts/e2e_worlds.py`: 223 checks in a real browser at 360x640 and 430x932, in Spanish with the largest text, and with Reduce Motion. Every level is opened, played by touch (two thumbs at once) and keyboard, paused, finished, and its rescue card read. It also compares the phones' painter with the browser's: the same picture, dot by dot (in the two pixel levels the phones' edges are a little softer). This comparison found a mistake that would have left phones with an empty picture.
- The tune of Midnight Matinee stays within about a hundredth of a second of the level's beat.
- Self-review with the project's privacy, accessibility and plain-language checklists. Fixed: two buttons with the same name on the pause screen; spoken lines on iPhones; the iPhone back swipe next to the Run button; Android's back button now pauses first; a wrong note about Gentle on the climb. An independent review has not been done.

## Not verified. Read before trusting
- **Never run on a real phone.** The phones' painter shows the same picture as the browser's, dot by dot, when both run in a browser. Speed, touch, sound and memory on a real iPhone and a low-cost Android phone are still to be tried. A level holds 20 to 120 MB of pictures while it is open.
- **The tunes and sounds were checked by numbers, not by ear.** Someone should listen and say which are annoying.
- **Robots prove a level can be finished, not that it is fun or fair** for a child or a grandparent. Try each one with real players on Gentle before releasing it.
- **Spanish was written by Claude.** A native speaker should review it.
- **No outside look-alike check was done** on the characters and monsters. Have someone who knows old cartoons and games look before release. Two notes for them: the ink monster was called The Big Blot in the plan and was renamed, because an old cartoon villain has a name close to that; and "Rush Hour" is also the name of a well-known traffic puzzle, so a different level name may be wiser.
- **Store age rating:** still the open question of D-061.
