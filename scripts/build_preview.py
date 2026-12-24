"""
Packs a one-bundle web export into a small folder for previews: one HTML file with
everything the app needs, and beside it the pictures of the nine drawn levels, which
are too large to travel inside.
Usage:
  EXPO_NO_BUNDLE_SPLITTING=1 npx expo export --platform web --output-dir /tmp/hh-web
  python3 scripts/build_preview.py /tmp/hh-web /tmp/hh-preview/index.html [start page] [title] [--last FOLDER]
The start page defaults to Home ("/"). Example: /brawler opens Critter Rescue.
Publish or serve the whole folder. It works at any address, also inside another folder.
--last is the folder of the preview that is online now. When none of its pictures changed, the new
ones go beside them, and the script lists the few files that have to go up.
"""
import base64
import filecmp
import glob
import hashlib
import html
import os
import re
import shutil
import sys

words = sys.argv[1:]
last = None
if "--last" in words:
    at = words.index("--last")
    last = os.path.abspath(words[at + 1])
    del words[at : at + 2]
src, out = words[0], words[1]
start = words[2] if len(words) > 2 else "/"
title = words[3] if len(words) > 3 else "Heritage Hills app: first draft preview"
if not start.startswith("/") or any(ch in start for ch in "\"'<>"):
    sys.exit("start page must be a path like /brawler")
bundles = glob.glob(os.path.join(src, "_expo/static/js/web/*.js"))
if len(bundles) != 1:
    sys.exit(f"expected exactly one bundle, found {len(bundles)}; export with EXPO_NO_BUNDLE_SPLITTING=1")
js = re.sub(r"</(script)", r"<\\/\1", open(bundles[0], encoding="utf8").read(), flags=re.I)


def inline_font(match):
    """The preview is one file, so the lettering travels inside it."""
    with open(os.path.join(src, match.group(1).lstrip("/")), "rb") as font:
        return f'"data:font/ttf;base64,{base64.b64encode(font.read()).decode()}"'


js, fonts = re.subn(r'"(/assets/[^"]+\.ttf)"', inline_font, js)
if not fonts:
    sys.exit("no fonts found in the bundle; the preview would show the wrong lettering")

folder = os.path.dirname(os.path.abspath(out))
if folder == last:
    sys.exit("write the new preview to another folder than the last one")
for old in glob.glob(os.path.join(folder, "p-*")):
    shutil.rmtree(old)
PICTURE = r'"(/assets/assets/worlds/([a-z]+)/([A-Za-z0-9-]+)\.([0-9a-f]{32})\.webp)"'
# The pictures sit in a folder named after what is in them. While they stay the same, a new preview
# only needs a new index.html; when one changes, the folder gets a new name and nobody sees an old copy.
mark = "p-" + hashlib.sha256("".join(sorted(m[3] for m in re.findall(PICTURE, js))).encode()).hexdigest()[:4]
if last:
    [old] = glob.glob(os.path.join(last, "p-*"))
    now = {f"{m[1]}/{m[2]}.webp": os.path.join(src, m[0].lstrip("/")) for m in re.findall(PICTURE, js)}
    before = {f"{os.path.basename(d)}/{f}": os.path.join(d, f) for d in glob.glob(os.path.join(old, "*")) for f in os.listdir(d)}
    if all(k in now and filecmp.cmp(now[k], v, shallow=False) for k, v in before.items()):
        mark = os.path.basename(old)
        print(f"every picture of the last preview is unchanged; put these {1 + len(now) - len(before)} files up:\n  index.html")
        for k in sorted(set(now) - set(before)):
            print(f"  {mark}/{k}")
    else:
        print("a picture changed, so the whole folder has to go up again, and the old one can go")
pictures = []


def move_picture(match):
    path = f"{match.group(2)}/{match.group(3)}.webp"
    os.makedirs(os.path.join(folder, mark, match.group(2)), exist_ok=True)
    shutil.copyfile(os.path.join(src, match.group(1).lstrip("/")), os.path.join(folder, mark, path))
    pictures.append(path)
    return f'window.__pictures+"{path}"'


js = re.sub(PICTURE, move_picture, js)

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{html.escape(title)}</title>
<meta name="claude:search" content="A clickable draft of a neighborhood phone app with made-up sample data, in English and Spanish. A drawing of downtown Austin shows day or night, and the colors change with the season. It has a home screen with alerts and quick yes, maybe or no answers, events, a share shelf, volunteering, a critter spotting game, and nine small rescue games, each drawn in its own art style. Park-sign look with gold buttons. Also called a community app or neighborhood association app." />
<style>
  html, body {{ height: 100%; margin: 0; }}
  body {{ overflow: hidden; background: #EEF2EF; }}
  #root {{ display: flex; height: 100%; flex: 1; }}
  @media (prefers-color-scheme: dark) {{ body {{ background: #0F1618; }} }}
</style>
</head>
<body>
<noscript>This preview needs JavaScript.</noscript>
<div id="root"></div>
<script>
  // Where the level pictures are, worked out before the address changes.
  window.__pictures = new URL("{mark}/", document.baseURI).href;
  // Previews are opened at an address the app does not know. Start at the chosen page.
  try {{ history.replaceState(null, "", "{start}"); }} catch (e) {{}}
</script>
<script>
{js}
</script>
</body>
</html>
"""
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, "w", encoding="utf8").write(html)
size = sum(os.path.getsize(os.path.join(folder, mark, p)) for p in pictures)
print(out, round(len(html) / 1e6, 2), "MB, and", len(pictures), "pictures in", mark + ",", round(size / 1e6, 2), "MB")
