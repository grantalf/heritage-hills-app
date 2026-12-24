/** A level's own page: its picture, story, how to play, settings, and one big Play button. */
import { router } from 'expo-router';
import { Eye, EyeOff, List, Music, Play, Volume2, VolumeX } from 'lucide-react-native';
import { Platform, View } from 'react-native';

import { CritterPic } from '@/components/game';
import { Bullets, Btn, Card, Choices, Notice, Screen, Tag, Txt } from '@/components/ui';
import { stampId, type Progress } from '@/lib/arcade/progress';
import { useT } from '@/lib/i18n';
import { space } from '@/lib/theme';
import type { WorldInfo } from '@/lib/worlds/catalog';
import { bestFinds, bestTally, isRescued, worldCritters } from '@/lib/worlds/progress';
import { isBoardId } from '@/lib/worlds/types';

import { LevelCard } from './card';

/** The critters you sew on, and their pictures in the field guide. */
const FRIENDS = [['cotton', 'cottontail'], ['buzz', 'bumblebee'], ['turtle', 'slider'], ['possum', 'opossum'], ['ollie', 'owl'], ['dilly', 'armadillo']] as const;

export function WorldTitle({ world, preview, progress, save, onPlay, onWatch }: { world: WorldInfo; preview: boolean; progress: Progress; save: (p: Progress) => void; onPlay: () => void; onWatch: () => void }) {
  const { t, tl } = useT();
  const best = bestFinds(progress, world);
  const note = t('worlds.best', { n: best });
  const done = isRescued(progress, world);
  /** Your best in the two board levels, on the difficulty that is chosen now. */
  const mark = isBoardId(world.id) ? bestTally(progress, world.id, progress.difficulty === 'gentle') : null;
  const level = t(`rescue.${progress.difficulty}`);
  const place = t(`place.${world.place}.name`);
  const how =
    world.id === 'quilt'
      ? [tl(world.trick), ...([1, 2, 3, 4, 5] as const).map((n) => t(`worlds.quilt.how${n}`))]
      : world.id === 'pinata'
        ? [tl(world.trick), ...([1, 2, 3, 4, 5] as const).map((n) => t(`worlds.pinata.how${n}`))]
        : [...(world.buttons.run ? [t('worlds.howRun'), t('worlds.howJump')] : [t('worlds.howOnlyJump')]), tl(world.trick), t('worlds.howFind'), t('worlds.howLose')];
  const hint = world.id === 'quilt' || world.id === 'pinata' ? t(`worlds.${world.id}.${progress.difficulty}Hint`) : progress.difficulty === 'classic' ? t('worlds.classicHint') : world.id === 'climb' ? t('worlds.gentleHintClimb') : t('worlds.gentleHint');
  return (
    <Screen title={tl(world.title)} hideTitle footer={<Btn icon={Play} label={t('worlds.play')} onPress={onPlay} />}>
      <View accessible accessibilityRole="header" accessibilityLabel={[t('worlds.level', { n: world.n }), tl(world.title), t('worlds.where', { place }), t('worlds.lookLabel', { look: tl(world.look) }), ...(done ? [t('worlds.done')] : []), ...(best ? [note] : [])].join('. ')}>
        <LevelCard card={world.id} over={t('worlds.level', { n: world.n })} title={tl(world.title)} place={`${place} · ${tl(world.look)}`} colors={world.colors} preview={preview} done={done} note={best ? note : undefined} />
      </View>
      {preview ? <Notice icon={EyeOff} tone="notice" title={t('worlds.notOutTitle')} body={t('worlds.notOutBody')} /> : null}

      <Card>
        <Txt>{tl(world.story)}</Txt>
      </Card>
      <Card>
        <Txt variant="title">{t('worlds.howTo')}</Txt>
        <Bullets items={how} />
        {Platform.OS === 'web' ? (
          <Txt variant="small" tone="secondary">
            {t(world.id === 'quilt' ? 'worlds.keysQuilt' : world.id === 'pinata' ? 'worlds.keysPinata' : 'worlds.keys')}
          </Txt>
        ) : null}
      </Card>
      {world.id === 'quilt' ? (
        <Card>
          <Txt variant="title">{t('worlds.quilt.friends')}</Txt>
          {FRIENDS.map(([who, id]) => (
            <View key={who} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <CritterPic id={id} emoji="🧵" size={44} />
              <Txt style={{ flex: 1 }}>{t(`worlds.quilt.${who}`)}</Txt>
            </View>
          ))}
        </Card>
      ) : null}
      <Card>
        <Txt variant="title">{t('worlds.monsterTitle', { name: tl(world.monster) })}</Txt>
        <Txt>{tl(world.tip)}</Txt>
      </Card>
      <Card>
        <Txt variant="title">{t('worlds.crittersTitle')}</Txt>
        {worldCritters(world).map((critter) => {
          const has = progress.stamps.includes(stampId(world.id, critter.id));
          return (
            <View key={critter.id} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <CritterPic id={critter.id} emoji={critter.emoji} size={44} />
              <Txt variant="lead" style={{ flex: 1 }}>
                {tl(critter.name)}
              </Txt>
              <Tag tone={has ? 'good' : 'neutral'} label={has ? '✓ ' + t('rescue.stampEarned') : t('rescue.stampNotYet')} />
            </View>
          );
        })}
        <Txt>{t('worlds.tone')}</Txt>
        <Txt variant="small" tone="secondary">
          {t('rescue.stampsNote')}
        </Txt>
      </Card>

      <View style={{ gap: space.sm }}>
        <Txt variant="lead">{t('rescue.howHard')}</Txt>
        <Choices
          label={t('rescue.howHard')}
          value={progress.difficulty}
          onChange={(difficulty) => save({ ...progress, difficulty })}
          options={[
            { value: 'gentle', label: t('rescue.gentle') },
            { value: 'classic', label: t('rescue.classic') },
          ]}
        />
        <Txt variant="small" tone="secondary">
          {hint}
        </Txt>
        {mark === null ? null : <Txt variant="label">{world.id === 'pinata' ? t('worlds.tally.goalTosses', { level, n: mark }) : mark ? t('worlds.tally.goalSlips', { level, count: mark }) : t('worlds.tally.goalClean', { level })}</Txt>}
        <Txt variant="lead">{t('worlds.soundLabel')}</Txt>
        <Choices
          label={t('worlds.soundLabel')}
          value={!progress.sound ? 'off' : progress.music ? 'all' : 'quiet'}
          onChange={(v) => save({ ...progress, sound: v !== 'off', music: v === 'off' ? progress.music : v === 'all' })}
          options={[
            { value: 'all', label: t('worlds.soundAll'), icon: Music },
            { value: 'quiet', label: t('worlds.soundNoMusic'), icon: Volume2 },
            { value: 'off', label: t('worlds.soundOff'), icon: VolumeX },
          ]}
        />
      </View>
      <View style={{ gap: space.sm }}>
        <Btn kind="secondary" icon={Eye} label={t('rescue.watch')} hint={t('rescue.watchHint')} onPress={onWatch} />
        <Txt variant="small" tone="secondary">
          {t('rescue.watchHint')}
        </Txt>
        <Btn kind="quiet" icon={List} label={t('worlds.all')} onPress={() => router.navigate('/rescue')} />
      </View>
    </Screen>
  );
}
