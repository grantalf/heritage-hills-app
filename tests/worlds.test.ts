/**
 * The nine drawn rescue levels: release switches, words, map places, rules,
 * recordings, pictures, buttons, saved stamps and tunes. The rules of the two
 * board levels have a file of their own (boards.test.ts).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { emptyProgress, parseProgress } from '../src/lib/arcade/progress';
import { SOUNDS } from '../src/lib/arcade/sound';
import { critters } from '../src/lib/data/game-content';
import { en } from '../src/lib/i18n/en';
import { es } from '../src/lib/i18n/es';
import { translate } from '../src/lib/i18n/translate';
import { rescueHome, worldLink } from '../src/lib/quest/levels';
import { PLACES, placeById } from '../src/lib/quest/places';
import { createAcross, stepAcross } from '../src/lib/worlds/across';
import { ACROSS } from '../src/lib/worlds/across-levels';
import { ATLAS } from '../src/lib/worlds/atlas.generated';
import { FINDS, WORLDS, worldInfo } from '../src/lib/worlds/catalog';
import { climbRobot, createClimb, stepClimb } from '../src/lib/worlds/climb';
import { addPlat, FLOOR } from '../src/lib/worlds/core';
import { BOARD, fitStage, sheetsFor } from '../src/lib/worlds/fit';
import { sceneOf } from '../src/lib/worlds/looks';
import { shake } from '../src/lib/worlds/looks/across-look';
import { hitsOf, renderSong, SONGS, songLength, stepsIn } from '../src/lib/worlds/music';
import { newsFor, soundsOf, startNews } from '../src/lib/worlds/news';
import { bestFinds, isRescued, recordRescue, worldCritters } from '../src/lib/worlds/progress';
import { isOut, RELEASE, visibleWorlds, worldStatus, type Switch } from '../src/lib/worlds/release';
import { robot } from '../src/lib/worlds/robot';
import { isBox, Pen, type Scene } from '../src/lib/worlds/scene';
import { isClimb, newRun, packKeys, REPLAY, stepGame, unpackKeys, WorldSession, type Game } from '../src/lib/worlds/session';
import { REPLAYS } from '../src/lib/worlds/replays.generated';
import { BEAT } from '../src/lib/worlds/tricks';
import { isBoardId, NO_KEYS, RUN_IDS, STEP, WORLD_IDS, type Happening, type WorldId } from '../src/lib/worlds/types';
import { contrast } from './contrast.test';

// A picture that does not exist is an error here. In the app it is only left out.
Pen.strict = true;
const ALL_OFF = Object.fromEntries(WORLD_IDS.map((id) => [id, 'off'])) as Record<WorldId, Switch>;

// ---------- release switches ----------

test('a level comes out on its day, in Austin, and not a minute before', () => {
  // March 1 starts at 6:00 in the morning in London time, because Austin is six hours behind in winter.
  assert.equal(isOut('2027-03-01', new Date('2027-03-01T05:59:00Z')), false);
  assert.equal(isOut('2027-03-01', new Date('2027-03-01T06:00:00Z')), true);
  assert.equal(isOut('2027-03-01', new Date('2027-07-04T12:00:00Z')), true);
  assert.equal(isOut('on', new Date()), true);
  assert.equal(isOut('off', new Date('2099-01-01')), false);
});

test('a typing mistake in a switch never releases a level', () => {
  for (const bad of ['On', 'yes', 'true', '', '2020-1-1', '2020-13-01', '2020-02-30', '01-01-2020', 'soon']) assert.equal(isOut(bad as Switch, new Date('2030-01-01')), false, bad);
});

test('neighbors never see a level that is off; the draft shows it with a tag', () => {
  const now = new Date('2027-01-01T18:00:00Z');
  assert.deepEqual(visibleWorlds(now, false, ALL_OFF), []);
  assert.deepEqual(visibleWorlds(now, true, ALL_OFF), [...WORLD_IDS]);
  assert.equal(worldStatus('ink', now, true, ALL_OFF), 'preview');
  assert.equal(worldStatus('ink', now, false, ALL_OFF), 'hidden');
  assert.deepEqual(visibleWorlds(now, false, { ...ALL_OFF, paper: 'on', ink: '2026-12-31' }), ['ink', 'paper']);
  for (const id of WORLD_IDS) assert.ok(id in RELEASE, id);
});

test('the map and the More tab follow the switches', () => {
  const now = new Date('2020-01-01T18:00:00Z');
  for (const id of WORLD_IDS) {
    const link = worldLink(id, now, true);
    assert.ok(link.ready && link.href === `/rescue/${id}`, id);
  }
  // In 2020 nothing can be out by date, so only levels switched to plain "on" may show.
  const on = WORLD_IDS.filter((id) => RELEASE[id] === 'on');
  assert.deepEqual(WORLD_IDS.filter((id) => worldLink(id, now, false).ready), on);
  assert.equal(rescueHome(now, false), on.length ? '/rescue' : '/brawler');
});

// ---------- words and places ----------

test('every level has a name, a story, a trick, a monster and a tip in both languages', () => {
  assert.equal(WORLDS.length, 9);
  for (const w of WORLDS)
    for (const k of ['title', 'look', 'story', 'trick', 'monster', 'tip'] as const) {
      assert.ok(w[k].en.length > 1 && w[k].es.length > 1, `${w.id} ${k}`);
      if (k !== 'look') assert.notEqual(w[k].en, w[k].es, `${w.id} ${k}`);
      assert.ok(!/[—–]/.test(w[k].en + w[k].es), `${w.id} ${k}: no long dashes`);
    }
  assert.equal(new Set(WORLDS.map((w) => w.title.en)).size, 9);
});

test('every level frees wild animals from the field guide', () => {
  for (const w of WORLDS) {
    assert.ok(w.critters.length > 0);
    assert.equal(worldCritters(w).length, w.critters.length, w.id);
    for (const id of w.critters) assert.ok(critters.some((c) => c.id === id), id);
  }
});

test('each level sits at one place on the map, and never at the school, a home or the garden (D-073)', () => {
  for (const w of WORLDS) {
    const at = PLACES.filter((p) => p.activities.some((a) => a.kind === 'world' && a.world === w.id));
    assert.deepEqual(at.map((p) => p.id), [w.place], w.id);
  }
  for (const id of ['school', 'garden'] as const) assert.ok(!placeById(id)!.activities.some((a) => a.kind === 'world' || a.kind === 'rescue'), id);
});

const KINDS: Happening[] = ['jump', 'highjump', 'land', 'spring', 'bonk', 'hurt', 'back', 'help', 'pick', 'save', 'crack', 'swing', 'paint', 'pull', 'hop', 'nope', 'gap', 'tab', 'warn', 'shot', 'gust', 'zap', 'updraft', 'wake', 'aim', 'slam', 'stuck', 'charge', 'crash', 'roar', 'tired', 'bosshit', 'bosspoof', 'lamp', 'win', 'thanks',
  'sew', 'double', 'flick', 'hit', 'undone', 'button', 'gift', 'loose', 'zip', 'hoot', 'boo', 'shake', 'card', 'part', 'bunch', 'lasso', 'untie', 'yank', 'nap',
  'toss', 'knock', 'stick', 'pop', 'drop', 'candy', 'free', 'crank', 'relight', 'dry', 'soak', 'egg', 'golden', 'swap', 'board', 'cleared', 'splat', 'low'];
test('everything that can be said is written in both languages, with no blanks left', () => {
  for (const id of WORLD_IDS) {
    const lines = [startNews(id), ...KINDS.flatMap((kind) => [-1, 0, 1, 2, 3, 4, 5].map((n) => newsFor(id, { kind, x: 0, y: 0, n }, { hero: { hearts: 2 } } as Game)))];
    for (const line of lines) {
      if (!line) continue;
      for (const lang of ['en', 'es'] as const) {
        const text = translate(lang, line.key, line.vars);
        assert.ok(text && text !== line.key && !/[{}]/.test(text), `${id} ${line.key} ${lang}: ${text}`);
      }
      assert.notEqual(en[line.key], es[line.key], line.key);
    }
    for (const kind of KINDS) for (const name of soundsOf(id, [{ kind, x: 0, y: 0 }])) assert.ok(name in SOUNDS, name);
  }
});

test('a crowded moment makes three sounds at most, and none twice', () => {
  const all = KINDS.map((kind) => ({ kind, x: 0, y: 0 }));
  const names = soundsOf('ink', [...all, ...all]);
  assert.equal(names.length, 3);
  assert.equal(new Set(names).size, 3);
});

test('words on the level bars are easy to read', () => {
  for (const { id, colors } of WORLDS) {
    assert.ok(contrast(colors.on, colors.bar) >= 4.5, `${id} words`);
    assert.ok(contrast(colors.accent, colors.bar) >= 4.5, `${id} accent`);
  }
});

// ---------- the rules ----------

/** Plays the recording and hands every step to `look`. */
function replay(id: WorldId, look?: (g: Game, w: WorldSession) => void, max = 60 * 420): WorldSession {
  const w = new WorldSession();
  w.start(id, { viewW: REPLAY.viewW, gentle: true, seed: 1, watch: true });
  for (let i = 0; i < max && w.game!.phase !== 'won' && !w.lost; i++) {
    w.advance(STEP + 1e-9, REPLAY.viewW);
    look?.(w.game!, w);
  }
  return w;
}

