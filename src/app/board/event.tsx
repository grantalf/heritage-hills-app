import { useLocalSearchParams } from 'expo-router';
import { CalendarCheck, CalendarX2, Clock, MapPin, Phone, Undo2, Video } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { BoardForm, BoardOnly, BothReaders, DayPicker, EditGone, KeptWords, LengthPicker, MissingLanguage, Pick, TimePicker, useDraft, useEdit, WordCards, type Act, type Done } from '@/components/board';
import { Fact } from '@/components/event-row';
import { CATEGORY_ICON } from '@/components/icons';
import { Btn, Card, CheckRow, Field, inLang, Notice, Screen, SectionTitle, Tag, Txt } from '@/components/ui';
import { austinIso, austinParts, type Day } from '@/lib/austin';
import { blank, eventProblems, filled, LIMITS, onlyIn, unfilled, type EventDraft, type Problem, type Words } from '@/lib/board';
import type { CommunityEvent, EventCategory } from '@/lib/data/types';
import { clock, longDay, longDayInText } from '@/lib/dates';
import { translate, useT, type StringKey } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { space } from '@/lib/theme';

const CATEGORIES: EventCategory[] = ['meeting', 'community', 'nature', 'garden', 'family'];
const SAY: Partial<Record<Problem, StringKey>> = { words: 'board.problem.event', long: 'board.problem.long', time: 'board.problem.past', link: 'board.problem.link', phone: 'board.problem.phone' };

type Form = { category: EventCategory; day?: Day; start: number; length: number; title: Words; place: Words; details: Words; onlineLink: string; phone: string; openToAll: boolean };

/** Half past six for an hour and a half: the usual meeting. The day is never guessed. */
const empty = (): Form => ({ category: 'meeting', start: 18 * 60 + 30, length: 90, title: blank(), place: blank(), details: blank(), onlineLink: '', phone: '', openToAll: true });

function fromEvent(e: CommunityEvent, language: 'en' | 'es'): Form {
  const { minutes, ...day } = austinParts(new Date(e.startsAt));
  return {
    category: e.category,
    day,
    start: minutes,
    length: Math.round((Date.parse(e.endsAt) - Date.parse(e.startsAt)) / 60_000),
    title: unfilled(e.title, e.onlyIn),
    // A place with one name for both languages shows once.
    place: unfilled(e.place, language),
    details: unfilled(e.details, e.onlyIn),
    onlineLink: e.onlineLink ?? '',
    phone: e.phone ?? '',
    openToAll: e.openToAll,
  };
}

function toDraft({ day, start, length, ...rest }: Form): EventDraft {
  const startsAt = day ? austinIso(day, start) : '';
  return { ...rest, startsAt, endsAt: day ? new Date(Date.parse(startsAt) + length * 60_000).toISOString() : '' };
}

/** Add an event or meeting, change one, or cancel one. It goes up right away. */
export default function EventPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useT();
  const { isBoard } = useSession();
  const edit = useEdit((r) => r.getEvent(id ?? ''), id);
  const title = t(id ? 'board.eventFix' : 'board.eventNew');
  if (!isBoard) return <BoardOnly title={title} />;
  if (edit.state === 'gone') return <EditGone title={title} />;
  if (edit.state === 'loading') return <Screen title={title}>{null}</Screen>;
  return <EventForm title={title} before={edit.state === 'ready' ? edit.item : undefined} />;
}

