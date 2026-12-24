/* The page: builds each contender's corner, runs only what is on screen, and wires the controls. */
'use strict';
{
  const STYLES = { golden, paper, ink, poster }, $ = (s, r = document) => r.querySelector(s);
  const INFO = [
    { id: 'golden', name: 'Golden Hour', fps: 30, bar: '#8f63c9',
      pitch: 'Pixel art lit like a film. Every dot is placed on a grid, but the light behaves like real light: it dithers through the sky, catches fur, and ripples in the creek.',
      jab: ['To Gig Poster', 'Three inks? I have more colors in one cloud.'],
      trick: 'Its trick: the light can follow the real time of day', ctl: [['Sunset', 'gold'], ['Night', 'night'], ['Day', 'day']],
      card: 'Startled armadillos jump straight up. Dilly made it a fighting style.',
      good: 'It keeps the arcade feel you chose and makes it look premium. It would match the app’s day and night skyline.', bad: 'Every frame of every character is drawn by hand or cleaned by hand. Small details can be hard for older eyes.', make: 'A pixel art tool makes first drafts from our own characters. I clean them up and add the light in code. The game already loads art in this format.' },
    { id: 'paper', name: 'Paper Creek', fps: 24, bar: '#e08a3c',
      pitch: 'A tiny theater made of cut paper. Layers slide past each other, every edge casts a shadow, and the critters move like puppets on a tabletop stage.',
      jab: ['To Golden Hour', 'Lovely pixels. Are they still loading?'],
      trick: 'Its trick: drag to lean and look around the set', ctl: 'lean',
      card: 'Cut from one sheet of tan paper. The bandana was the scrap.',
      good: 'It’s warm, tactile and easy to read. Kids could cut out their own critters for a neighborhood art contest.', bad: 'It’s gentle by nature, so big arcade hits feel softer. It’s also the furthest from the pixel look you picked.', make: 'Characters are built once as jointed puppets, so new moves are cheap. An illustrator would design the shapes, and code adds paper and shadow.' },
    { id: 'ink', name: 'Wet Ink', fps: 15, bar: '#2f9d95',
      pitch: 'A storybook that paints itself. The lines breathe as if someone is still drawing them. The ghouls have drained the color, and it floods back when you win.',
      jab: ['To Paper Creek', 'Cute scissors. Call me when your world comes back to life.'],
      trick: 'Its trick: rub the picture with your finger and paint the color back in', ctl: [['Drain the color', 'drain'], ['Paint it all', 'all']],
      card: 'Drawn with a scratchy pen, then a brush that had too much water.',
      good: 'Winning feels wonderful, because the whole world changes. It matches the hand-painted map you asked for.', bad: 'Busy lines can hide small things in a fast game. Watercolor is the hardest style to keep consistent across 47 critters.', make: 'An illustrator paints the key pieces. An image tool extends them, using only our own art as the guide. Code handles the spreading color.' },
    { id: 'poster', name: 'Gig Poster', fps: 15, bar: '#ff4b33',
      pitch: 'Loud, sweaty, screen-printed Austin. Three inks on colored paper, dots for shade, and plates that never quite line up. A moon tower stands guard and bats cross the sun.',
      jab: ['To Wet Ink', 'You’re still drying. I’ve already sold out two shows.'],
      trick: 'Its trick: swap three inks and it’s a new world', ctl: [['Hot night', 0], ['Moon tower', 1], ['Creek', 2]],
      card: 'Three inks, no apologies. Best seen stapled to a phone pole.',
      good: 'It’s the most Austin of the four, and you’d spot it from across the room. Each season is just a new set of inks.', bad: 'Only three inks means less detail and mood. It’s bold everywhere, so it can tire your eyes over a long session.', make: 'The cheapest to grow. Flat shapes are quick to draw, and one set of plates gives endless color versions.' },
  ];
  const SCORES = [['Jaw-drop on first look', [5, 4, 4, 5]], ['Easy to read for all ages', [3, 5, 3, 4]], ['Feels like a game', [5, 3, 4, 4]], ['Beautiful as a map', [4, 4, 5, 4]], ['Fits what you already chose', [5, 2, 5, 2]], ['Cheap to add more', [3, 4, 2, 5]]];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, jobs = [], ready = new Set(), force = {};
  let playing = !still, clock = still ? 6.2 : 0, last = performance.now();
  const wake = (id) => { if (!ready.has(id)) { STYLES[id].init(); ready.add(id); } return STYLES[id]; };

  const heart3 = (id) => { const px = id === 'golden', p = px ? 'M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z' : 'M12 21C5 15 2 12 2 7.500A5 5 0 0 1 12 6a5 5 0 0 1 10 1.500C22 12 19 15 12 21z', c = { golden: '#ff5a6e', paper: '#d8433f', ink: '#cf2f45', poster: '#ff4b33' }[id]; return [0, 1, 2].map(() => `<svg viewBox="${px ? '0 0 7 6' : '0 0 24 23'}"${px ? ' shape-rendering="crispEdges"' : ''}><path d="${p}" fill="${c}"${id === 'ink' ? ' stroke="#2b2233" stroke-width="2"' : ''}/></svg>`).join(''); };
  $('#fighters').innerHTML = INFO.map((f) => `<section class="c" id="${f.id}"><div class="wrap"><h2>${f.name}</h2><p class="pitch">${f.pitch}</p><p class="jab"><small>${f.jab[0]}</small>“${f.jab[1]}”</p></div>
    <div class="play"><canvas data-k="frame" role="img" aria-label="The bridge scene in the ${f.name} style"></canvas><div class="hud" aria-hidden="true"><span>${heart3(f.id)}</span>Mighty Bridge</div></div>
    <div class="wrap"><div class="ctl"><b>${f.trick}</b>${Array.isArray(f.ctl) ? f.ctl.map(([n, v]) => `<button type="button" data-v="${v}" aria-pressed="false">${n}</button>`).join('') : '<input id="lean" type="range" min="-16" max="16" step="0.5" value="0" aria-label="Lean left or right">'}</div>
    <div class="duo"><div><h3>The storybook map</h3><div class="map"><canvas data-k="map" role="img" aria-label="The neighborhood map in the ${f.name} style, not to scale"></canvas><span class="a">The Roaring Wall</span><span class="b">Mighty Bridge</span><span class="d">Shadowlands</span></div></div>
    <div><h3>Character card and moves</h3><div class="card"><canvas data-k="card" role="img" aria-label="Portrait of Dilly the armadillo"></canvas><div><h4>Dilly</h4><p>${f.card}</p><em>Play as Dilly</em></div></div><div class="strip"><canvas data-k="strip" role="img" aria-label="Walk, jump and cheer drawings"></canvas></div></div></div>
    <dl class="facts"><div><dt>Why it could win</dt><dd>${f.good}</dd></div><div><dt>Where it struggles</dt><dd>${f.bad}</dd></div><div><dt>How it gets made</dt><dd>${f.make}</dd></div></dl></div></section>`).join('');
  $('#rows').innerHTML = SCORES.map(([n, v]) => `<div><h3>${n}</h3>${v.map((s, i) => `<div><span>${INFO[i].name}</span><u role="img" aria-label="${s} out of 5"><s style="width:${s * 20}%;background:${INFO[i].bar}"></s></u></div>`).join('')}</div>`).join('');

  const seen = new IntersectionObserver((list) => list.forEach((e) => { const j = jobs.find((q) => q.el === e.target); if (j) { j.on = e.isIntersecting; j.due = 0; } }), { rootMargin: '120px' });
  const size = { frame: ['w', 'h'], map: ['mw', 'mh'], card: ['cw', 'ch'], strip: ['sw', 'sh'] };
  function job(el, id, kind, fps, arg) { const st = STYLES[id]; el.width = st[size[kind][0]]; el.height = st[size[kind][1]]; el.classList.toggle('px', !!st.pixel); const j = { el, id, kind, gap: 1000 / fps, arg, due: 0, on: false }; const old = jobs.findIndex((q) => q.el === el); if (old >= 0) { j.on = jobs[old].on; jobs[old] = j; } else { jobs.push(j); seen.observe(el); } return j; }
  for (const f of INFO) for (const c of document.querySelectorAll(`#${f.id} canvas`)) job(c, f.id, c.dataset.k, c.dataset.k === 'frame' ? f.fps : c.dataset.k === 'map' ? Math.min(20, f.fps) : 12, () => (c.dataset.k === 'frame' ? force[f.id] : undefined));

  /* the ring */
  const pick = { L: 'golden', R: 'poster' }, opts = (v) => INFO.map((f) => `<option value="${f.id}"${f.id === v ? ' selected' : ''}>${f.name}</option>`).join('');
  const corner = (side) => job($(side === 'L' ? '#left' : '#right'), pick[side], 'frame', INFO.find((f) => f.id === pick[side]).fps);
  for (const side of ['L', 'R']) { const s = $('#pick' + side); s.innerHTML = opts(pick[side]); s.onchange = () => { const o = side === 'L' ? 'R' : 'L'; if (s.value === pick[o]) { pick[o] = pick[side]; $('#pick' + o).value = pick[o]; } pick[side] = s.value; corner('L'); corner('R'); }; corner(side); }
  const split = $('#split'), bar = $('#stage i'); let touched = false;
  const cut = (v) => { $('#right').style.clipPath = `inset(0 0 0 ${v}%)`; bar.style.left = v + '%'; }; split.oninput = () => { touched = true; cut(+split.value); }; cut(50);
  /* drag anywhere on the picture, not only on the handle */
  const drag = (el, move) => { let down = false; const go = (e) => { const r = el.getBoundingClientRect(); move(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)); }; el.addEventListener('pointerdown', (e) => { down = true; try { el.setPointerCapture(e.pointerId); } catch (err) { /* fine without it */ } go(e); }); el.addEventListener('pointermove', (e) => down && go(e)); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => (down = false)); };
  drag($('#stage'), (x) => { touched = true; split.value = x * 100; cut(x * 100); });
  $('#pause').onclick = () => { playing = !playing; $('#pause').textContent = playing ? 'Pause' : 'Play'; last = performance.now(); }; if (still) $('#pause').textContent = 'Play';

  /* each signature trick */
  for (const id of ['golden', 'poster']) for (const b of document.querySelectorAll(`#${id} .ctl button`)) b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; document.querySelectorAll(`#${id} .ctl button`).forEach((q) => q.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', on); force[id] = on ? (id === 'poster' ? +b.dataset.v : b.dataset.v) : undefined; redraw(); };
  $('#lean').oninput = (e) => { force.paper = +e.target.value; redraw(); };
  drag($('#paper .play canvas'), (x) => { force.paper = (x - 0.5) * 32; $('#lean').value = force.paper; redraw(); });
  const drain = $('#ink [data-v=drain]'), all = $('#ink [data-v=all]'), mark = (b) => [drain, all].forEach((q) => q.setAttribute('aria-pressed', q === b));
  drain.onclick = () => { if (ready.has('ink')) ink.dry(); force.ink = 0; mark(drain); redraw(); };
  all.onclick = () => { force.ink = force.ink === 1 ? undefined : 1; if (ready.has('ink')) ink.dry(); mark(force.ink === 1 ? all : null); redraw(); };
  drag($('#ink .play canvas'), (x, y) => { if (force.ink !== 0) { ink.dry(); force.ink = 0; mark(drain); } wake('ink').rubAt(x * VW, y * VH, clock); redraw(); });
  const redraw = () => jobs.forEach((j) => (j.due = 0));

  /* the duet: the painted map opens into the pixel game */
  const duet = $('#duet'), D = duet.getContext('2d'), small = canvas(VW, VH), big = canvas(960, 600), place = [585, 335];
  const dj = { el: duet, gap: 1000 / 24, due: 0, on: false, draw(t) {
    const k = t % 15, open = ease(span(k, 3.4, 4.5)) * (1 - ease(span(k, 13.6, 14.6)));
    if (open < 1) { wake('ink').map(big.getContext('2d'), 6 + Math.min(k, 3.4)); const z = 1 + ease(span(k, 2.2, 4.4)) * 0.9; D.save(); D.translate(place[0], place[1] - 30); D.scale(z, z); D.translate(-place[0], -place[1]); D.drawImage(big, 0, 0); D.restore(); }
    if (open > 0) { wake('golden').frame(small.getContext('2d'), LOOP * 3 + clamp(k - 4.2, 0, 9.3), 'gold'); D.save(); D.beginPath(); D.arc(place[0], place[1] - 30, open * 900, 0, 7); D.clip(); D.imageSmoothingEnabled = false; D.drawImage(small, 0, 0, 960, 540); D.restore(); if (open < 1) { D.lineWidth = 12; D.strokeStyle = '#ffc85e'; D.beginPath(); D.arc(place[0], place[1] - 30, open * 900, 0, 7); D.stroke(); } }
  } };
  jobs.push(dj); seen.observe(duet);

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now; if (playing) clock += dt;
    if (!touched && playing && clock < 9) { const v = 50 + Math.sin(clock * 0.9) * 32 * Math.min(1, clock); split.value = v; cut(v); }
    let started = 0;
    for (const j of jobs) { if (!j.on || now < j.due) continue; if (j.id && !ready.has(j.id)) { if (started++) continue; wake(j.id); } const first = j.due === 0; j.due = now + j.gap - 4; if (!playing && !first) continue; if (j.draw) j.draw(clock); else STYLES[j.id][j.kind](j.el.getContext('2d'), clock, j.arg ? j.arg() : undefined); }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
