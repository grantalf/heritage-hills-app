# The two handmade levels

The Quilting Bee looks like needle felt, yarn and buttons. Piñata Drop looks like crepe paper and party lights. Both are drawn by code in this folder. No picture came from the internet or an image service.

```bash
npm run worlds:puppets quilt pinata          # draw both levels again (about ten minutes the first time)
npm run worlds:puppets quilt:cotton,ring     # or only some of the sheets
npm run worlds:cards quilt pinata            # then make the pictures on their cards again
```

Needs gcc, and Python with NumPy, OpenCV and Pillow. Pictures that did not change come from a cache in the temp folder.

| File | What it does |
|---|---|
| `march.h` | A small picture maker. A shape is a formula for "how far away is the surface". Light, shadow, felt hairs, yarn twist and crepe fringe are worked out dot by dot. |
| `quilt.c`, `pinata.c` | The characters and things of each level. The first lines hold the colors; each character is one short function; the list at the end says how big each picture is and where its feet are. |
| `cloth.py` | Brushes for flat things: felt shapes, stitches, printed cotton, light. |
| `quilt_place.py`, `shop.py` | The two places: quilt, hills, skyline and sewing tray; shop, beam, paper banners and counter. |
| `extras.py` | Small things: felt numbers, stitched rings, the tape measure, bursts of crepe paper, splashes. |
| `build.py` | Says which moments of each character are needed, draws them, packs them into sheets, and writes the sizes for the app. |

## To change something
- **A color:** the first lines of `quilt.c` or `pinata.c`.
- **A face or a pose:** the character's function. To see one picture without building everything: `gcc -O3 -ffast-math -fno-finite-math-only -o /tmp/q quilt.c -lm`, then `/tmp/q cotton 0 0 0 0 0 0 0 2 0 3 1 > cotton.raw`. The order of the numbers is in `main`, and the size is printed.
- **How many moments of a movement there are:** the lists in `build.py`. Puppets move twelve pictures a second.
- Keep every side of a sheet at 4096 dots or less. Older phones cannot show more.
- A shadow is black and see-through, and nothing else is pure black: `build.py` fades it out before the edge of the paper.
- `extras.py` uses the font in `../fonts` only to cut the felt numbers. The app does not contain it.
