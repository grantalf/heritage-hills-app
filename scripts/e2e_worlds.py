"""
End-to-end check of the seven drawn rescue levels on the web build.
Usage, after exporting and serving the web build as in e2e_web.py:
  python3 scripts/e2e_worlds.py http://127.0.0.1:8791 [chrome path] [screenshot dir]
Runs at a small Android size and a large iPhone size, then in Spanish with the
largest text, then with Reduce Motion. Every level is played from start to
finish with the recorded run, stepped quickly through the draft's test hook.
It also compares the painter that phones use with the browser's, dot by dot
(that part needs Pillow and numpy, and is skipped without them).
"""
import io
import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from switches import released

BASE = sys.argv[1]
CHROME = sys.argv[2] if len(sys.argv) > 2 else "/usr/bin/google-chrome"
SHOTS = sys.argv[3] if len(sys.argv) > 3 else None
ROOT = Path(__file__).resolve().parent.parent
SIZES = {"small-android": (360, 640), "large-iphone": (430, 932)}
LEVELS = {
    # id: English name, Spanish name, monster, critters, has a second button
    "ink": ("Wet Ink", "Tinta Fresca", "The Big Smudge", ["Eastern cottontail"], True),
    "cartoon": ("Midnight Matinee", "Función de Medianoche", "The Gramoghoul", ["Eastern cottontail"], False),
    "climb": ("The 8-Bit Climb", "La Subida de 8 Bits", "Blackout", ["Mexican free-tailed bat"], False),
    "poster": ("Rush Hour", "Hora Pico", "Gridlock", ["raccoon"], False),
    "paper": ("Paper Creek", "Arroyo de Papel", "The Fortune Teller", ["heron", "onarch"], True),
    "anime": ("The Blue Norther", "El Norte Azul", "The Norther", ["Northern cardinal", "Blue jay"], False),
    "finale": ("The Iron Triceratops", "El Triceratops de Hierro", "The Iron Triceratops", ["raccoon", "cottontail"], False),
}
TAPES = dict(re.findall(r"^  (\w+): '([a-l0-9]+)'", (ROOT / "src/lib/worlds/replays.generated.ts").read_text(), re.M))
OUT = released()
results = []

COUNT_SOUNDS = """
(() => {
  window.__sounds = 0; window.__tunes = 0; window.__makers = new Set();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const osc = Ctx.prototype.createOscillator, src = Ctx.prototype.createBufferSource;
  Ctx.prototype.createOscillator = function () { window.__makers.add(this); window.__sounds += 1; return osc.call(this); };
  Ctx.prototype.createBufferSource = function () { window.__makers.add(this); const s = src.call(this); const start = s.start; s.start = function (...a) { if (s.loop) window.__tunes += 1; else window.__sounds += 1; return start.apply(s, a); }; return s; };
})();
"""
STEP = "(n) => { for (let i = 0; i < n; i++) rescueSession.advance(1 / 60 + 1e-9, 195); }"
# Presses the recorded buttons as if a person did, so the run counts as played, not watched.
PLAY_TAPE = """([id, tape]) => {
  rescueSession.start(id, { viewW: 195, gentle: true, seed: 1 });
  for (const [, code, count] of tape.matchAll(/([a-l])(\\d+)/g)) {
    const v = code.charCodeAt(0) - 97;
    for (let i = 0; i < Number(count); i++) { rescueSession.press({ x: Math.floor(v / 4) - 1, jump: (v & 2) > 0, act: (v & 1) > 0 }); rescueSession.advance(1 / 60 + 1e-9, 195); }
  }
  rescueSession.press({ x: 0, jump: false, act: false });
  for (let i = 0; i < 60 * 20 && rescueSession.game.phase !== 'won'; i++) rescueSession.advance(1 / 60 + 1e-9, 195);
  return rescueSession.game.phase;
}"""


def check(name, condition):
    results.append((name, bool(condition)))
    print(("PASS  " if condition else "FAIL  ") + name)


