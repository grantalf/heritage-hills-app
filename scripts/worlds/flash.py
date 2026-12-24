"""
Checks a whole run of every level for flashing (WCAG 2.3.1: never more than three flashes in any second).
  python3 scripts/worlds/flash.py [level ...]
A flash is a large part of the picture getting brighter and then darker, all together. The rule's limit for
"large" is about 14 percent of the game picture on a phone held at arm's length; this check already counts from 10.
Needs Playwright and Chrome.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / 'bench'))
from bench import ROOT, bench  # noqa: E402

LARGE = 0.10
bad = False
with bench() as page:
    for level in sys.argv[1:] or ['ink', 'cartoon', 'climb', 'poster', 'paper', 'anime', 'quilt', 'pinata', 'finale']:
        page.evaluate('([root, id]) => bench.load(root, id)', [ROOT.as_uri(), level])
        if len(page.evaluate('(id) => bench.flashes(id, true, 0.1, 5)', level)) < 100: sys.exit('This check is broken: it missed a square that flashes five times a second.')
        for calm in (False, True):
            turns = page.evaluate('([id, calm, large]) => bench.flashes(id, calm, large)', [level, calm, LARGE])
            worst, when = max(((sum(1 for q in turns if t <= q < t + 1), t) for t in turns), default=(0, 0))
            bad |= worst / 2 > 3
            print(f"{'FAIL' if worst / 2 > 3 else 'PASS'}  {level}{' with Reduce Motion' if calm else ''}: at most {worst / 2:g} flashes in one second{f' (at {when:.1f} s)' if worst else ''}")
sys.exit(1 if bad else 0)
