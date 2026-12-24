import { router, useLocalSearchParams } from 'expo-router';
import { CircleCheck, CircleX, Megaphone, Trash2, Users } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { BoardForm, BoardOnly, BothReaders, EditGone, KeptWords, MissingLanguage, Pick, useDraft, useEdit, WordCards, type Act, type Done } from '@/components/board';
import { ALERT_ICON } from '@/components/icons';
import { Btn, Notice, RowLink, Screen, SectionTitle, Tag, Txt } from '@/components/ui';
import { ALERT_DAYS, alertEnd, alertProblems, blank, filled, LIMITS, needsSecond, onlyIn, unfilled, type AlertDraft, type Problem } from '@/lib/board';
import type { Alert, AlertKind, TakeDownReason } from '@/lib/data/types';
import { clock, longDay } from '@/lib/dates';
import { translate, useT, type StringKey } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { space } from '@/lib/theme';

const KINDS: AlertKind[] = ['notice', 'good', 'urgent'];
const SAY: Partial<Record<Problem, StringKey>> = { words: 'board.problem.alert', long: 'board.problem.long', days: 'board.problem.days' };

/** Write an alert, or fix one that is up. Only urgent ones wait for a second officer. */
export default function AlertPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useT();
  const { isBoard } = useSession();
  const edit = useEdit(async (r) => (await r.listAlerts()).find((a) => a.id === id), id);
  const title = t(id ? 'board.alertFix' : 'board.alertNew');
  if (!isBoard) return <BoardOnly title={title} />;
  if (edit.state === 'gone') return <EditGone title={title} />;
  if (edit.state === 'loading') return <Screen title={title}>{null}</Screen>;
  return <AlertForm title={title} before={edit.state === 'ready' ? edit.item : undefined} />;
}

