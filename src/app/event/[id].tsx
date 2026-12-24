import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, CalendarX2, Check, CircleHelp, Clock, MapPin, PencilLine, Phone, Users, Video } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { Fact } from '@/components/event-row';
import { CAPITAL_ICON } from '@/components/icons';
import { Btn, Card, EmptyState, IconBubble, inLang, LinkBtn, Notice, OnlyInTag, SampleTag, Screen, Tag, Txt } from '@/components/ui';
import { useLoad } from '@/lib/data/provider';
import { clock, longDay, longDayInText } from '@/lib/dates';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { space } from '@/lib/theme';

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, tl, language } = useT();
  const { repo, isNeighbor, isBoard, needNeighbor } = useSession();
  const result = useLoad(async (r) => ({ event: await r.getEvent(id) }), id);
  const event = result?.event;

  if (!event) {
    return <Screen title={t('events.title')}>{result ? <EmptyState icon={CalendarDays} title={t('events.notFound')} /> : null}</Screen>;
  }
  const rsvp = repo.getRsvp(event.id);

  return (
    <Screen title={tl(event.title)} subtitle={tl(event.summary) || undefined}>
      {event.canceledAt ? (
        <Notice tone="urgent" icon={CalendarX2} title={t('events.canceledTitle')} body={t('events.canceledBody')} />
      ) : event.oldStartsAt ? (
        <Notice tone="notice" icon={Clock} title={t('events.movedTitle')} body={t('events.movedBody', { day: longDayInText(event.oldStartsAt, language), time: clock(event.oldStartsAt, language) })} />
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Tag label={t(`events.category.${event.category}`)} />
        {event.openToAll ? <Tag tone="good" label={t('events.openToAll')} /> : null}
        {event.changedAt && !event.canceledAt ? <Tag tone="notice" label={t('events.changed')} /> : null}
        <OnlyInTag only={event.onlyIn} />
        {event.sample ? <SampleTag /> : null}
      </View>

      <Card>
        <Fact icon={Clock} text={`${longDay(event.startsAt, language)}\n${clock(event.startsAt, language)} – ${clock(event.endsAt, language)}`} />
        <Fact icon={MapPin} text={tl(event.place)} />
        {event.goingCount > 0 && !event.canceledAt ? <Fact icon={Users} text={t('events.going', { count: event.goingCount })} /> : null}
      </Card>

      {tl(event.details) ? <Txt {...inLang(event.onlyIn)}>{tl(event.details)}</Txt> : null}

      {(event.onlineLink || event.phone) && !event.canceledAt ? (
        <Notice tone="primary" icon={event.onlineLink ? Video : Phone} title={t(event.onlineLink ? 'events.onlineTitle' : 'events.callTitle')} body={event.onlineLink ? t(event.phone ? 'events.onlineBody' : 'events.videoBody') : undefined}>
          {event.onlineLink ? <LinkBtn label={t('events.joinOnline')} url={event.onlineLink} /> : null}
          {event.phone ? (
            <Btn
              kind="secondary"
              icon={Phone}
              label={t('events.joinPhone', { phone: event.phone })}
              onPress={() => void Linking.openURL(`tel:${event.phone}`).catch(() => undefined)}
            />
          ) : null}
        </Notice>
      ) : null}

      {event.canceledAt ? null : (
        <View style={{ gap: space.sm }}>
          <Txt variant="title">{t('events.rsvpTitle')}</Txt>
          {rsvp ? (
            <Notice announce tone="good" icon={Check} title={t(rsvp === 'going' ? 'events.youAreGoing' : rsvp === 'maybe' ? 'events.youMightGo' : 'events.youCannotGo')}>
              <Btn kind="quiet" label={t('events.undoRsvp')} onPress={() => void repo.setRsvp(event.id, undefined)} />
            </Notice>
          ) : (
            <>
              <Btn icon={Check} label={t('events.rsvpGoing')} onPress={() => needNeighbor(() => void repo.setRsvp(event.id, 'going'))} />
              <Btn kind="secondary" icon={CircleHelp} label={t('events.rsvpMaybe')} onPress={() => needNeighbor(() => void repo.setRsvp(event.id, 'maybe'))} />
              <Btn kind="quiet" label={t('events.rsvpNo')} onPress={() => needNeighbor(() => void repo.setRsvp(event.id, 'no'))} />
              {!isNeighbor ? (
                <Txt variant="small" tone="secondary">
                  {t('events.rsvpNeedsSignIn')}
                </Txt>
              ) : null}
            </>
          )}
          <Txt variant="small" tone="secondary">
            {t('events.rsvpPrivacy')}
          </Txt>
        </View>
      )}

      {isBoard ? <Btn kind="secondary" icon={PencilLine} label={t('events.change')} onPress={() => router.push({ pathname: '/board/event', params: { id: event.id } })} /> : null}

      <Card>
        <Txt variant="label">{t('capital.builds')}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {event.capital.map((capital) => (
            <View key={capital} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <IconBubble icon={CAPITAL_ICON[capital]} size={32} />
              <Txt variant="small">{t(`capital.kind.${capital}`)}</Txt>
            </View>
          ))}
        </View>
      </Card>
    </Screen>
  );
}
