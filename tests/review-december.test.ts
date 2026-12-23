/** Problems found by the December 23, 2026 app review (R-06, R-07, R-10, D-MAP-01). */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SampleRepository } from '../src/lib/data/sample';
import { austinDate } from '../src/lib/dates';
import { en } from '../src/lib/i18n/en';
import { es } from '../src/lib/i18n/es';
import { placeById } from '../src/lib/quest/places';
import { tabLabelSize, tabWidth } from '../src/lib/tab-label';

test('an evening decision keeps its Austin date (R-06)', () => {
  // 7 PM on December 3 in Austin is already December 4 in world time.
  assert.equal(austinDate('2026-12-04T01:00:00.000Z', 'en'), 'Dec 3, 2026');
  assert.equal(austinDate('2026-07-04T00:30:00.000Z', 'en'), 'Jul 3, 2026');
});

test('visitors cannot add items or pets, even from a direct link (R-07)', async () => {
  const repo = new SampleRepository();
  const item = { category: 'tool', title: 'Hand saw', condition: 'Good' } as const;
  const pet = { name: 'Rex', kind: 'dog', about: 'Loves naps in the sun', hello: 'Slow hand' } as const;
  await assert.rejects(repo.addShareItem(item), /sign-in/);
  await assert.rejects(repo.addPet(pet), /sign-in/);
  await repo.setRole('neighbor');
  await repo.addShareItem(item);
  await repo.addPet(pet);
  assert.ok((await repo.listShareItems()).some((i) => i.title.en === 'Hand saw'));
  assert.ok((await repo.listPets()).some((p) => p.name === 'Rex'));
});

test('every menu label fits on one line, in both languages and at every text size (R-10)', () => {
  for (const words of [en, es]) {
    const labels = [words['tabs.home'], words['tabs.events'], words['tabs.neighbors'], words['tabs.nature'], words['tabs.more']];
    for (const width of [352, 382, 422]) {
      for (const wanted of [13, 15, 18, 28]) {
        const size = tabLabelSize(labels, wanted, width);
        assert.ok(size >= 11 && size <= wanted);
        assert.ok(labels.reduce((sum, l) => sum + tabWidth(l, size), 0) <= width, `${width} wide, ${wanted} wanted`);
      }
    }
  }
});

test('the Roaring Wall is west and the Shadowlands are east (D-MAP-01)', () => {
  assert.ok(placeById('roaringwall')!.at[0] < placeById('frontier')!.at[0]);
  assert.match(en['world.alt'], /Shadowlands are on the far east, the Roaring Wall on the far west/);
  assert.match(es['world.alt'], /Tierras de Sombra están al extremo este, el Muro Rugiente al extremo oeste/);
  for (const words of [en, es]) assert.ok(!Object.values(words).some((v) => /Frontier Lands|Tierras de la Frontera/.test(v)));
});
