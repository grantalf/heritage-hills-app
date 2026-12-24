/** Loads a level's pictures in the browser. Phones use pictures.ts. */
import { sheetsFor } from '@/lib/worlds/fit';
import { PICTURES } from '@/lib/worlds/pictures.generated';
import type { WorldId } from '@/lib/worlds/types';

export type Sheet = ImageBitmap | HTMLImageElement;
export type Pictures = { sheets: Record<string, Sheet>; release: () => void };

export const addressOf = (id: WorldId, sheet: string): string => (PICTURES[id][sheet] as unknown as { uri: string }).uri;

async function one(address: string): Promise<Sheet> {
  const im = new window.Image();
  const arrived = new Promise<void>((yes, no) => {
    im.onload = () => yes();
    im.onerror = () => no(new Error('no picture'));
  });
  im.src = address;
  // Unpacking ahead of time is only for speed. Some phones refuse it for large pictures, and then the picture itself is enough.
  await Promise.all([arrived, im.decode().catch(() => undefined)]);
  // An unpacked copy paints faster, and can be let go when the level closes.
  return typeof createImageBitmap === 'function' ? createImageBitmap(im).catch(() => im) : im;
}

export async function loadPictures(id: WorldId, es: boolean): Promise<Pictures> {
  const names = sheetsFor(id, es);
  const got = await Promise.allSettled(names.map((n) => one(addressOf(id, n))));
  const sheets = got.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const release = () => sheets.forEach((s) => 'close' in s && s.close());
  if (sheets.length < names.length) {
    release();
    throw new Error(`pictures of ${id} did not load`);
  }
  return { sheets: Object.fromEntries(names.map((n, i) => [n, sheets[i]])), release };
}
