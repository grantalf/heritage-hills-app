/**
 * Loads a level's pictures on phones. Each sheet is unpacked once and shared by
 * every view that shows a piece of it, then let go when the level closes. A
 * level needs 20 to 120 MB while it is open, so this matters on older phones.
 */
import { Image, type ImageRef } from 'expo-image';

import { sheetsFor } from '@/lib/worlds/fit';
import { PICTURES } from '@/lib/worlds/pictures.generated';
import type { WorldId } from '@/lib/worlds/types';

export type Pictures = { sheets: Record<string, ImageRef>; release: () => void };

export async function loadPictures(id: WorldId, es: boolean): Promise<Pictures> {
  const names = sheetsFor(id, es);
  const got = await Promise.allSettled(names.map((n) => Image.loadAsync(PICTURES[id][n])));
  const refs = got.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const release = () => refs.forEach((r) => r.release());
  if (refs.length < names.length) {
    release();
    throw new Error(`pictures of ${id} did not load`);
  }
  return { sheets: Object.fromEntries(names.map((n, i) => [n, refs[i]])), release };
}
