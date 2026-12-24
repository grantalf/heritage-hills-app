import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useRepo } from './data/provider';
import { DEMO } from './demo';
import { isDaytime, seasonOf, weatherToShow, type WeatherKind, type WeatherReport } from './sky';
import type { Season } from './theme';

/** Choices on the draft's try-it page. Empty means "as it really is". Never saved. */
export type SkyTry = { season?: Season; day?: boolean; weather?: WeatherKind };

type Sky = {
  season: Season;
  day: boolean;
  /** Nothing when the feed is down or late. */
  weather: WeatherKind | undefined;
  tried: SkyTry;
  setTried: (next: SkyTry) => void;
};

const Ctx = createContext<Sky | undefined>(undefined);
const MINUTE = 60_000;
/** Our own server, never a weather site. See D-UX-08. */
const ASK_EVERY = 30 * MINUTE;

export function SkyProvider({ children }: { children: ReactNode }) {
  const repo = useRepo();
  const [now, setNow] = useState(() => new Date());
  const [report, setReport] = useState<WeatherReport | undefined>(undefined);
  const [tried, setTried] = useState<SkyTry>({});

  // Look at the clock each minute, and when the person comes back to the app.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE);
    const back = AppState.addEventListener('change', (state) => state === 'active' && setNow(new Date()));
    return () => {
      clearInterval(timer);
      back.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const ask = () =>
      repo
        .ready()
        .then(() => repo.getWeather())
        .then((next) => active && setReport(next))
        // No message. An old report runs out by itself and the plain skyline returns.
        .catch(() => undefined);
    void ask();
    const timer = setInterval(ask, ASK_EVERY);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [repo]);

  const season = (DEMO && tried.season) || seasonOf(now);
  const day = DEMO && tried.day !== undefined ? tried.day : isDaytime(now);
  const weather = (DEMO && tried.weather) || weatherToShow(report, now);
  const value = useMemo<Sky>(() => ({ season, day, weather, tried, setTried }), [season, day, weather, tried]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSky(): Sky {
  const sky = useContext(Ctx);
  if (!sky) throw new Error('useSky must be used inside SkyProvider');
  return sky;
}
