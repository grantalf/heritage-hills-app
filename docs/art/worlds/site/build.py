"""Builds index.html from the list of levels below. Run it again after changing any words."""
from pathlib import Path

HERE = Path(__file__).parent
# id, level, place, title, font, background, text, accent, one line, trick, monster, you free, what the film shows
LEVELS = [
    ('ink', 1, 'The Mighty Bridge', 'Wet Ink', "'Gochi Hand'", '#fbf6ea', '#1d1729', '#c3202f', 'Somebody stole the color. Dilly paints it back with a brush as big as he is.', 'Paint what’s missing, like a broken bridge, then run across it.', 'The Big Blot. Spilled ink with a bad temper.', 'Cottontails', 'Film of the Wet Ink level. An armadillo in a beret runs through a black ink drawing. Color soaks into the paper behind him. He paints a rainbow bridge over a gap, then turns a giant ink monster into splashes of color.'),
    ('cartoon', 2, 'The Shadowlands', 'Midnight Matinee', "'Limelight'", '#1a1613', '#f6efdf', '#d9cdb2', 'A scratchy old black-and-white cartoon. The trees dance, the moon sings, and everything lands on the beat.', 'Jump on the beat. Then run on the record until the machine pops.', 'The Gramoghoul. A haunted record player.', 'A chorus line of cottontails', 'Film of the Midnight Matinee level. In a black-and-white 1930s-style cartoon, an armadillo in a straw hat struts past dancing trees, gets blown back by a roaring record player, and runs on its record until it bursts.'),
    ('climb', 3, 'Moonlight Tower', '8-Bit Climb', "'Pixelify Sans'", '#000014', '#fcfcfc', '#fcdc70', 'This one goes up. A ghoul named Blackout switched off the city, so climb 165 feet and turn the lights back on.', 'Planks crack, lifts slide, and walking off one side brings you back on the other.', 'Blackout. Bonk his hat three times.', 'Bats', ''),
    ('poster', 4, 'The Roaring Wall', 'Rush Hour', "'Bowlby One'", '#ffd84a', '#1a1a2e', '#b3260a', 'Three inks on colored paper, like a concert poster. Traffic is so loud here that the noise is solid, so you skate on it.', 'Ride HONK and BEEP. Climb the truck’s own shouting to hit the light.', 'Gridlock. A truck that hates everybody.', 'Raccoons', 'Film of the Rush Hour level. Printed like a concert poster, an armadillo in sunglasses skateboards on top of giant letters that spell HONK, BEEP and VROOM. He beats an angry truck by turning a traffic light green.'),
    ('paper', 5, 'The Creek', 'Paper Creek', "'Grandstander'", '#f7b5a8', '#3a1c34', '#8c1d3a', 'A pop-up book on a craft table. Everything is cut, folded, pinned and glued.', 'Hop between the layers of the page, and pull the paper tabs.', 'The Fortune Teller. That folded paper toy from school, grown huge.', 'A great blue heron', 'Film of the Paper Creek level. A pop-up book opens into a paper creek. An armadillo sails a newspaper boat, dodges a giant folded paper monster, and pulls a tab that turns it into a heron.'),
    ('anime', 6, 'Lookout Hill', 'The Blue Norther', "'Dela Gothic One'", '#14307e', '#ffffff', '#ffd76a', 'Anime. A blue norther is a fast Texas cold front that turns the sky dark. This one has a face.', 'Lean into the wind, then crouch for one giant leap. Startled armadillos really do jump straight up.', 'The Norther. A storm with a temper.', 'Cardinals and blue jays', 'Film of the Blue Norther level. In anime style, an armadillo in a red scarf stands on a hill as a storm with glowing eyes rolls in. He leaps straight up through it, and the sky breaks open to sun and bluebonnets.'),
    ('finale', 7, 'The clearing', 'The Iron Triceratops', "'Chango'", '#2b1a4c', '#ffe9c8', '#ffb55c', 'Pixel art lit like a film. You meet at sunset, fight by moonlight and make friends by dawn.', 'Climb on, run up its back, and pop the hatch.', 'The statue itself, and the ghoul who’s driving it.', 'Everyone, statue included', 'Film of the final level. In detailed pixel art, a rusty metal Triceratops statue wakes at dusk with glowing seams. An armadillo leaps on its back and knocks out the ghoul inside. By dawn the statue is smiling, with animals riding on it.'),
]

