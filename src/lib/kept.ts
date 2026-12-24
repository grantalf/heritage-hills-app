/**
 * Words typed into a board form but not posted yet. They stay on this phone only, so a
 * wrong tap or a phone call never loses them. "Delete my information" clears them too.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export type KeptForm = 'alert' | 'event' | 'minutes' | 'decision';
const FORMS: KeptForm[] = ['alert', 'event', 'minutes', 'decision'];
/** After a month, old words are more confusing than helpful. */
export const KEEP_DAYS = 30;

// The number goes up when the shape of a form changes, so old words cannot break a new form.
const key = (form: KeptForm) => `hh.board.kept.v1.${form}`;

export async function readKept<T extends object>(form: KeptForm, now = Date.now()): Promise<Partial<T> | undefined> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(key(form))) ?? 'null') as { at: number; draft: Partial<T> } | null;
    return saved && now - saved.at < KEEP_DAYS * 86_400_000 ? saved.draft : undefined;
  } catch {
    return undefined;
  }
}

export async function writeKept(form: KeptForm, draft: object | undefined): Promise<void> {
  try {
    if (draft) await AsyncStorage.setItem(key(form), JSON.stringify({ at: Date.now(), draft }));
    else await AsyncStorage.removeItem(key(form));
  } catch {
    // Storage can be unavailable (private browsing). The words are still on the screen.
  }
}

export const clearKept = async () => void (await Promise.all(FORMS.map((form) => writeKept(form, undefined))));
