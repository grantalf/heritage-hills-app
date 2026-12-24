"""
Writes src/lib/worlds/atlas.generated.ts (sizes, no pictures, so tests can read it) and
src/lib/worlds/pictures.generated.ts (the pictures themselves) from art/atlas.json.
Used by export.py and art/puppets/build.py.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ORDER = ['ink', 'cartoon', 'climb', 'poster', 'paper', 'anime', 'quilt', 'pinata', 'finale']


def write_atlas(atlas):
    levels = [l for l in ORDER if l in atlas]
    ts = lambda o: json.dumps(o, separators=(',', ':')).replace('"', '').replace(':[', ': [').replace(',', ', ')
    note = '// Made by scripts/worlds/write_atlas.py. Do not edit by hand.\n'
    body = '\n'.join(f"  {l}: {{\n" + '\n'.join(f"    {n}: {{ w: {m['w']}, h: {m['h']}, ax: {m['ax']}, ay: {m['ay']}, pad: {m.get('pad', 0)}, cols: {m['cols']}, rows: {m['rows']}, anims: {{ " + ', '.join(f"{k}: [{v[0]}, {v[1]}]" for k, v in m['anims'].items()) + " } }," for n, m in atlas[l].items()) + "\n  }," for l in levels)
    (ROOT / 'src/lib/worlds/atlas.generated.ts').write_text(note + "// Sizes are in game units. `pad` is the empty border around every picture. `anims` says where each set of pictures starts and how many it has.\nexport type SheetMeta = { w: number; h: number; ax: number; ay: number; pad: number; cols: number; rows: number; anims: Record<string, readonly [number, number]> };\n\nexport const ATLAS: Record<string, Record<string, SheetMeta>> = {\n" + body + "\n};\n")
    pics = '\n'.join(f"  {l}: {{\n" + '\n'.join(f"    {n}: require('../../../assets/worlds/{l}/{n}.webp')," for n in atlas[l]) + "\n  }," for l in levels)
    (ROOT / 'src/lib/worlds/pictures.generated.ts').write_text(note + "// A picture is a number on phones and { uri, width, height } in the browser.\nexport const PICTURES: Record<string, Record<string, number>> = {\n" + pics + "\n};\n")


if __name__ == '__main__': write_atlas(json.loads((ROOT / 'scripts/worlds/art/atlas.json').read_text()))
