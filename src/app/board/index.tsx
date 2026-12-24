import { BadgeCheck, CalendarPlus, FileText, Gavel, Mail, Megaphone, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { BoardOnly } from '@/components/board';
import { ALERT_ICON, CATEGORY_ICON } from '@/components/icons';
import { Btn, Notice, OnlyInTag, RowLink, Screen, SectionTitle, Tag, Txt } from '@/components/ui';
import { filled, onlyIn } from '@/lib/board';
import { FEEDBACK_EMAIL } from '@/lib/contacts';
import type { PendingAlert } from '@/lib/data/board-repository';
import { useLoad } from '@/lib/data/provider';
import { austinDate, clock, dayAndClock, longDay } from '@/lib/dates';
import { DEMO } from '@/lib/demo';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { space } from '@/lib/theme';

/** Everything a board member can post, and everything already up, one tap from here. */
export default function BoardScreen() {
  const { t, tl, language } = useT();
  const { repo, isBoard } = useSession();
  const alerts = useLoad((r) => r.listAlerts());
  const events = useLoad((r) => r.listEvents());
  const minutes = useLoad((r) => r.listMinutes());
  if (!isBoard) return <BoardOnly title={t('board.title')} />;
  const pending = repo.board.getPending();
  const open = (minutes ?? []).filter((m) => m.status === 'draft');

  return (
    <Screen title={t('board.title')} subtitle={t('board.subtitle')}>
      <Waiting pending={pending} />

      <SectionTitle>{t('board.post')}</SectionTitle>
      <View style={{ gap: space.sm }}>
        <RowLink icon={Megaphone} title={t('board.rowAlert')} subtitle={t('board.rowAlertHint')} href="/board/alert" />
        <RowLink icon={CalendarPlus} title={t('board.rowEvent')} subtitle={t('board.rowEventHint')} href="/board/event" />
        <RowLink icon={FileText} title={t('board.rowMinutes')} subtitle={t('board.rowMinutesHint')} href="/board/minutes" />
        <RowLink icon={Gavel} title={t('board.rowDecision')} subtitle={t('board.rowDecisionHint')} href="/board/decision" />
      </View>

      <SectionTitle>{t('board.now')}</SectionTitle>
      <Txt tone="secondary">{t(alerts?.length === 0 ? 'board.noAlerts' : 'board.nowHint')}</Txt>
      <View style={{ gap: space.sm }}>
        {alerts?.map((a) => (
          <RowLink
            key={a.id}
            icon={ALERT_ICON[a.kind]}
            tone={a.kind}
            title={tl(a.title)}
            subtitle={t('board.comesDownShort', { when: dayAndClock(a.expiresAt, language) })}
            tags={a.onlyIn ? <Tag label={t(`common.onlyIn.${a.onlyIn}`)} /> : undefined}
            href={{ pathname: '/board/alert', params: { id: a.id } }}
          />
        ))}
      </View>

      {open.length ? (
        <>
          <SectionTitle>{t('board.openMinutes')}</SectionTitle>
          <Txt tone="secondary">{t('board.openMinutesHint')}</Txt>
          <View style={{ gap: space.sm }}>
            {open.map((m) => (
              <RowLink key={m.id} icon={FileText} title={austinDate(m.meetingAt, language)} href={{ pathname: '/board/minutes', params: { id: m.id } }} />
            ))}
          </View>
        </>
      ) : null}

      <SectionTitle>{t('board.coming')}</SectionTitle>
      <Txt tone="secondary">{t(events?.length === 0 ? 'board.noEvents' : 'board.comingHint')}</Txt>
      <View style={{ gap: space.sm }}>
        {events?.map((e) => (
          <RowLink
            key={e.id}
            icon={CATEGORY_ICON[e.category]}
            title={tl(e.title)}
            subtitle={`${longDay(e.startsAt, language)}, ${clock(e.startsAt, language)}`}
            tags={
              e.canceledAt || e.onlyIn ? (
                <>
                  {e.canceledAt ? <Tag tone="urgent" label={t('events.canceled')} /> : null}
                  {e.onlyIn ? <Tag label={t(`common.onlyIn.${e.onlyIn}`)} /> : null}
                </>
              ) : undefined
            }
            href={{ pathname: '/board/event', params: { id: e.id } }}
          />
        ))}
      </View>

      <Feedback />
    </Screen>
  );
}

/** An urgent alert is posted only after a different officer confirms it (D-037). */
function Waiting({ pending }: { pending?: PendingAlert }) {
  const { t, language } = useT();
  const { repo } = useSession();
  const [message, setMessage] = useState<'none' | 'samePerson' | 'sent' | 'gone' | 'failed'>('none');
  const confirm = (asSecondPerson: boolean) =>
    void repo.board
      .approvePending(asSecondPerson)
      .then((ok) => setMessage(ok ? 'sent' : asSecondPerson ? 'gone' : 'samePerson'))
      .catch(() => setMessage('failed'));
  if (!pending) {
    if (message === 'sent') return <Notice announce tone="good" icon={BadgeCheck} title={t('board.sentTitle')} body={t('board.sentBody')} />;
    return message === 'gone' ? <Notice announce tone="urgent" icon={TriangleAlert} title={t('board.gone')} /> : null;
  }
  const { draft } = pending;
  const only = onlyIn(draft.title, draft.body);
  return (
    <>
      <SectionTitle>{t('board.waitingTitle')}</SectionTitle>
      <Txt>{t(pending.alertId ? 'board.waitingFix' : 'board.waitingNew')}</Txt>
      <Notice tone={draft.kind} icon={ALERT_ICON[draft.kind]} title={filled(draft.title)[language]} body={filled(draft.body)[language]} lang={only}>
        <OnlyInTag only={only} />
      </Notice>
      {message === 'samePerson' ? <Notice announce tone="urgent" icon={TriangleAlert} title={t('board.sameTitle')} body={t('board.sameBody')} /> : null}
      {message === 'failed' ? <Notice announce tone="urgent" icon={TriangleAlert} title={t('board.failedTitle')} body={t('board.failedBody')} /> : null}
      <Btn kind="secondary" label={t('board.confirmSelf')} onPress={() => confirm(false)} />
      {/* A pretend second officer, for the draft only. The real server checks the second person (B-4). */}
      {DEMO ? (
        <Btn
          icon={BadgeCheck}
          label={t('board.confirmOther')}
          onPress={() => confirm(true)}
        />
      ) : null}
      <Btn
        kind="quiet"
        label={t('board.cancelDraft')}
        onPress={() => {
          setMessage('none');
          void repo.board.cancelPending();
        }}
      />
    </>
  );
}

function Feedback() {
  const { t } = useT();
  const [told, setTold] = useState(false);
  const email = FEEDBACK_EMAIL;
  return (
    <View style={{ gap: space.sm, marginTop: space.lg }}>
      <RowLink
        icon={Mail}
        title={t('board.feedback')}
        subtitle={email ? t('board.feedbackTo', { email }) : t('board.feedbackHint')}
        onPress={() => (email ? void Linking.openURL(`mailto:${email}?subject=${encodeURIComponent(t('board.feedbackSubject'))}`).catch(() => setTold(true)) : setTold(true))}
      />
      {told ? <Notice announce tone="notice" icon={Mail} title={t('board.feedbackOffTitle')} body={t('board.feedbackOffBody')} /> : null}
    </View>
  );
}
