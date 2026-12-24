/** Saved stamps and settings of the rescue games, on this phone only. Give it a new `visit` number to read them again. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { emptyProgress, parseProgress, PROGRESS_KEY, type Progress } from './progress';

export function useProgress(visit = 0): [Progress, (next: Progress) => void, boolean] {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(PROGRESS_KEY)
      .then((raw) => live && setProgress(parseProgress(raw)))
      .catch(() => undefined)
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [visit]);
  const save = useCallback((next: Progress) => {
    setProgress(next);
    AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);
  return [progress, save, ready];
}