function EventForm({ title, before }: { title: string; before?: CommunityEvent }) {
  const { t, language } = useT();
  const { repo } = useSession();
  const [start] = useState<Form>(() => (before ? fromEvent(before, language) : empty()));
  const { draft: form, kept, change, forget } = useDraft<Form>('event', start, !before);
  const [today] = useState(() => austinParts(new Date()));
  const draft = toDraft(form);
  const only = onlyIn(form.title, form.details);
  const moved = !!before && before.startsAt !== draft.startsAt;

  const problems = () => {
    const found = eventProblems(draft, new Date(), before?.startsAt === draft.startsAt);
    return found.map((p): StringKey => (p === 'time' && !form.day ? 'board.problem.day' : (SAY[p] ?? 'board.failedTitle')));
  };
  const post = async (): Promise<Done> => {
    const id = await repo.board.saveEvent(draft, before?.id);
    forget();
    const see = { see: 'board.seeEvent', href: { pathname: '/event/[id]', params: { id } } } as const;
    if (!before) return { title: 'board.eventPosted', body: 'board.eventPostedBody', ...see };
    return { title: 'board.eventChanged', body: moved ? 'board.eventMovedBody' : 'board.eventChangedBody', ...see };
  };

  return (
    <BoardForm
      title={title}
      top={before ? (act, busy) => <CancelEvent event={before} act={act} busy={busy} /> : undefined}
      problems={problems}
      postIcon={CalendarCheck}
      postLabel={t(before ? 'board.saveChanges' : 'board.postNow')}
      post={post}
      fields={
        <>
          {kept ? <KeptWords onStartOver={() => forget(true)} /> : null}
          <Pick label={t('board.eventKind')} value={form.category} onChange={(category) => change({ category })} options={CATEGORIES.map((c) => ({ value: c, label: t(`events.category.${c}`), icon: CATEGORY_ICON[c] }))} />

          <SectionTitle>{t('board.when')}</SectionTitle>
          <DayPicker label={t('board.when')} value={form.day} onChange={(day) => change({ day })} min={today} />
          <TimePicker minutes={form.start} onChange={(minutes) => change({ start: minutes })} />
          <LengthPicker minutes={form.length} onChange={(length) => change({ length })} />

          <SectionTitle>{t('board.about')}</SectionTitle>
          <Txt tone="secondary">{t('board.bothHint')}</Txt>
          <WordCards
            boxes={[
              { label: t('board.eventName'), value: form.title, onChange: (words) => change({ title: words }), most: LIMITS.eventTitle },
              { label: t('board.eventPlace'), hint: t('board.eventPlaceHint'), otherHint: t('board.eventPlaceSame'), value: form.place, onChange: (words) => change({ place: words }), most: LIMITS.place },
              { label: t('board.eventDetails'), hint: t('board.eventDetailsHint'), value: form.details, onChange: (words) => change({ details: words }), most: LIMITS.details, tall: 150 },
            ]}
          />

          <SectionTitle>{t('board.fromHome')}</SectionTitle>
          <Txt tone="secondary">{t('board.fromHomeHint')}</Txt>
          <Field label={t('board.link')} value={form.onlineLink} onChangeText={(onlineLink) => change({ onlineLink })} placeholder="https://" autoCapitalize="none" autoCorrect={false} inputMode="url" maxLength={300} />
          <Field label={t('board.phone')} value={form.phone} onChangeText={(phone) => change({ phone })} inputMode="tel" maxLength={25} />

          <SectionTitle>{t('board.who')}</SectionTitle>
          <CheckRow label={t('board.openToAll')} hint={t('board.openToAllHint')} checked={form.openToAll} onChange={(openToAll) => change({ openToAll })} />
        </>
      }
      preview={
        <>
          <BothReaders>
            {(lang) => (
              <Card>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Tag label={translate(lang, `events.category.${draft.category}`)} />
                  {draft.openToAll ? <Tag tone="good" label={translate(lang, 'events.openToAll')} /> : null}
                  {only && only !== lang ? <Tag label={translate(lang, `common.onlyIn.${only}`)} /> : null}
                </View>
                <Txt variant="lead" {...inLang(only ?? lang)}>
                  {filled(draft.title)[lang]}
                </Txt>
                {moved ? <Txt variant="small">{translate(lang, 'events.movedBody', { day: longDayInText(before.startsAt, lang), time: clock(before.startsAt, lang) })}</Txt> : null}
                <Fact icon={Clock} text={`${longDay(draft.startsAt, lang)}\n${clock(draft.startsAt, lang)} – ${clock(draft.endsAt, lang)}`} />
                <Fact icon={MapPin} text={filled(draft.place)[lang]} />
                {filled(draft.details)[lang] ? <Txt {...inLang(only ?? lang)}>{filled(draft.details)[lang]}</Txt> : null}
                {draft.onlineLink.trim() ? <Fact icon={Video} text={draft.onlineLink.trim()} /> : null}
                {draft.phone.trim() ? <Fact icon={Phone} text={draft.phone.trim()} /> : null}
              </Card>
            )}
          </BothReaders>
          <MissingLanguage only={only} />
        </>
      }
    />
  );
}

/** A canceled event stays on the list, marked, so people who planned to come find out. */
function CancelEvent({ event, act, busy }: { event: CommunityEvent; act: Act; busy: boolean }) {
  const { t, tl, language } = useT();
  const { repo } = useSession();
  const [asking, setAsking] = useState(false);
  const set = (canceled: boolean) =>
    act(async () => {
      await repo.board.setEventCanceled(event.id, canceled);
      const see = { see: 'board.seeEvent', href: { pathname: '/event/[id]', params: { id: event.id } } } as const;
      return canceled ? { title: 'board.canceledTitle', body: 'board.canceledBody', ...see } : { title: 'board.isBack', body: 'board.isBackBody', ...see };
    });
  return (
    <>
      <Card>
        <Txt variant="lead">{tl(event.title)}</Txt>
        <Txt tone="secondary">
          {longDay(event.startsAt, language)}, {clock(event.startsAt, language)}
        </Txt>
        {event.canceledAt ? <Tag tone="urgent" label={t('events.canceled')} /> : null}
      </Card>
      {event.canceledAt ? (
        <Btn kind="secondary" icon={Undo2} label={t('board.bringBack')} disabled={busy} onPress={() => set(false)} />
      ) : asking ? (
        <Notice announce tone="urgent" icon={CalendarX2} title={t('board.cancelAsk')} body={t('board.cancelBody')}>
          <View style={{ gap: space.sm }}>
            <Btn kind="danger" icon={CalendarX2} label={t('board.cancelYes')} disabled={busy} onPress={() => set(true)} />
            <Btn kind="secondary" label={t('board.cancelNo')} onPress={() => setAsking(false)} />
          </View>
        </Notice>
      ) : (
        <Btn kind="danger" icon={CalendarX2} label={t('board.cancelEvent')} onPress={() => setAsking(true)} />
      )}
      <SectionTitle>{t('board.changeDetails')}</SectionTitle>
    </>
  );
}