test('"Watch it play" finishes every level, so the recordings match the rules', () => {
  for (const id of WORLD_IDS) {
    const w = replay(id);
    assert.equal(w.lost, false, `${id}: run npm run worlds:record`);
    assert.equal(w.game!.phase, 'won', `${id}: run npm run worlds:record`);
    assert.equal(w.around.line?.key, 'world.say.thanks', id);
    assert.ok(w.photo, `${id} has a photo`);
  }
});

test('a recording that stops too soon ends the show instead of standing still for good', () => {
  const w = new WorldSession();
  w.start('ink', { viewW: 195, gentle: true, seed: 1, watch: true });
  (w as unknown as { tape: Generator }).tape = unpackKeys('i30');
  for (let i = 0; i < 60 * 8; i++) w.advance(STEP + 1e-9, 195);
  assert.equal(w.lost, true);
});

test('button presses survive being packed as text', () => {
  const keys = [...unpackKeys(REPLAYS.paper)];
  assert.equal(packKeys(keys), REPLAYS.paper);
});

test('a robot that dithers like a person still finishes every level on Gentle', () => {
  for (const id of RUN_IDS) {
    const g = newRun(id, { viewW: 200, gentle: true, seed: 5 });
    const across = robot(0.6, 11);
    const up = climbRobot();
    for (let i = 0; i < 60 * 240 && g.phase !== 'rescue'; i++) {
      stepGame(g, isClimb(g) ? up(g) : across(g));
      g.events = [];
    }
    assert.equal(g.phase, 'rescue', `${id} after ${g.t.toFixed(0)} seconds and ${g.falls} falls`);
  }
});

