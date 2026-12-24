import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** Android's back button or back swipe pauses a game first. A second one leaves it. */
export function useBackPauses(paused: boolean, pause: () => void) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (paused) return false;
      pause();
      return true;
    });
    return () => sub.remove();
  }, [paused, pause]);
}
