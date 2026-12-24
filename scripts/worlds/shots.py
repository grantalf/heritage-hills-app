"""
Look at a level without playing it: paints moments of its "Watch it play" run side by side.
  python3 scripts/worlds/shots.py ink out.png "2 8 14 20" [--scale 2] [--cols 4] [--es] [--calm] [--wide 356]
The numbers are seconds from the start. Needs Playwright and Chrome.
"""
import argparse, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'bench'))
from bench import bench, shoot  # noqa: E402

a = argparse.ArgumentParser()
a.add_argument('level'); a.add_argument('out'); a.add_argument('times')
a.add_argument('--scale', type=float, default=2); a.add_argument('--cols', type=int, default=4); a.add_argument('--wide', type=float); a.add_argument('--slide', type=float, default=0.5)
a.add_argument('--es', action='store_true'); a.add_argument('--calm', action='store_true')
o = a.parse_args()
with bench() as page:
    info, png = shoot(page, o.level, [float(t) for t in o.times.split()], scale=o.scale, cols=o.cols, es=o.es, calm=o.calm, slide=o.slide, **({'wide': o.wide} if o.wide else {}))
    Path(o.out).write_bytes(png)
    for i in info: print(i)
