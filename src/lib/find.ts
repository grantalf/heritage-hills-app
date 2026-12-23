/**
 * Plain search for "What do you need?" on Home. It matches words, on the phone.
 * Nothing typed is saved or sent, and no AI service is used (decision D-UX-02).
 */
import type { L } from './data/types';

export type FindItem = {
  id: string;
  title: L;
  detail?: L;
  /** More words people might use, in both languages. */
  words?: string;
};

/** Words that say nothing about what someone needs. */
const FILLER = new Set(
  ('a an and are can do does for from get have help how i in is it me my need of on or our someone the this to want we what when where who with you your ' +
    'al algo como con cuando de del donde el ella en es esta este hay la las lo los me mi necesito para por puedo que quien quiero se ser su un una y yo').split(' '),
);

/** Lower case, no accents, no punctuation: "¿Árbol?" becomes "arbol". */
export function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function searchWords(query: string): string[] {
  const all = plain(query).split(' ').filter(Boolean);
  const useful = all.filter((w) => w.length > 1 && !FILLER.has(w));
  return [...new Set(useful)];
}

/** "ladders" finds "ladder", and "ladder" finds "ladders". */
function matches(have: string, want: string): boolean {
  if (have === want) return true;
  const short = have.length < want.length ? have : want;
  const long = have.length < want.length ? want : have;
  return short.length >= 3 && long.startsWith(short);
}

export function find<T extends FindItem>(query: string, items: readonly T[], limit = 8): T[] {
  const wanted = searchWords(query);
  if (wanted.length === 0) return [];
  const scored = items.map((item, order) => {
    const title = plain(`${item.title.en} ${item.title.es}`).split(' ');
    const rest = plain(`${item.words ?? ''} ${item.detail?.en ?? ''} ${item.detail?.es ?? ''}`).split(' ');
    let score = 0;
    for (const w of wanted) {
      if (title.some((h) => matches(h, w))) score += 3;
      else if (rest.some((h) => matches(h, w))) score += 1;
    }
    return { item, score, order };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.item);
}