HEAD = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="icon" href="data:,">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Seven levels, seven art styles</title>
<meta name="claude:search" content="A level-by-level art plan for a neighborhood side-scroller starring an armadillo. Each of seven levels has its own art style: ink and watercolor, a 1930s-style black-and-white cartoon, 8-bit pixels, a printed gig poster, a paper pop-up book, anime, and lit pixel art. Six levels play as short films, and the 8-bit tower climb is a small platform game you can play on the page with touch or keys.">
<style>
@font-face{font-family:Atkinson;src:url(fonts/atkinson-hyperlegible-next-latin-400-normal.woff2);font-weight:400;font-display:swap}
@font-face{font-family:Atkinson;src:url(fonts/atkinson-hyperlegible-next-latin-700-normal.woff2);font-weight:700;font-display:swap}
@font-face{font-family:'National Park';src:url(fonts/national-park-latin-800-normal.woff2);font-weight:800;font-display:swap}
@font-face{font-family:'Gochi Hand';src:url(fonts/gochi-hand-latin-400-normal.woff2);font-display:swap}@font-face{font-family:Limelight;src:url(fonts/limelight-latin-400-normal.woff2);font-display:swap}
@font-face{font-family:'Pixelify Sans';src:url(fonts/pixelify-sans-latin-700-normal.woff2);font-display:swap}@font-face{font-family:'Bowlby One';src:url(fonts/bowlby-one-latin-400-normal.woff2);font-display:swap}
@font-face{font-family:Grandstander;src:url(fonts/grandstander-latin-800-normal.woff2);font-display:swap}@font-face{font-family:'Dela Gothic One';src:url(fonts/dela-gothic-one-latin-400-normal.woff2);font-display:swap}@font-face{font-family:Chango;src:url(fonts/chango-latin-400-normal.woff2);font-display:swap}
:root{color-scheme:light dark;--bg:light-dark(#fff,#121316);--ink:light-dark(#17191c,#f3f4f2);--soft:light-dark(#4d5258,#bcc1c5);--line:light-dark(#d5d9dc,#363b40)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 Atkinson,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,p,ul,dl,dd,figure{margin:0}h1,h2,h3{line-height:1.05;text-wrap:balance;font-weight:400}
button{font:inherit;color:inherit;cursor:pointer}a{color:inherit}:focus-visible{outline:3px solid #2f86ff;outline-offset:3px}
.wrap{max-width:1160px;margin:0 auto;padding:0 18px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style>
</head>
<body>

<style>
#top{padding:26px 0 30px}#top h1{font:800 clamp(36px,9.4vw,64px)/1 'National Park',sans-serif}#top p{margin-top:10px;max-width:36em;color:var(--soft);font-size:18px}
.pick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:clamp(138px,40vw,210px);gap:8px;margin-top:18px}
.pick a{display:flex;flex-direction:column;overflow:hidden;border-radius:12px;background:var(--b);color:var(--c);text-decoration:none}.pick .up{grid-row:span 2}
.pick img{display:block;flex:1 1 0;width:100%;min-height:0;object-fit:cover}.pick .up img{image-rendering:pixelated}
.pick span{flex:none;display:flex;align-items:center;min-height:38px;padding:4px 10px}
@media(min-width:760px){.pick{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:clamp(170px,19vw,230px)}}
</style>
<header id="top"><div class="wrap">
  <h1>Seven levels, seven art styles</h1>
  <p>Same armadillo, same three buttons. Everything else changes every time. Tap one to watch it, or play the climb.</p>
  <nav class="pick" aria-label="Levels">
TILES
  </nav>
</div></header>

<style>
.lv{background:var(--b);color:var(--c);padding:0 0 38px}.lv .in{max-width:1160px;margin:0 auto}
.lv .txt{padding:20px 18px 0}.lv .at{font-weight:700;color:var(--a)}
.lv h2{margin-top:4px;font-size:calc(var(--s) * clamp(38px,10.5vw,60px));font-family:var(--f),sans-serif}
.lv .say{margin-top:10px;font-size:19px;line-height:1.42;max-width:32em}
.lv dl{margin-top:16px;display:grid;grid-template-columns:max-content minmax(0,1fr);gap:8px 14px;max-width:38em}.lv dt{font-weight:700;color:var(--a)}
.film{position:relative;background:#000}.film video{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#000}
.film button{position:absolute;right:10px;bottom:10px;width:48px;height:48px;border:0;border-radius:50%;background:rgba(12,12,20,.72);color:#fff;display:grid;place-items:center}
.film button svg{width:20px;height:20px;fill:currentColor}.film .b{display:none}.film.off .a{display:none}.film.off .b{display:block}
.film.off button{right:50%;bottom:50%;transform:translate(50%,50%);width:76px;height:76px}.film.off button svg{width:30px;height:30px}
.film .no{position:absolute;left:12px;right:80px;bottom:12px;padding:8px 12px;border-radius:8px;background:rgba(12,12,20,.8);color:#fff;font-size:15px}
.big{display:block;width:100%;min-height:62px;margin-top:12px;padding:0 24px;border:0;border-radius:14px;background:var(--a);color:#14101e;font:400 25px/1 'Pixelify Sans',sans-serif}
.lv .note{margin-top:16px;max-width:36em;font-size:16px;color:#c9d4f2}
#climb{padding-top:26px}.cab{width:min(100% - 36px,312px);margin:0 auto}#demo{display:block;width:100%;aspect-ratio:2/3;image-rendering:pixelated;border:4px solid #3cbcfc;border-radius:6px;background:#000}
@media(min-width:900px){.lv{padding:44px 0}.lv .in{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);gap:36px;align-items:center;padding:0 18px}.lv:nth-of-type(even) .in{grid-template-columns:minmax(0,1fr) minmax(0,1.75fr)}.lv:nth-of-type(even) .film{order:2}.lv h2{font-size:calc(var(--s) * 54px)}.lv .txt{padding:0}.film{border-radius:14px;overflow:hidden}#climb{padding-top:44px}.cab{width:352px}}
</style>
SECTIONS

<style>
#plan{padding:44px 0 56px}#plan h2{font:800 clamp(28px,7vw,40px)/1.05 'National Park',sans-serif}#plan .cols{display:grid;gap:34px}#plan ul,#plan ol{margin:12px 0 0;padding-left:1.2em;max-width:38em}#plan li{margin-top:8px}#plan li::marker{font-weight:700}#plan .src{margin-top:34px;padding-top:16px;border-top:1px solid var(--line);color:var(--soft);font-size:15px}
@media(min-width:820px){#plan .cols{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style>
<section id="plan"><div class="wrap">
  <div class="cols">
    <div><h2>What never changes</h2><ul><li>Dilly, three hearts and the same big buttons.</li><li>No game over. You slip, you try again.</li><li>Every level ends with a rescue. Monsters go poof.</li><li>The art is plain picture files inside the app. Nothing to renew and no service to pay.</li></ul></div>
    <div><h2>What’s real today</h2><ul><li>The climb is playable on this page.</li><li>The other six are short films. They show how each level would look and play, but you can’t play them yet.</li><li>Today’s game stars Bo and Flor in the Shadowlands. Dilly would be a new hero.</li></ul></div>
    <div><h2>The order I’d build them</h2><ol><li><b>Wet Ink.</b> It runs left to right like today’s game, so most of the work is art.</li><li><b>The climb.</b> The rules are done. A robot player finished it 40 times out of 40.</li><li><b>The other five,</b> one at a time. A new world each season would keep people coming back.</li></ol></div>
  </div>
  <p class="src">Fact check: Austin’s moonlight towers (<a href="https://en.wikipedia.org/wiki/Moonlight_towers_(Austin,_Texas)">Wikipedia</a>, <a href="https://www.kvue.com/article/news/history/austin-moonlight-towers-origins-history/269-88b34d2f-0d99-4c7d-851e-ae9258b880f2">KVUE</a>). Blue northers (<a href="https://en.wikipedia.org/wiki/Blue_Norther_(weather)">Wikipedia</a>).</p>
</div></section>

<style>
#game{width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000014;color:#fcfcfc;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#game[open]{display:flex;flex-direction:column;align-items:center}#game::backdrop{background:#000014}
#game .bar{flex:none;display:flex;gap:8px;width:100%;max-width:560px;padding:8px}#game .bar button{flex:1;min-height:46px;padding:0 8px;border:2px solid #5a6aa0;border-radius:10px;background:#0a1030;font-weight:700;font-size:16px}#game .bar button[aria-pressed=true]{background:#fcdc70;border-color:#fcdc70;color:#14101e}
#game canvas{outline:0;flex:none;display:block;image-rendering:pixelated;background:#000}
#pad{flex:1;display:grid;grid-template-columns:1.25fr 1fr;gap:10px;width:100%;max-width:640px;padding:10px 10px 14px;min-height:0}
#pad div{display:grid;grid-template-columns:1fr 1fr;gap:4px;border-radius:20px;overflow:hidden}#pad div i,#pad b{display:grid;place-items:center;background:#0040c8;color:#fff;font:400 24px/1 'Pixelify Sans',sans-serif;font-style:normal}#pad i svg{width:38px;height:38px;fill:#fff}#pad b{border-radius:20px;background:#c22a00}#pad .dn{background:#3cbcfc!important}#pad b.dn{background:#fc7830!important}
#over{position:absolute;inset:0;display:none;place-items:center;background:rgba(0,0,20,.72);padding:20px}#over.on{display:grid}#over>div{width:min(100%,340px);padding:24px 20px;border:4px solid #fcdc70;border-radius:8px;background:#000058;text-align:center}#over h2{font:400 34px/1.05 'Pixelify Sans',sans-serif;color:#fcdc70}#over p{margin-top:10px}#over button{width:100%;min-height:54px;margin-top:12px;border:0;border-radius:10px;background:#fcdc70;color:#14101e;font-weight:700;font-size:18px}#over button+button{background:transparent;border:2px solid #fcdc70;color:#fcfcfc}
@media (hover:hover) and (pointer:fine){#pad{flex:none;height:92px}}
@media (orientation:landscape) and (max-height:560px){#game[open]{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);align-items:stretch}#game .bar{grid-column:1;grid-row:1;flex-direction:column;width:auto}#game canvas{grid-column:2;grid-row:1/3;align-self:center}#pad{display:contents}#pad div{grid-column:1;grid-row:2;margin:8px}#pad b{grid-column:3;grid-row:1/3;margin:8px}}
</style>
<dialog id="game" aria-label="Moonlight Tower climb">
  <div class="bar"><button type="button" id="quit">Close</button><button type="button" id="show" aria-pressed="false">Show me</button><button type="button" id="snd" aria-pressed="false">Sound off</button></div>
  <canvas id="play" width="176" height="264" tabindex="0" autofocus role="img" aria-label="The tower. Use the left, right and jump buttons, or the arrow keys and the space bar."></canvas>
  <div id="pad" aria-hidden="true"><div id="lr"><i><svg viewBox="0 0 24 24"><path d="M16 3v18L4 12z"/></svg></i><i><svg viewBox="0 0 24 24"><path d="M8 3v18l12-9z"/></svg></i></div><b id="jump">Jump</b></div>
  <div id="over"><div><h2 id="oh">The light is back!</h2><p id="op"></p><button type="button" id="again">Climb again</button><button type="button" id="done">Close</button></div></div>
</dialog>

<script src="js/climb-rules.js"></script>
<script src="js/climb.js"></script>
<script>
{
  const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* films: each plays only while you can see it */
  const films = [...document.querySelectorAll('.film')].map((f) => ({ f, v: f.querySelector('video'), b: f.querySelector('button'), want: !calm, seen: false, tried: 0 }));
  const label = (m) => { const off = m.v.paused; m.f.classList.toggle('off', off); m.b.setAttribute('aria-label', (off ? 'Play' : 'Pause') + ' the film'); };
  const go = (m) => { const p = m.v.play(); if (p) p.then(() => label(m), () => label(m)); };
  for (const m of films) {
    m.f.classList.add('off'); m.v.muted = true;
    for (const e of ['play', 'pause']) m.v.addEventListener(e, () => label(m));
    m.b.addEventListener('click', () => { m.want = m.v.paused; if (m.want) go(m); else m.v.pause(); });
    m.v.addEventListener('click', () => m.b.click());
    m.v.addEventListener('canplay', () => { if (m.seen && m.want && m.v.paused) go(m); });
    /* some phones only play a film that is already on the phone, so if the direct way fails, fetch it whole */
    m.v.addEventListener('error', async () => { if (m.tried++) return gone(m); try { const r = await fetch(m.v.dataset.src); if (!r.ok) throw 0; m.v.src = URL.createObjectURL(await r.blob()); if (m.seen && m.want) go(m); } catch { gone(m); } });
  }
  const gone = (m) => { if (m.f.querySelector('.no')) return; const p = document.createElement('p'); p.className = 'no'; p.textContent = 'This film would not load. Here is a still from it.'; m.f.append(p); m.b.remove(); };
  const near = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const m = films.find((q) => q.f === e.target); if (!m.v.poster) m.v.poster = m.v.dataset.poster; if (!m.v.src) { m.v.src = m.v.dataset.src; m.v.preload = 'auto'; } near.unobserve(e.target); } }, { rootMargin: '700px 0px' });
  const see = new IntersectionObserver((es) => { for (const e of es) { const m = films.find((q) => q.f === e.target); m.seen = e.isIntersecting; if (m.seen && m.want) go(m); else m.v.pause(); } }, { threshold: 0.45 });
  for (const m of films) { near.observe(m.f); see.observe(m.f); }

  /* the climb plays itself in the page, like a machine waiting for a coin */
  const R = ClimbRules, demo = $('demo'), dx = demo.getContext('2d'); let ds = R.create(3), bot = R.robot(), demoOn = false, last = 0, acc = 0;
  const tick = (now) => { if (!demoOn) return; acc += Math.min(0.1, (now - last) / 1000 || 0); last = now; while (acc > R.STEP) { R.step(ds, bot(ds)); ds.events.length = 0; acc -= R.STEP; } if (ds.won > 13) { ds = R.create(Date.now() % 9999); bot = R.robot(); } Climb.draw(dx, ds, ds.t); requestAnimationFrame(tick); };
  const demoGo = (on) => { const was = demoOn; demoOn = on && !calm && !$('game').open; if (demoOn && !was) { last = performance.now(); requestAnimationFrame(tick); } };
  let demoSeen = false; const watch = new IntersectionObserver((es) => { demoSeen = es[0].isIntersecting; demoGo(demoSeen); }, { threshold: 0.2 });
  const warm = new IntersectionObserver((es) => { if (es[0].isIntersecting) { warm.disconnect(); for (let i = 0; i < 90; i++) R.step(ds, bot(ds)); ds.events.length = 0; Climb.draw(dx, ds, ds.t); watch.observe(demo); } }, { rootMargin: '900px 0px' }); warm.observe(demo);

  /* the real game */
  const dlg = $('game'), cv = $('play'), cx = cv.getContext('2d'), snd = Climb.sounds(), keys = {}, held = new Map(); let s, robot = null, run = false, t0 = 0, left = 0, ended = false, falls0 = 0;
  const size = () => { const w = dlg.clientWidth, h = dlg.clientHeight, wide = w > h && h <= 560, fine = matchMedia('(hover:hover) and (pointer:fine)').matches, room = wide ? h - 8 : h - dlg.querySelector('.bar').offsetHeight - (fine ? 96 : Math.max(118, Math.min(190, h * 0.2))), d = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min((wide ? w * 0.6 : w) / 176, room / 264) * d) / d); cv.style.width = 176 * k + 'px'; cv.style.height = 264 * k + 'px'; };
  const say = (text, secs, color) => { s.note = { text, until: s.t + secs, color }; };
  const start = () => { s = R.create((Date.now() % 9973) + 1); ended = false; robot = null; $('show').setAttribute('aria-pressed', 'false'); $('over').classList.remove('on'); say('climb 165 feet!', 3); if (matchMedia('(hover:hover) and (pointer:fine)').matches) say('arrows, space to jump', 4); left = 0; t0 = performance.now(); snd.music(true); };
  const input = () => { let x = 0, j = keys.ArrowUp || keys.KeyW || keys.Space; if (keys.ArrowLeft || keys.KeyA) x--; if (keys.ArrowRight || keys.KeyD) x++; for (const v of held.values()) if (v === 'j') j = true; else x += v; return { x: Math.max(-1, Math.min(1, x)), jump: !!j }; };
  const loop = (now) => {
    if (!run) return; left += Math.min(0.1, (now - t0) / 1000); t0 = now; let me = input(); if (robot && (me.x || me.jump)) { robot = null; $('show').setAttribute('aria-pressed', 'false'); say('your turn!', 2); }
    while (left > R.STEP) { R.step(s, robot ? robot(s) : me); left -= R.STEP; for (const e of s.events) { snd.play(e); if (e.type === 'lamp') say('lamp ' + s.lamps.filter((l) => l.got).length + ' of 6', 1.4); if (e.type === 'save') say('safe here!', 1.4, 'e'); if (e.type === 'boss') say('bonk his hat!', 2.4); if (e.type === 'back') say('try again!', 1.4, 's'); if (e.type === 'bosspoof') snd.music(false); } s.events.length = 0; }
    Climb.draw(cx, s, s.t); if (s.phase === 'win' && s.won > 9.5 && !ended) { ended = true; const secs = Math.round(s.t - s.won), n = s.lamps.filter((l) => l.got).length; $('op').textContent = 'Time ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') + '. Lamps ' + n + ' of 6. ' + (s.falls ? 'Falls ' + s.falls + '.' : 'No falls!'); $('over').classList.add('on'); $('again').focus({ preventScroll: true }); } requestAnimationFrame(loop);
  };
  const openGame = () => { demoGo(false); for (const m of films) m.v.pause(); dlg.showModal(); document.documentElement.style.overflow = 'hidden'; size(); start(); cv.focus({ preventScroll: true }); run = true; requestAnimationFrame(loop); };
  const shut = () => { run = false; snd.set(false); label2(); held.clear(); for (const k in keys) delete keys[k]; if (dlg.open) dlg.close(); document.documentElement.style.overflow = ''; demoGo(demoSeen); };
  const label2 = () => { $('snd').textContent = snd.on ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', String(snd.on)); };
  $('go').addEventListener('click', openGame); demo.addEventListener('click', openGame); $('quit').addEventListener('click', shut); $('done').addEventListener('click', shut); dlg.addEventListener('close', shut);
  $('again').addEventListener('click', () => { start(); cv.focus({ preventScroll: true }); }); $('snd').addEventListener('click', () => { try { snd.set(!snd.on); } catch { } label2(); cv.focus({ preventScroll: true }); });
  $('show').addEventListener('click', () => { robot = robot ? null : R.robot(); $('show').setAttribute('aria-pressed', String(!!robot)); cv.focus({ preventScroll: true }); });
  addEventListener('resize', () => { if (dlg.open) size(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held.clear(); if (run) { run = false; snd.music(false); } } else if (dlg.open && !run) { run = true; t0 = performance.now(); snd.music(s.phase === 'play'); requestAnimationFrame(loop); } });
  const PLAY = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW']);
  addEventListener('keydown', (e) => { if (!dlg.open || !PLAY.has(e.code) || (e.target.tagName === 'BUTTON' && e.code === 'Space')) return; keys[e.code] = true; e.preventDefault(); }); addEventListener('keyup', (e) => { delete keys[e.code]; });
  /* thumbs: slide between left and right without lifting */
  const lr = $('lr'), [li, ri] = lr.children, jp = $('jump'), paint = () => { const v = [...held.values()]; li.classList.toggle('dn', v.includes(-1)); ri.classList.toggle('dn', v.includes(1)); jp.classList.toggle('dn', v.includes('j')); }, side = (e) => { const b = lr.getBoundingClientRect(); return e.clientX < b.left + b.width / 2 ? -1 : 1; };
  lr.addEventListener('pointerdown', (e) => { lr.setPointerCapture(e.pointerId); held.set(e.pointerId, side(e)); paint(); }); lr.addEventListener('pointermove', (e) => { if (held.has(e.pointerId)) { held.set(e.pointerId, side(e)); paint(); } });
  jp.addEventListener('pointerdown', (e) => { jp.setPointerCapture(e.pointerId); held.set(e.pointerId, 'j'); paint(); }); for (const el of [lr, jp]) for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { held.delete(e.pointerId); paint(); });
  $('pad').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); $('pad').addEventListener('contextmenu', (e) => e.preventDefault());
}
</script>
</body>
</html>
'''


def tile(l):
    i, n, place, title, font, b, c, a = l[:8]
    up = ' class="up"' if i == 'climb' else ''
    pic = 'tiles/climb.png' if i == 'climb' else f'tiles/{i}.jpg'
    size = {'ink': 21, 'cartoon': 14, 'climb': 20, 'poster': 16, 'paper': 18, 'anime': 14, 'finale': 13}[i]
    return f'    <a href="#{i}"{up} style="--b:{b};--c:{c}"><img src="{pic}" alt=""><span style="font:400 {size}px/1.1 {font},sans-serif">{title}</span></a>'


def section(l):
    i, n, place, title, font, b, c, a, say, trick, foe, free, alt = l
    pic = '<div class="cab"><canvas id="demo" width="176" height="264" role="img" aria-label="The climb playing itself: an armadillo hops up a blue tower past ghouls in cone hats."></canvas><button type="button" class="big" id="go">Play the climb</button></div>' if i == 'climb' else f'<figure class="film"><video muted loop playsinline preload="none" data-src="clips/{i}.mp4" data-poster="clips/{i}.jpg" aria-label="{alt}"></video><button type="button" aria-label="Play the film"><svg class="a" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h5v18H5zM14 3h5v18h-5z"/></svg><svg class="b" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg></button></figure>'
    more = '<p class="note">These towers are real. Austin’s moonlight towers stand 165 feet tall with six lamps each, and they’re the last ones known in the world.</p>' if i == 'climb' else ''
    return f'''<section class="lv" id="{i}" style="--b:{b};--c:{c};--a:{a};--f:{font};--s:{dict(finale=.84, anime=.9, ink=1.2, climb=1.1).get(i, 1)}"><div class="in">
  {pic}
  <div class="txt"><p class="at">Level {n}: {place}</p><h2>{title}</h2><p class="say">{say}</p>
    <dl><dt>Trick</dt><dd>{trick}</dd><dt>Monster</dt><dd>{foe}</dd><dt>You free</dt><dd>{free}</dd></dl>{more}</div>
</div></section>
'''


html = HEAD.replace('TILES', '\n'.join(tile(l) for l in LEVELS)).replace('SECTIONS', '\n'.join(section(l) for l in LEVELS))
(HERE / 'index.html').write_text(html)
print(len(html), 'characters')