function AlertForm({ title, before }: { title: string; before?: Alert }) {
  const { t, language } = useT();
  const { repo } = useSession();
  const [start] = useState<AlertDraft>(() => (before ? { kind: before.kind, title: unfilled(before.title, before.onlyIn), body: unfilled(before.body, before.onlyIn), days: 0 } : { kind: 'notice', title: blank(), body: blank(), days: 3 }));
  const { draft, kept, change, forget } = useDraft('alert', start, !before);
  const [now] = useState(() => new Date());
  const ends = before && !draft.days ? before.expiresAt : alertEnd(now, draft.days);
  const comesDown = t('board.comesDown', { day: longDay(ends, language), time: clock(ends, language) });
  const second = needsSecond(draft.kind, before?.kind);
  const blocked = second && !!repo.board.getPending();
  const only = onlyIn(draft.title, draft.body);
  const lasts = (n: number) => (n % 7 ? t('board.days', { count: n }) : t('board.weeks', { count: n / 7 }));

  const post = async (): Promise<Done> => {
    const answer = await repo.board.submitAlert(draft, before?.id);
    forget();
    if (answer === 'waiting') return { title: 'board.asked', body: 'board.askedBody', see: 'board.seeWaiting', href: '/board' };
    return before ? { title: 'board.fixedTitle', body: 'board.fixedBody', see: 'board.seeAlerts', href: '/alerts' } : { title: 'board.sentTitle', body: 'board.sentBody', see: 'board.seeAlerts', href: '/alerts' };
  };

  return (
    <BoardForm
      title={title}
      top={before ? (act, busy) => <TakeDown alert={before} act={act} busy={busy} /> : undefined}
      problems={() => alertProblems(draft, !!before).map((p) => SAY[p] ?? 'board.failedTitle')}
      postIcon={second ? Users : Megaphone}
      postLabel={t(second ? 'board.askSecond' : before ? 'board.saveChanges' : 'board.postNow')}
      post={post}
      blocked={blocked}
      fields={
        <>
          {kept ? <KeptWords onStartOver={() => forget(true)} /> : null}
          <Pick label={t('board.kind')} hint={t(`board.kindHint.${draft.kind}`)} value={draft.kind} onChange={(kind) => change({ kind })} options={KINDS.map((k) => ({ value: k, label: t(`alerts.kind.${k}`), icon: ALERT_ICON[k] }))} />
          <Txt tone="secondary">{t('board.bothHint')}</Txt>
          <WordCards
            boxes={[
              { label: t('board.alertTitle'), value: draft.title, onChange: (words) => change({ title: words }), most: LIMITS.alertTitle },
              { label: t('board.alertBody'), hint: t('board.alertBodyHint'), value: draft.body, onChange: (words) => change({ body: words }), most: LIMITS.alertBody, tall: 120 },
            ]}
          />
          <Pick label={t('board.howLong')} hint={comesDown} value={draft.days} onChange={(days) => change({ days })} options={[...(before ? [{ value: 0, label: t('board.sameEnd') }] : []), ...ALERT_DAYS.map((n) => ({ value: n as number, label: lasts(n) }))]} />
        </>
      }
      preview={
        <>
          <BothReaders>
            {(lang) => (
              <Notice tone={draft.kind} icon={ALERT_ICON[draft.kind]} title={filled(draft.title)[lang]} body={filled(draft.body)[lang]} lang={only ?? lang}>
                {draft.kind === 'urgent' ? <Txt variant="small">{translate(lang, 'alerts.emergencyLine')}</Txt> : null}
                {only && only !== lang ? <Tag tone="notice" label={translate(lang, `common.onlyIn.${only}`)} /> : null}
              </Notice>
            )}
          </BothReaders>
          <MissingLanguage only={only} />
          <Txt>{comesDown}</Txt>
          {blocked ? (
            <Notice announce tone="urgent" icon={Users} title={t('board.oneWaitingTitle')} body={t(before ? 'board.oneWaitingFixBody' : 'board.oneWaitingBody')}>
              <Btn kind="secondary" label={t('board.seeWaiting')} onPress={() => router.replace('/board')} />
            </Notice>
          ) : second ? (
            <Notice tone="primary" icon={Users} title={t('board.asked')} body={t(before ? 'board.waitingFix' : 'board.waitingNew')} />
          ) : null}
        </>
      }
    />
  );
}

/** One person can take an alert down, so a false alarm stops fast. */
function TakeDown({ alert, act, busy }: { alert: Alert; act: Act; busy: boolean }) {
  const { t, tl } = useT();
  const { repo } = useSession();
  const [asking, setAsking] = useState(false);
  const down = (why: TakeDownReason) =>
    act(async () => {
      await repo.board.takeDownAlert(alert.id, why);
      return { title: 'board.downTitle', body: 'board.downBody', see: 'board.seeAlerts', href: '/alerts' };
    });
  return (
    <>
      <Notice tone={alert.kind} icon={ALERT_ICON[alert.kind]} title={tl(alert.title)} body={tl(alert.body)} lang={alert.onlyIn} />
      {asking ? (
        <Notice announce tone="urgent" icon={Trash2} title={t('board.takeDownAsk')} body={t('board.takeDownBody')}>
          <View style={{ gap: space.sm }}>
            <RowLink icon={CircleCheck} tone="good" title={t('board.itIsOver')} subtitle={t('board.itIsOverHint')} onPress={() => (busy ? undefined : down('over'))} />
            <RowLink icon={CircleX} tone="urgent" title={t('board.itWasMistake')} subtitle={t('board.itWasMistakeHint')} onPress={() => (busy ? undefined : down('mistake'))} />
            <Btn kind="quiet" label={t('board.keepUp')} onPress={() => setAsking(false)} />
          </View>
        </Notice>
      ) : (
        <Btn kind="danger" icon={Trash2} label={t('board.takeDown')} onPress={() => setAsking(true)} />
      )}
      <SectionTitle>{t('board.fixWords')}</SectionTitle>
    </>
  );
}
