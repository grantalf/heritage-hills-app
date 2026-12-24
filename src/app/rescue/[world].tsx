/**
 * One rescue level: its page, the game, and the rescue card. The storybook map
 * and the level list open it as /rescue/ink, /rescue/cartoon and so on.
 * Which levels neighbors can open is decided in lib/worlds/release.ts.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';

import { createSfx } from '@/components/arcade/sfx';
import { EmptyState, Screen } from '@/components/ui';
import { WorldEnd, type Ending } from '@/components/worlds/end';
import { createMusic } from '@/components/worlds/music';
import { loadPictures, type Pictures } from '@/components/worlds/pictures';
import { WorldPlay } from '@/components/worlds/play';
import { WorldTitle } from '@/components/worlds/title';
import { useProgress } from '@/lib/arcade/use-progress';
import { DEMO } from '@/lib/demo';
import { useT } from '@/lib/i18n';
import { worldInfo, type WorldInfo } from '@/lib/worlds/catalog';
import { recordRescue } from '@/lib/worlds/progress';
import { visibleWorlds, worldStatus } from '@/lib/worlds/release';
import { REPLAY, tallyOf, WorldSession } from '@/lib/worlds/session';
import { isWorldId } from '@/lib/worlds/types';

export default function RescueLevelScreen() {
  const { t } = useT();
  const { world: id } = useLocalSearchParams<{ world: string }>();
  const status = isWorldId(id) ? worldStatus(id, new Date(), DEMO) : 'hidden';
  if (!isWorldId(id) || status === 'hidden')
    return (
      <Screen title={t('worlds.title')}>
        <EmptyState icon={Clock} title={t('worlds.gone')} />
      </Screen>
    );
  return <Level key={id} world={worldInfo(id)} preview={status === 'preview'} />;
}

/** Unpacks the level's pictures as soon as its page opens, and lets them go when it closes. */
function usePictures(world: WorldInfo, es: boolean): { pictures: Pictures | null; failed: boolean; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const want = `${world.id} ${es} ${attempt}`;
  const [got, setGot] = useState<{ want: string; pictures: Pictures | null }>({ want: '', pictures: null });
  useEffect(() => {
    let live = true;
    let held: Pictures | null = null;
    loadPictures(world.id, es)
      .then((pictures) => {
        if (!live) return pictures.release();
        held = pictures;
        setGot({ want, pictures });
      })
      .catch(() => live && setGot({ want, pictures: null }));
    return () => {
      live = false;
      held?.release();
    };
  }, [world.id, es, want]);
  const here = got.want === want;
  return { pictures: here ? got.pictures : null, failed: here && !got.pictures, retry: () => setAttempt((n) => n + 1) };
}

function Level({ world, preview }: { world: WorldInfo; preview: boolean }) {
  const { language } = useT();
  const [progress, save] = useProgress();
  const [mode, setMode] = useState<'title' | 'play' | 'end'>('title');
  const [ending, setEnding] = useState<Ending | null>(null);
  const [session] = useState(() => new WorldSession());
  const { pictures, failed, retry } = usePictures(world, language === 'es');
  const sfx = useMemo(() => createSfx(), []);
  useEffect(() => () => sfx.release(), [sfx]);
  const music = useMemo(() => createMusic(world.id), [world.id]);
  useEffect(() => () => music.release(), [music]);

  const start = (watch: boolean) => {
    sfx.unlock();
    music.unlock();
    session.start(world.id, { viewW: REPLAY.viewW, gentle: progress.difficulty === 'gentle', seed: Date.now() % 100000, watch });
    setMode('play');
  };
  const list = visibleWorlds(new Date(), DEMO);
  const next = list[list.indexOf(world.id) + 1] ?? null;

  const page =
    mode === 'play' ? (
      <WorldPlay
        world={world}
        session={session}
        pictures={pictures}
        failed={failed}
        retry={retry}
        sound={progress.sound}
        setSound={(sound) => save({ ...progress, sound })}
        music={progress.music ? music : null}
        playSound={(name) => sfx.play(name)}
        onDone={() => {
          const found = session.around.hud.found;
          const tally = session.game && tallyOf(session.game);
          const result = session.watching ? null : recordRescue(progress, world, found, tally);
          if (result) save(result.progress);
          setEnding({ found, result, tally });
          setMode('end');
        }}
        onRestart={() => start(session.watching)}
        onPlay={() => start(false)}
        onQuit={() => setMode('title')}
      />
    ) : mode === 'end' && ending ? (
      <WorldEnd world={world} ending={ending} next={next} session={session} pictures={pictures} onAgain={() => start(false)} onPlay={() => start(false)} />
    ) : (
      <WorldTitle world={world} preview={preview} progress={progress} save={save} onPlay={() => start(false)} onWatch={() => start(true)} />
    );
  return (
    <>
      {/* On iPhones a swipe from the left edge goes back a page. The Run button is right there, so not while playing. */}
      <Stack.Screen options={{ gestureEnabled: mode !== 'play' }} />
      {page}
    </>
  );
}