test('nobody can lose: a player who does nothing, or runs into everything, only goes back a little', () => {
  for (const id of RUN_IDS)
    for (const gentle of [true, false])
      for (const x of [0, 1]) {
        const g = newRun(id, { viewW: 200, gentle, seed: 3 });
        for (let i = 0; i < 60 * 45; i++) {
          stepGame(g, { x, jump: false, act: false });
          g.events = [];
          assert.ok(Number.isFinite(g.hero.x) && Number.isFinite(g.hero.y), `${id} step ${i}`);
        }
        assert.ok(g.hero.hearts > 0 && g.hero.hearts <= 3, id);
      }
});

test('falling twice in the same gap on Gentle makes a bridge, and every level draws it', () => {
  for (const id of RUN_IDS) {
    if (id === 'climb') continue;
    const s = createAcross(ACROSS[id], { viewW: 195, gentle: true, seed: 1 });
    // Running without ever jumping falls into the first gap again and again.
    let helped = false;
    for (let i = 0; i < 60 * 60 && !helped; i++) {
      stepAcross(s, { x: 1, jump: false, act: false });
      helped = s.events.some((e) => e.kind === 'help');
      s.events = [];
    }
    assert.ok(helped, `${id}: help came`);
    // The bridge itself, right in front of him, in every look.
    const bridge = addPlat(s, { kind: 'beam', art: 'help', x: s.hero.x - 20, w: 60, y: FLOOR, layer: s.hero.layer });
    const count = (sc: Scene) => sc.layers.reduce((n, l) => n + l.items.length, 0);
    const view = { w: 195, h: 200, calm: false, es: false };
    const withIt = count(sceneOf(s, view));
    s.plats = s.plats.filter((p) => p !== bridge && p !== s.plats.at(-1));
    assert.ok(withIt > count(sceneOf(s, view)), `${id}: the bridge can be seen`);
  }
});

