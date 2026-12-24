import { router } from 'expo-router';
import { Bell, CalendarClock, CalendarDays, CalendarX2, Check, Leaf, Megaphone, Search, UserCheck } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { EventRow } from '@/components/event-row';
import { Emoji } from '@/components/game';
import { ALERT_ICON } from '@/components/icons';
import { WarnDiamond } from '@/components/trail';
import { Btn, Card, IconBubble, inLang, Notice, OnlyInTag, RowLink, SampleTag, Screen, SectionTitle, Tag, Txt, useUI } from '@/components/ui';
import { useLoad } from '@/lib/data/provider';
import type { RsvpAnswer } from '@/lib/data/repository';
import type { Alert, CommunityEvent, InviteAnswer } from '@/lib/data/types';
import { clock, dayAndClock, longDay, longDayInText, monthName, weekday } from '@/lib/dates';
import { DEMO } from '@/lib/demo';
import { useT } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { useSession } from '@/lib/session';
import { MIN_TOUCH, radius, space } from '@/lib/theme';
import { daysAway, eventToAsk, newsForGuests, openQuestions } from '@/lib/today';

/** Home: what you should know, what is waiting for your answer, then what is coming up (D-UX-02). */
export default function HomeScreen() {
  const { t, tl, language } = useT();
  const { setLanguage } = usePrefs();
  const { repo, role, isNeighbor, isBoard, needNeighbor } = useSession();
  const { c } = useUI();
  const alerts = useLoad((r) => r.listAlerts());
  const events = useLoad((r) => r.listEvents());
  const invites = useLoad((r) => r.listInvites());
  const now = new Date();
  const month = now.getMonth() + 1;
  const tips = useLoad((r) => r.listMonthTips(month), String(month));

  const event = eventToAsk(events ?? [], now);
  const rsvp = event ? repo.getRsvp(event.id) : undefined;
  // Invites are private, so they show only after sign-in. One at a time: the soonest.
  const invite = isNeighbor ? [...(invites ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0] : undefined;
  const inviteAnswer = invite ? repo.getInviteAnswer(invite.id) : undefined;

  // Someone who said yes or maybe must hear that it moved or was canceled.
  const news = newsForGuests(events ?? [], (id) => repo.getRsvp(id));
  const know = (alerts?.length ?? 0) + news.length;
  const urgent = (alerts ?? []).filter((a) => a.kind === 'urgent');
  const onHome = urgent.length ? urgent : (alerts ?? []).slice(0, 1);
  const answer = openQuestions(rsvp, !!event, inviteAnswer, !!invite);
  const headline = !alerts || !events ? t('home.subtitle') : know && answer ? `${t('today.know', { count: know })},\n${t('today.answer', { count: answer })}` : know ? t('today.know', { count: know }) : answer ? t('today.onlyAnswer', { count: answer }) : t('today.quiet');

  const days = event ? daysAway(event.startsAt, now) : 0;
  const ask = !event ? '' : days === 0 ? t('today.askToday') : days < 7 ? t('today.askDay', { day: weekday(event.startsAt, language) }) : t('today.askDate', { day: longDay(event.startsAt, language) });
  const upcoming = (events ?? []).filter((e) => e.id !== event?.id && !e.canceledAt).slice(0, 2);
  const other = language === 'en' ? 'es' : 'en';

  return (
    <Screen
      back={false}
      view
      eyebrow={t('home.title')}
      title={headline}
      corner={
        <Pressable
          accessibilityRole="button"
          accessibilityLanguage={other}
          accessibilityLabel={other === 'es' ? 'Español' : 'English'}
          onPress={() => setLanguage(other)}
          style={({ pressed }) => ({ minHeight: MIN_TOUCH, paddingHorizontal: space.lg, borderRadius: radius.md, backgroundColor: pressed ? c.surfaceStrong : c.surface, justifyContent: 'center' })}>
          <Txt variant="lead" style={{ fontSize: 17 }}>
            {other === 'es' ? 'Español' : 'English'}
          </Txt>
        </Pressable>
      }>
      {isBoard && repo.board.getPending() ? <RowLink icon={UserCheck} tone="urgent" title={t('board.waitingHome')} subtitle={t('board.waitingHomeHint')} href="/board" /> : null}
      {news.map((e) => (
        <GuestNews key={e.id} event={e} />
      ))}
      {/* Every urgent alert, or the newest one. The rest are one tap away, so the questions stay near the top. */}
      {onHome.map((alert) => (
        <AlertLine key={alert.id} alert={alert} />
      ))}
      {(alerts?.length ?? 0) > onHome.length ? <RowLink icon={Bell} title={t('home.allAlerts', { count: alerts?.length ?? 0 })} href="/alerts" /> : null}
      {isBoard ? <RowLink icon={Megaphone} title={t('board.title')} subtitle={t('board.subtitle')} href="/board" /> : null}

      {event ? (
        <Card style={{ gap: space.md }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${ask} ${tl(event.title)}. ${clock(event.startsAt, language)}. ${tl(event.place)}`} accessibilityHint={t('today.details')} onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })} style={({ pressed }) => ({ gap: 2, minHeight: MIN_TOUCH, opacity: pressed ? 0.6 : 1 })}>
            <Txt variant="title" accessibilityRole="text">
              {ask}
            </Txt>
            <Txt tone="secondary">
              {tl(event.title)}. {clock(event.startsAt, language)}, {tl(event.place)}
            </Txt>
          </Pressable>
          {event.sample ? <SampleTag /> : null}
          {rsvp ? (
            <Answered label={t(rsvp === 'going' ? 'events.youAreGoing' : rsvp === 'maybe' ? 'events.youMightGo' : 'events.youCannotGo')} onUndo={() => void repo.setRsvp(event.id, undefined)} />
          ) : (
            <>
              <Answers<RsvpAnswer> values={['going', 'maybe', 'no']} onPick={(next) => needNeighbor(() => void repo.setRsvp(event.id, next))} />
              {!isNeighbor ? (
                <Txt variant="small" tone="secondary">
                  {t('events.rsvpNeedsSignIn')}
                </Txt>
              ) : null}
            </>
          )}
        </Card>
      ) : null}

      {invite ? (
        <Card style={{ gap: space.md }}>
          <View style={{ gap: 2 }}>
            <Txt variant="title">{tl(invite.title)}</Txt>
            <Txt tone="secondary">
              {t('invites.from', { host: tl(invite.host) })}. {longDay(invite.startsAt, language)}, {clock(invite.startsAt, language)}
            </Txt>
          </View>
          {invite.sample ? <SampleTag /> : null}
          {inviteAnswer ? (
            <Answered label={t('today.youSaid', { answer: t(`invites.answer.${inviteAnswer}`) })} onUndo={() => router.push('/invites')} />
          ) : (
            <Answers<InviteAnswer> values={['yes', 'maybe', 'no']} onPick={(next) => void repo.setInviteAnswer(invite.id, next)} />
          )}
        </Card>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('find.title')}
        onPress={() => router.push('/find')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg, borderRadius: radius.md, borderWidth: 2, borderColor: c.border, backgroundColor: pressed ? c.surfaceStrong : c.surface })}>
        <Search color={c.text} size={24} strokeWidth={2.5} />
        <Txt tone="secondary" style={{ flex: 1 }}>
          {t('find.title')}
        </Txt>
      </Pressable>

      <SectionTitle>{t('home.comingUp')}</SectionTitle>
      <View style={{ gap: space.sm }}>
        {upcoming.map((e) => (
          <EventRow key={e.id} event={e} />
        ))}
        <RowLink icon={CalendarDays} title={t('today.allEvents')} href="/events" />
      </View>

      <Card>
        <View style={{ flexDirection: 'row', gap: space.sm, justifyContent: 'center' }}>
          {['🦝', '🐕', '🦋', '🐈', '🦉'].map((e) => (
            <Emoji key={e} size={34}>
              {e}
            </Emoji>
          ))}
        </View>
        <Txt variant="title">{t('critters.homeTitle')}</Txt>
        <Txt>{t('critters.homeBody')}</Txt>
        <Btn kind="secondary" label={t('critters.homeButton')} onPress={() => router.push('/critters')} />
      </Card>

      {tips && tips.length > 0 ? (
        <Card>
          <Txt variant="label" tone="primary">
            {t('home.thisMonth', { month: monthName(month, language) })}
          </Txt>
          <Txt variant="lead">{tl(tips[0].text)}</Txt>
          <Btn kind="quiet" icon={Leaf} label={t('home.moreNature')} onPress={() => router.push('/nature')} />
        </Card>
      ) : null}

      {DEMO ? (
        <Card>
          <Txt variant="small" tone="secondary">
            {t('home.viewingAs', { role: t(`role.${role}`) })}
          </Txt>
          <Btn kind="quiet" label={t('home.switchRole')} onPress={() => router.push('/more')} />
          <Btn kind="quiet" label={t('sky.open')} onPress={() => router.push('/sky')} />
        </Card>
      ) : null}
    </Screen>
  );
}

function AlertLine({ alert }: { alert: Alert }) {
  const { t, tl, language } = useT();
  return (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start', paddingHorizontal: space.xs }}>
      {alert.kind === 'urgent' ? <WarnDiamond /> : <IconBubble icon={ALERT_ICON[alert.kind]} tone={alert.kind} size={46} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="title" {...inLang(alert.onlyIn)}>
          {tl(alert.title)}
        </Txt>
        <Txt tone="secondary" {...inLang(alert.onlyIn)}>
          {tl(alert.body)}
        </Txt>
        {alert.kind === 'urgent' ? <Txt variant="small">{t('alerts.emergencyLine')}</Txt> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {alert.correctedAt ? <Tag label={t('alerts.corrected', { when: dayAndClock(alert.correctedAt, language) })} /> : null}
          <OnlyInTag only={alert.onlyIn} />
          {alert.sample ? <SampleTag /> : null}
        </View>
      </View>
    </View>
  );
}

/** For someone who said yes or maybe: it is off, or it moved. Tap for the details. */
function GuestNews({ event }: { event: CommunityEvent }) {
  const { t, tl, language } = useT();
  const off = !!event.canceledAt;
  const when = off ? event.startsAt : (event.oldStartsAt ?? event.startsAt);
  const was = t('events.movedBody', { day: longDayInText(when, language), time: clock(when, language) });
  const now = t('today.movedBody', { day: longDayInText(event.startsAt, language), time: clock(event.startsAt, language) });
  return <RowLink icon={off ? CalendarX2 : CalendarClock} tone={off ? 'urgent' : 'notice'} title={t(off ? 'today.canceled' : 'today.moved', { title: tl(event.title) })} subtitle={off ? was : `${now} ${was}`} href={{ pathname: '/event/[id]', params: { id: event.id } }} />;
}

/** Yes, Maybe, No. Wide gaps and tall buttons, for big thumbs and shaky hands. */
function Answers<T extends RsvpAnswer | InviteAnswer>({ values, onPick }: { values: [T, T, T]; onPick: (value: T) => void }) {
  const { t } = useT();
  const words = [t('invites.answer.yes'), t('invites.answer.maybe'), t('invites.answer.no')];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {values.map((value, i) => (
        <Btn key={value} compact kind={i === 0 ? 'primary' : 'secondary'} label={words[i]} onPress={() => onPick(value)} />
      ))}
    </View>
  );
}

function Answered({ label, onUndo }: { label: string; onUndo: () => void }) {
  const { t } = useT();
  return (
    <Notice announce tone="good" icon={Check} title={label}>
      <Btn kind="quiet" label={t('events.undoRsvp')} onPress={onUndo} />
    </Notice>
  );
}