def run(browser, label, width, height, prefs=None, **more):
    ctx = browser.new_context(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True, device_scale_factor=2, **more)
    ctx.add_init_script(COUNT_SOUNDS)
    if prefs:
        ctx.add_init_script(f"localStorage.setItem('hh.prefs.v1', {json.dumps(json.dumps(prefs))});")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    wait = lambda ms=500: page.wait_for_timeout(ms)
    has = lambda text: page.get_by_text(text, exact=False).count() > 0
    shot = lambda name: SHOTS and page.screenshot(path=f"{SHOTS}/{label}-{name}.png")
    fits = lambda: page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
    return ctx, page, errors, wait, has, shot, fits


def press(page, name):
    page.get_by_role("button", name=name, exact=True).click()


def fingers(cdp, points, kind="touchStart"):
    """Several fingers at once, which Playwright's own tap cannot do."""
    cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(points)]})


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--disable-background-networking"])
    for size, (width, height) in SIZES.items():
        ctx, page, errors, wait, has, shot, fits = run(browser, size, width, height)
        cdp = ctx.new_cdp_session(page)

        # 1. Two taps from the More tab to the level list.
        page.goto(BASE + "/"); wait(1200)
        page.get_by_role("tab", name="More").click(); wait()
        page.get_by_role("button", name="Critter Rescue", exact=False).first.click(); wait(900)
        check(f"{size}: the level list opens from the More tab", has("Rescue levels") and has("The Frontier Trail"))
        check(f"{size}: all seven levels are listed, and only those not out yet say so ({len(OUT)} are out)", all(has(v[0]) for v in LEVELS.values()) and page.get_by_text("Not out yet", exact=True).count() == 7 - len(OUT))
        check(f"{size}: the list fits the screen width", fits())
        shot("list")

        for id, (title, _, monster, critters, second) in LEVELS.items():
            # 2. The level's own page.
            page.goto(f"{BASE}/rescue/{id}"); wait(900)
            check(f"{size} {id}: page shows the story, the trick, the monster and the critters", has(title) and has("How to play") and has(monster) and all(has(c) for c in critters))
            check(f"{size} {id}: page fits the screen width", fits())
            press(page, "Play"); page.wait_for_function("!!document.querySelector('canvas')", timeout=20000); wait(400)

            # 3. By hand: two thumbs at once, then the keyboard.
            pad = page.get_by_label("Game buttons", exact=False).bounding_box()
            stage = page.locator("canvas").bounding_box()
            check(f"{size} {id}: picture and buttons fit on one screen", pad and stage and pad["y"] + pad["height"] <= height + 1 and stage["y"] >= 0 and stage["y"] + stage["height"] <= pad["y"] + 1 and fits())
            check(f"{size} {id}: the picture is big enough to see", stage["width"] >= 0.6 * width)
            y = pad["y"] + pad["height"] / 2
            before = page.evaluate("rescueSession.game.hero.x")
            fingers(cdp, [(pad["x"] + pad["width"] * 0.37, y)]); wait(250)
            fingers(cdp, [(pad["x"] + pad["width"] * 0.37, y), (pad["x"] + pad["width"] * 0.88, y)]); wait(150)
            air = page.evaluate("rescueSession.game.hero.on < 0")
            fingers(cdp, [], "touchEnd"); wait(80)
            check(f"{size} {id}: running and jumping with two thumbs at once works", air and page.evaluate("rescueSession.game.hero.x") != before)
            page.keyboard.down("ArrowRight"); wait(500); page.keyboard.press(" "); wait(100); page.keyboard.up("ArrowRight")
            check(f"{size} {id}: the keyboard works too", page.evaluate("rescueSession.game.t") > 1)
            check(f"{size} {id}: sounds and the tune play", page.evaluate("window.__sounds") > 0 and page.evaluate("window.__tunes") > 0)
            check(f"{size} {id}: the second button is there only where the level uses it", (page.get_by_text(re.compile("^(Swing|Paint|Hop|Pull)$")).count() > 0) == second)
            shot(f"{id}-play")

            # 4. Pause.
            page.keyboard.press("p"); wait(250)
            t = page.evaluate("rescueSession.game.t"); wait(400)
            check(f"{size} {id}: P pauses, with a way out", has("Paused") and has("Leave the game") and page.evaluate("rescueSession.game.t") == t)

            # 5. The whole level, start to finish, pressing the recorded buttons.
            done = page.evaluate(PLAY_TAPE, [id, TAPES[id]])
            found = page.evaluate("rescueSession.around.hud.found")
            # A phone call or another app puts the page's sound to sleep. The next tap must wake it.
            page.evaluate("Promise.all([...window.__makers].filter((c) => c.state === 'running').map((c) => c.suspend()))")
            asleep = page.evaluate("[...window.__makers].every((c) => c.state !== 'running')")
            press(page, "Keep playing"); wait(1500)
            check(f"{size} {id}: sound comes back after an interruption", asleep and page.evaluate("[...window.__makers].filter((c) => c.state !== 'closed').every((c) => c.state === 'running')"))
            check(f"{size} {id}: the level can be finished", done == "won" and has("Critters rescued!"))
            check(f"{size} {id}: the rescue card has a fact and a new stamp for each critter", has("Did you know?") and page.get_by_text("New stamp", exact=False).count() >= len(critters) and has(f"You found {found} of 6") or has("You found all 6"))
            check(f"{size} {id}: the rescue card fits the screen width", fits())
            shot(f"{id}-end")

        # 6. Everything was remembered.
        page.goto(BASE + "/rescue"); wait(1000)
        check(f"{size}: the list marks all seven as rescued", page.get_by_text("✓ Rescued", exact=True).count() == 7 and page.get_by_text("Best: found", exact=False).count() == 7)

        # 7. "Watch it play" earns no stamps, and leads back to playing.
        page.goto(BASE + "/rescue/paper"); wait(900)
        press(page, "Watch it play"); page.wait_for_function("!!document.querySelector('canvas')", timeout=20000); wait(600)
        check(f"{size}: watching shows no game buttons", page.get_by_label("Game buttons", exact=False).count() == 0 and has("Play it myself"))
        page.evaluate(STEP, 60 * 45); wait(1600)
        check(f"{size}: the recorded run finishes, and says it was the game", has("Level finished") and has("That was the game playing by itself") and not has("New stamp"))
        press(page, "Play it myself"); wait(500)
        check(f"{size}: then a player can take over", page.get_by_label("Game buttons", exact=False).count() == 1 and page.evaluate("rescueSession.game.t") < 2)

        # 8. Silence means silence.
        page.goto(BASE + "/rescue/cartoon"); wait(900)
        page.get_by_role("radio", name="All off").click(); wait(200)
        press(page, "Play"); page.wait_for_function("!!document.querySelector('canvas')", timeout=20000); wait(400)
        a = page.evaluate("[window.__sounds, window.__tunes]")
        for _ in range(4):
            page.keyboard.press(" "); wait(300)
        check(f"{size}: with sound off the game is silent", page.evaluate("[window.__sounds, window.__tunes]") == a)
        check(f"{size}: a level that does not exist says so", (page.goto(BASE + "/rescue/nowhere"), wait(800), has("This level is not out yet."))[-1])

        # 9. On the storybook map.
        page.goto(BASE + "/critters/world?open=creek"); wait(1500)
        check(f"{size}: the creek on the map opens Paper Creek", has("Play Paper Creek") and has("Not out yet") == ("paper" not in OUT))
        page.get_by_role("button", name="Play Paper Creek", exact=False).click(); wait(900)
        check(f"{size}: and the link works", has("Paper Creek") and has("How to play"))
        check(f"{size}: no page errors", not errors)
        if errors:
            print("   ", errors[:3])
        ctx.close()

    # 10. Spanish with the largest text on the small screen.
    ctx, page, errors, wait, has, shot, fits = run(browser, "es-large", 360, 640, {"language": "es", "textScale": 1.3})
    page.goto(BASE + "/rescue"); wait(1200)
    check("es-large: the list in Spanish", has("Niveles de rescate") and all(has(v[1]) for v in LEVELS.values()) and fits())
    shot("list")
    for id, (_, title, *_rest) in LEVELS.items():
        page.goto(f"{BASE}/rescue/{id}"); wait(900)
        check(f"es-large {id}: page in Spanish fits the screen width", has(title) and has("Cómo se juega") and fits())
        shot(f"{id}-title")
        press(page, "Jugar"); page.wait_for_function("!!document.querySelector('canvas')", timeout=20000); wait(500)
        pad = page.get_by_label("Botones del juego", exact=False).bounding_box()
        # Step through the whole run and make sure no line under the picture is ever cut off.
        page.keyboard.press("p"); wait(200)
        page.evaluate("(id) => rescueSession.start(id, { viewW: 195, gentle: true, seed: 1, watch: true })", id)
        tight = []
        for _ in range(70):
            page.evaluate(STEP, 60)
            line = page.evaluate("(() => { const e = [...document.querySelectorAll('[aria-live=polite]')].pop(); const b = e.parentElement; return [e.textContent, e.scrollHeight, b.clientHeight, e.scrollWidth, b.clientWidth]; })()")
            if line[1] > line[2] or line[3] > line[4]:
                tight.append(line)
            if page.evaluate("rescueSession.game.phase") == "won":
                break
        check(f"es-large {id}: every line under the picture fits", not tight)
        if tight:
            print("   ", tight[:2])
        check(f"es-large {id}: buttons stay on the screen", pad and pad["y"] + pad["height"] <= 641 and fits())
        shot(f"{id}-play")
    check("es-large: no page errors", not errors)
    if errors:
        print("   ", errors[:3])
    ctx.close()

    # 11. Reduce Motion.
    ctx, page, errors, wait, has, shot, fits = run(browser, "calm", 390, 844, reduced_motion="reduce")
    for id in LEVELS:
        page.goto(f"{BASE}/rescue/{id}"); wait(800)
        press(page, "Watch it play"); page.wait_for_function("!!document.querySelector('canvas')", timeout=20000); wait(300)
        page.evaluate(STEP, 60 * 20); wait(200)
        shot(id)
    check("calm: every level runs with Reduce Motion on", not errors)
    ctx.close()

    # 12. The painter that phones use shows the same picture as the browser's.
    try:
        import numpy as np
        from PIL import Image, ImageChops
    except ImportError:
        print("SKIP  painters: Pillow and numpy are not installed")
        Image = None
    if Image:
        def moments(id, tail):
            ctx, page, errors, wait, *_ = run(browser, "paint", 390, 844)
            page.goto(f"{BASE}/rescue/{id}{tail}"); wait(900)
            press(page, "Watch it play"); page.wait_for_function("!!window.rescueSession", timeout=20000); wait(1200)
            press(page, "Pause"); wait(200)
            page.evaluate("() => [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).backgroundColor === 'rgba(10, 8, 20, 0.72)').forEach((d) => (d.style.visibility = 'hidden'))")
            page.evaluate("(id) => rescueSession.start(id, { viewW: 195, gentle: true, seed: 1, watch: true })", id)
            out = []
            for _ in range(4):
                page.evaluate(STEP, 60 * 7); wait(600 if tail else 150)
                out.append(Image.open(io.BytesIO(page.get_by_role("img", name="Game picture", exact=False).first.screenshot())).convert("RGB"))
            ctx.close()
            return out, errors
        for id in LEVELS:
            (a, e1), (b, e2) = moments(id, ""), moments(id, "?painter=views")
            off = [float((np.asarray(ImageChops.difference(x, y)).max(axis=2) > 40).mean() * 100) if x.size == y.size else 100 for x, y in zip(a, b)]
            # Levels drawn in big dots have harder edges in the browser, so a few dots differ along every edge.
            check(f"painters {id}: phones and browsers show the same picture{", apart from softer edges on the big dots" if id in ("climb", "finale") else ""} ({max(off):.2f}% of dots differ)", max(off) < (14 if id in ("climb", "finale") else 0.3) and not e1 and not e2)
    browser.close()

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)} of {len(results)} checks passed")
sys.exit(1 if failed else 0)
