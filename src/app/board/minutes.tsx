import { useLocalSearchParams } from 'expo-router';
import { BadgeCheck, FileCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { BoardForm, BoardOnly, BothReaders, DayPicker, EditGone, KeptWords, MissingLanguage, useDraft, useEdit, WordCards, type Act, type Done } from '@/components/board';
import { Btn, Card, inLang, Notice, Screen, SectionTitle, Tag, Txt } from '@/components/ui';
import { austinIso, austinParts, type Day } from '@/lib/austin';
import { blank, filled, LIMITS, minutesProblems, onlyIn, unfilled, type MinutesDraft, type Problem, type Words } from '@/lib/board';
import type { Minutes } from '@/lib/data/types';
import { austinDate, longDay } from '@/lib/dates';
import { translate, useT, type StringKey } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { space } from '@/lib/theme';

const SAY: Partial<Record<Problem, StringKey>> = { words: 'board.problem.minutes', long: 'board.problem.long', time: 'board.problem.day' };

type Form = { day?: Day; summary: Words; next: Words };
const toDraft = ({ day, summary, next }: Form): MinutesDraft => ({ meetingAt: day ? austinIso(day, 12 * 60) : '', summary, next });

/** Write what happened at a meeting. It can be fixed until the members approve it. */
export default function MinutesPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useT();
  const { isBoard } = useSession();
  const edit = useEdit(async (r) => (await r.listMinutes()).find((m) => m.id === id && m.status === 'draft'), id);
  const title = t(id ? 'board.minutesFix' : 'board.minutesNew');
  if (!isBoard) return <BoardOnly title={title} />;
  if (edit.state === 'gone') return <EditGone title={title} />;
  if (edit.state === 'loading') return <Screen title={title}>{null}</Screen>;
  return <MinutesForm title={title} before={edit.state === 'ready' ? edit.item : undefined} />;
}

function MinutesForm({ title, before }: { title: string; before?: Minutes }) {
  const { t } = useT();
  const { repo } = useSession();
  const [today] = useState(() => austinParts(new Date()));
  const [start] = useState<Form>(() =>
    before ? { day: austinParts(new Date(before.meetingAt)), summary: unfilled(before.summary, before.onlyIn), next: before.next ? unfilled(before.next, before.onlyIn) : blank() } : { summary: blank(), next: blank() },
  );
  const { draft: form, kept, change, forget } = useDraft<Form>('minutes', start, !before);
  const draft = toDraft(form);
  const only = onlyIn(form.summary, form.next);

  const post = async (): Promise<Done> => {
    await repo.board.saveMinutes(draft, before?.id);
    forget();
    return { title: 'board.minutesPosted', body: 'board.minutesPostedBody', see: 'board.seeMinutes', href: '/minutes' };
  };

  return (
    <BoardForm
      title={title}
      top={before ? (act, busy) => <Approve minutes={before} act={act} busy={busy} /> : undefined}
      problems={() => minutesProblems(draft, new Date()).map((p) => SAY[p] ?? 'board.failedTitle')}
      postIcon={FileCheck}
      postLabel={t(before ? 'board.saveChanges' : 'board.postNow')}
      post={post}
      fields={
        <>
          {kept ? <KeptWords onStartOver={() => forget(true)} /> : null}
          <SectionTitle>{t('board.meetingDay')}</SectionTitle>
          <DayPicker label={t('board.meetingDay')} value={form.day} onChange={(day) => change({ day })} max={today} />
          <SectionTitle>{t('board.whatHappened')}</SectionTitle>
          <Txt tone="secondary">{t('board.bothHint')}</Txt>
          <WordCards
            boxes={[
              { label: t('board.whatHappened'), hint: t('board.whatHappenedHint'), value: form.summary, onChange: (words) => change({ summary: words }), most: LIMITS.minutes, tall: 200 },
              { label: t('board.whatNext'), hint: t('board.whatNextHint'), value: form.next, onChange: (words) => change({ next: words }), most: LIMITS.next, tall: 90 },
            ]}
          />
        </>
      }
      preview={
        <>
          <BothReaders>
            {(lang) => (
              <Card>
                <Txt variant="lead">{draft.meetingAt ? longDay(draft.meetingAt, lang) : ''}</Txt>
                <Tag tone="notice" label={translate(lang, 'minutes.draft')} />
                {only && only !== lang ? <Tag tone="notice" label={translate(lang, `common.onlyIn.${only}`)} /> : null}
                <Txt {...inLang(only ?? lang)}>{filled(draft.summary)[lang]}</Txt>
                {filled(draft.next)[lang] ? (
                  <>
                    <Txt variant="label">{translate(lang, 'minutes.next')}</Txt>
                    <Txt {...inLang(only ?? lang)}>{filled(draft.next)[lang]}</Txt>
                  </>
                ) : null}
              </Card>
            )}
          </BothReaders>
          <MissingLanguage only={only} />
        </>
      }
    />
  );
}

function Approve({ minutes, act, busy }: { minutes: Minutes; act: Act; busy: boolean }) {
  const { t, language } = useT();
  const { repo } = useSession();
  const [asking, setAsking] = useState(false);
  const approve = () =>
    act(async () => {
      await repo.board.approveMinutes(minutes.id);
      return { title: 'board.approvedTitle', body: 'board.approvedBody', see: 'board.seeMinutes', href: '/minutes' };
    });
  return (
    <>
      <Txt variant="lead">{austinDate(minutes.meetingAt, language)}</Txt>
      {asking ? (
        <Notice announce tone="notice" icon={BadgeCheck} title={t('board.approveAsk')} body={t('board.approveBody')}>
          <View style={{ gap: space.sm }}>
            <Btn icon={BadgeCheck} label={t('board.approveYes')} disabled={busy} onPress={approve} />
            <Btn kind="secondary" label={t('board.approveNo')} onPress={() => setAsking(false)} />
          </View>
        </Notice>
      ) : (
        <Btn kind="secondary" icon={BadgeCheck} label={t('board.approve')} onPress={() => setAsking(true)} />
      )}
    </>
  );
}