// ---------- pictures ----------

test('every picture a level asks for exists, on every width, with and without Reduce Motion', () => {
  const view = { h: 200 };
  for (const id of WORLD_IDS) {
    let most = 0;
    let n = 0;
    const names = new Set(sheetsFor(id, false));
    const spanish = new Set(sheetsFor(id, true));
    replay(id, (g, session) => {
      if (n++ % 13) return;
      for (const [w, calm, isEs] of id === 'climb' ? ([[176, false, false], [176, true, true]] as const) : isBoardId(id) ? ([[200, false, false], [200, true, true]] as const) : ([[190, false, false], [240, true, true]] as const)) {
        const scene = sceneOf(g, { ...view, h: id === 'climb' ? 264 : isBoardId(id) ? (calm ? BOARD.most : BOARD.least[id]) : 200, w, calm, es: isEs, hand: isBoardId(id) ? session.hand : undefined });
        const keys = new Set<string>();
        for (const l of scene.layers) {
          assert.ok(Number.isFinite(l.x) && Number.isFinite(l.y), `${id} layer ${l.k}`);
          assert.ok(!keys.has(l.k), `${id}: two layers named ${l.k}`);
          keys.add(l.k);
          const inside = new Set<string>();
          for (const i of l.items) {
            assert.ok([i.x, i.y, i.a].every(Number.isFinite), `${id} ${i.k}`);
            if (isBox(i)) continue;
            const m = ATLAS[id][i.s];
            assert.ok(m && (isEs ? spanish : names).has(i.s), `${id} ${i.s} is loaded in this language`);
            assert.ok(i.f >= 0 && i.f < m.cols * m.rows, `${id} ${i.s} ${i.f}`);
            assert.ok(!inside.has(`${i.k}|${i.s}`), `${id}: two pictures named ${i.k} in ${l.k} at ${g.t.toFixed(1)}`);
            inside.add(`${i.k}|${i.s}`);
          }
        }
        most = Math.max(most, scene.layers.reduce((sum, l) => sum + l.items.length, 0));
      }
    });
    assert.ok(most < 230, `${id} draws ${most} pictures at once`);
  }
});

test('Rush Hour only loads the letters of one language', () => {
  assert.ok(sheetsFor('poster', false).every((n) => !/Es\d/.test(n)));
  assert.ok(sheetsFor('poster', true).every((n) => !/En\d/.test(n)));
  assert.ok(sheetsFor('poster', true).length < Object.keys(ATLAS.poster).length);
});

test('with Reduce Motion nothing shakes and the far hills stay still', () => {
  for (const id of ['ink', 'cartoon', 'poster', 'paper', 'anime', 'finale'] as const) {
    const far = new Map<string, number>();
    replay(id, (g) => {
      if (!('lv' in g)) return;
      assert.deepEqual(shake(g, { w: 195, h: 200, calm: true, es: false }), [0, 0]);
    }, 60 * 30);
    // Same moment, two places: only layers that move together with the ground may change.
    const g = newRun(id, REPLAY);
    if (isClimb(g)) continue;
    const at = (cam: number) => sceneOf({ ...g, cam }, { w: 195, h: 200, calm: true, es: false }).layers;
    for (const l of at(0)) far.set(l.k, l.x);
    for (const l of at(100)) if (far.has(l.k)) {
      const slid = Math.abs(l.x - far.get(l.k)!);
      assert.ok(slid < 0.01 || Math.abs(slid - 100) < 0.01, `${id} ${l.k} drifts by ${slid}`);
    }
  }
});

test('the picture fits the screen, and tiles always meet on a whole dot', () => {
  for (const id of WORLD_IDS)
    for (const dots of [1, 1.5, 2, 2.625, 3, 3.5])
      for (const [w, h] of [[320, 300], [360, 330], [390, 480], [430, 560], [640, 700], [300, 200]]) {
        const f = fitStage(id, w, h, dots, false);
        assert.ok(f.w * f.u <= w + 0.01 || f.u * dots === 1, `${id} ${w}x${h}@${dots} is ${f.w * f.u} wide`);
        assert.ok(f.h * f.u <= h + 0.01 || f.u * dots === 1, `${id} ${w}x${h}@${dots} is ${f.h * f.u} tall`);
        assert.ok(id === 'climb' || (f.w >= 190 && f.w <= 240), `${id} shows ${f.w}`);
        if (isBoardId(id)) assert.ok(f.w === BOARD.w && f.h >= BOARD.least[id] && f.h <= BOARD.most, `${id} shows ${f.w} by ${f.h}`);
        assert.ok(isBoardId(id) || Number.isInteger(Math.round(f.u * dots * 4 * 1e6) / 1e6), `${id} ${f.u * dots}`);
      }
  assert.equal(fitStage('ink', 390, 500, 3, true).w, REPLAY.viewW);
});

// ---------- saved stamps ----------

test('finishing a level saves a stamp for each critter once, and the best find', () => {
  const w = worldInfo('anime');
  const first = recordRescue(emptyProgress(), w, 4);
  assert.deepEqual(first.newStamps, ['anime:cardinal', 'anime:bluejay']);
  assert.equal(first.newBest, true);
  assert.ok(isRescued(first.progress, w));
  const again = recordRescue(first.progress, w, 2);
  assert.deepEqual(again.newStamps, []);
  assert.equal(again.newBest, false);
  assert.equal(bestFinds(again.progress, w), 4);
  assert.equal(bestFinds(recordRescue(first.progress, w, 99).progress, w), FINDS);
  const saved = parseProgress(JSON.stringify({ ...first.progress, music: false }));
  assert.deepEqual(saved.stamps, first.progress.stamps);
  assert.equal(saved.music, false);
  assert.equal(parseProgress('{}').music, true);
});

// ---------- tunes ----------

test('every tune is whole: parts line up, notes are real, the loop is quiet and clean', () => {
  for (const id of WORLD_IDS) {
    const song = SONGS[id];
    for (const p of song.parts) {
      assert.equal(stepsIn(p), song.beats * p.steps, `${id} ${p.voice}`);
      for (const h of hitsOf(song, p)) assert.ok(h.at >= 0 && h.at < songLength(song) && h.dur > 0 && (h.f === 0 || (h.f > 60 && h.f < 1400)), `${id} ${p.voice} ${h.f}`);
    }
    const wave = renderSong(id, 8000);
    let peak = 0;
    for (const v of wave) peak = Math.max(peak, Math.abs(v));
    assert.ok(peak > 0.2 && peak < 0.95, `${id} peak ${peak}`);
  }
});

test('the midnight cartoon and its tune keep the same beat', () => {
  assert.equal(60 / SONGS.cartoon.tempo, BEAT);
  assert.equal(SONGS.cartoon.beats % 8, 0);
});

test('the climb can be finished on Classic too', () => {
  const s = createClimb({ gentle: false, seed: 4 });
  const bot = climbRobot();
  for (let i = 0; i < 60 * 300 && s.phase !== 'rescue'; i++) {
    stepClimb(s, bot(s));
    s.events = [];
  }
  assert.equal(s.phase, 'rescue');
  assert.deepEqual(NO_KEYS, { x: 0, jump: false, act: false });
});
