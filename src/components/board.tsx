/**
 * Parts the board's forms share: word boxes in two languages, a day and time picker,
 * a preview for both kinds of reader, and saving that never loses what was typed.
 */
import { router, type Href } from 'expo-router';
import { BadgeCheck, Check, ChevronLeft, ChevronRight, Eye, Languages, ListChecks, PencilLine, ShieldCheck, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, I18nManager, Platform, Pressable, View } from 'react-native';

import { Btn, Card, Choices, EmptyState, Field, inLang, Notice, Screen, Txt, useUI } from '@/components/ui';
import { austinParts, dayKey, monthGrid, type Day } from '@/lib/austin';
import type { Words } from '@/lib/board';
import { useRepo } from '@/lib/data/provider';
import type { Repository } from '@/lib/data/repository';
import type { Lang } from '@/lib/data/types';
import { clockAt, fullDay, monthTitle, weekLetters } from '@/lib/dates';
import { useT, type StringKey } from '@/lib/i18n';
import { readKept, writeKept, type KeptForm } from '@/lib/kept';
import { MIN_TOUCH, radius, space } from '@/lib/theme';

export const LANGS: Record<Lang, Lang[]> = { en: ['en', 'es'], es: ['es', 'en'] };

/** Shown to anyone else who opens a board page from a link. The store refuses them too. */
export function BoardOnly({ title }: { title: string }) {
  const { t } = useT();
  return (
    <Screen title={title}>
      <EmptyState icon={ShieldCheck} title={t('board.onlyBoard')} body={t('board.onlyBoardHint')} />
    </Screen>
  );
}

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/board');
}

// ---- Loading and saving ----

type Edit<T> = { state: 'new' } | { state: 'loading' } | { state: 'gone' } | { state: 'ready'; item: T };

/** Loads the thing to change once. Saving it later must not wipe the page that says it was saved. */
export function useEdit<T>(load: (repo: Repository) => Promise<T | undefined>, id?: string): Edit<T> {
  const repo = useRepo();
  const [edit, setEdit] = useState<Edit<T>>(id ? { state: 'loading' } : { state: 'new' });
  useEffect(() => {
    if (!id) return;
    let active = true;
    repo
      .ready()
      .then(() => load(repo))
      .then((item) => active && setEdit(item ? { state: 'ready', item } : { state: 'gone' }))
      .catch(() => active && setEdit({ state: 'gone' }));
    return () => {
      active = false;
    };
    // `load` is a fresh function each render; `id` carries its real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo, id]);
  return edit;
}

export function EditGone({ title }: { title: string }) {
  const { t } = useT();
  return (
    <Screen title={title}>
      <EmptyState icon={PencilLine} title={t('board.gone')} />
    </Screen>
  );
}

/** What is typed in a form. A new one is kept on this phone until it is posted. */
export function useDraft<T extends object>(form: KeptForm, start: T, keep: boolean) {
  const [draft, setDraft] = useState(start);
  const [kept, setKept] = useState(false);
  const touched = useRef(false);
  useEffect(() => {
    if (!keep) return;
    let active = true;
    void readKept<T>(form).then((saved) => {
      if (!active || !saved || touched.current) return;
      setDraft({ ...start, ...saved });
      setKept(true);
    });
    return () => {
      active = false;
    };
    // Only when the form opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (keep && touched.current) void writeKept(form, draft);
  }, [keep, form, draft]);
  return {
    draft,
    kept,
    change(patch: Partial<T>) {
      touched.current = true;
      setDraft((now) => ({ ...now, ...patch }));
    },
    /** After posting, or to start over. */
    forget(clear = false) {
      touched.current = false;
      setKept(false);
      if (clear) setDraft(start);
      if (keep) void writeKept(form, undefined);
    },
  };
}

/** Runs one save at a time. If it fails, the page says so and keeps the words. */
export function useSave() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return {
    busy,
    failed: failed ? <Failed /> : null,
    async run(save: () => Promise<void>) {
      if (busy) return;
      setBusy(true);
      setFailed(false);
      try {
        await save();
      } catch {
        setFailed(true);
      } finally {
        setBusy(false);
      }
    },
  };
}
function Failed() {
  const { t } = useT();
  return <Notice announce tone="urgent" icon={TriangleAlert} title={t('board.failedTitle')} body={t('board.failedBody')} />;
}

export function KeptWords({ onStartOver }: { onStartOver: () => void }) {
  const { t } = useT();
  return (
    <Notice announce tone="primary" icon={PencilLine} title={t('board.kept')} body={t('board.keptHint')}>
      <Btn kind="quiet" label={t('board.startOver')} onPress={onStartOver} />
    </Notice>
  );
}

/** What is still missing, in plain words, next to the button that was pressed. */
export function FixFirst({ problems, tries }: { problems: StringKey[]; tries: number }) {
  const { t } = useT();
  if (problems.length === 0) return null;
  const words = [...new Set(problems)].map((p) => t(p)).join('\n');
  // A new key each time, so a screen reader says it again when the button is pressed again.
  return <Notice key={tries} announce tone="urgent" icon={ListChecks} title={t('board.fixFirst')} body={words} />;
}

// ---- Words in two languages ----

/** `otherHint` replaces the hint in the second language, where it needs different advice. */
export type Box = { label: string; hint?: string; otherHint?: string; value: Words; onChange: (next: Words) => void; most: number; tall?: number };

/** One card per language, the app's own language first. Every box also names its language out loud. */
export function WordCards({ boxes }: { boxes: Box[] }) {
  const { t, language } = useT();
  return (
    <>
      {LANGS[language].map((lang, i) => (
        <Card key={lang} style={{ gap: space.md }}>
          <Txt variant="title">{t(`board.in.${lang}`)}</Txt>
          {boxes.map((box) => (
            <Field
              key={box.label}
              label={box.label}
              accessibilityLabel={`${box.label}. ${t(`board.in.${lang}`)}`}
              hint={i > 0 && box.otherHint ? box.otherHint : box.hint}
              value={box.value[lang]}
              onChangeText={(text) => box.onChange({ ...box.value, [lang]: text })}
              maxLength={box.most}
              multiline={!!box.tall}
              style={box.tall ? { minHeight: box.tall, textAlignVertical: 'top' } : undefined}
              {...inLang(lang)}
            />
          ))}
        </Card>
      ))}
    </>
  );
}

/** Never blocks: an urgent alert must not wait for a translation (R-04). */
export function MissingLanguage({ only }: { only?: Lang }) {
  const { t } = useT();
  if (!only) return null;
  const missing = only === 'en' ? 'es' : 'en';
  return <Notice tone="notice" icon={Languages} title={t(`board.missing.${missing}`)} body={t(`board.missingBody.${missing}`)} />;
}

/** The result as each reader will see it. */
export function BothReaders({ children }: { children: (lang: Lang) => ReactNode }) {
  const { t, language } = useT();
  return (
    <>
      {LANGS[language].map((lang) => (
        <View key={lang} style={{ gap: space.sm }}>
          <Txt variant="label">{t(`board.readers.${lang}`)}</Txt>
          {children(lang)}
        </View>
      ))}
    </>
  );
}

// ---- Day and time ----

/** A question with its answers below it. */
export function Pick<T extends string | number>({ label, hint, ...rest }: { label: string; hint?: string } & Parameters<typeof Choices<T>>[0]) {
  return (
    <View style={{ gap: space.sm }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        <Txt variant="label">{label}</Txt>
      </View>
      <Choices label={label} {...rest} />
      {hint ? (
        <Txt variant="small" tone="secondary" accessibilityLiveRegion="polite">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

/** A month calendar. Days that make no sense for the form cannot be picked. */
export function DayPicker({ label, value, onChange, min, max }: { label: string; value?: Day; onChange: (day: Day) => void; min?: Day; max?: Day }) {
  const { c, fs, round } = useUI();
  const { t, language } = useT();
  const [today] = useState(() => austinParts(new Date()));
  const open = value ?? min ?? max ?? today;
  const [{ y, m }, setMonth] = useState({ y: open.y, m: open.m });
  // The day may arrive a moment later, when kept words are loaded.
  const [shown, setShown] = useState(value && dayKey(value));
  if (value && dayKey(value) !== shown) {
    setShown(dayKey(value));
    setMonth({ y: value.y, m: value.m });
  }
  const weeks = useMemo(() => monthGrid(y, m).map((week) => week.map((day) => day && { day, key: dayKey(day), label: fullDay(day, language) })), [y, m, language]);
  const letters = useMemo(() => weekLetters(language), [language]);
  const step = (by: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m - 1 + by) / 12), m: ((m - 1 + by + 12) % 12) + 1 }));
  const monthKey = `${y}-${String(m).padStart(2, '0')}`;
  const Back = I18nManager.isRTL ? ChevronRight : ChevronLeft;
  const Next = I18nManager.isRTL ? ChevronLeft : ChevronRight;
  const arrow = (icon: typeof Back, name: string, by: number, off: boolean) => {
    const Icon = icon;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ disabled: off }} aria-disabled={off} disabled={off} onPress={() => step(by)} style={({ pressed }) => ({ width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: pressed ? c.surfaceStrong : 'transparent', opacity: off ? 0.3 : 1 })}>
        <Icon color={c.text} size={28} strokeWidth={2.5} />
      </Pressable>
    );
  };
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="lead" accessibilityLiveRegion="polite">
        {value ? fullDay(value, language) : t('board.noDay')}
      </Txt>
      <View style={{ backgroundColor: c.surface, borderRadius: round(radius.lg), padding: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {arrow(Back, t('board.previousMonth'), -1, !!min && monthKey <= dayKey(min).slice(0, 7))}
          <Txt variant="lead" accessibilityLiveRegion="polite" style={{ flexShrink: 1, textAlign: 'center' }}>
            {monthTitle(y, m, language)}
          </Txt>
          {arrow(Next, t('board.nextMonth'), 1, !!max && monthKey >= dayKey(max).slice(0, 7))}
        </View>
        {/* Each day says its full name out loud, so the letters are only for the eyes. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ flexDirection: 'row' }}>
          {letters.map((letter, i) => (
            <Txt key={i} variant="label" tone="secondary" maxFontSizeMultiplier={1.3} style={{ flex: 1, textAlign: 'center' }}>
              {letter}
            </Txt>
          ))}
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel={label}>
          {weeks.map((week, w) => (
            <View key={w} style={{ flexDirection: 'row' }}>
              {week.map((cell, i) => {
                if (!cell) return <View key={i} style={{ flex: 1, height: MIN_TOUCH }} />;
                const chosen = !!value && dayKey(value) === cell.key;
                const off = (!!min && cell.key < dayKey(min)) || (!!max && cell.key > dayKey(max));
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="radio"
                    accessibilityLabel={cell.label}
                    accessibilityState={{ checked: chosen, disabled: off }}
                    aria-checked={chosen}
                    aria-disabled={off}
                    disabled={off}
                    onPress={() => onChange(cell.day)}
                    style={({ pressed }) => ({
                      flex: 1,
                      height: MIN_TOUCH,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: radius.md,
                      borderWidth: cell.key === dayKey(today) && !chosen ? 2 : 0,
                      borderColor: c.primary,
                      backgroundColor: chosen ? c.primary : pressed ? c.surfaceStrong : 'transparent',
                    })}>
                    <Txt maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ fontSize: Math.min(fs('body'), 22), fontWeight: chosen ? '700' : '400', color: chosen ? c.onPrimary : c.text, opacity: off ? 0.35 : 1 }}>
                      {cell.day.d}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const QUARTERS = [0, 15, 30, 45];
const withCurrent = (list: number[], value: number) => (list.includes(value) ? list : [...list, value].sort((a, b) => a - b));

/** Three taps set any time. The full time shows above, in large letters. */
export function TimePicker({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const { t, language } = useT();
  const hour24 = Math.floor(minutes / 60);
  const hour = hour24 % 12 || 12;
  const minute = minutes % 60;
  const pm = hour24 >= 12;
  const set = (h: number, min: number, afternoon: boolean) => onChange(((h % 12) + (afternoon ? 12 : 0)) * 60 + min);
  return (
    <View style={{ gap: space.md }}>
      <Txt variant="lead" accessibilityLiveRegion="polite">
        {t('board.startsAt', { time: clockAt(minutes, language) })}
      </Txt>
      <Pick label={t('board.hour')} value={hour} onChange={(h) => set(h, minute, pm)} options={HOURS.map((h) => ({ value: h, label: String(h) }))} />
      <Pick label={t('board.minute')} value={minute} onChange={(min) => set(hour, min, pm)} options={withCurrent(QUARTERS, minute).map((min) => ({ value: min, label: `:${String(min).padStart(2, '0')}` }))} />
      <Pick label={t('board.half')} value={pm ? 'pm' : 'am'} onChange={(half) => set(hour, minute, half === 'pm')} options={[{ value: 'am', label: t('board.am') }, { value: 'pm', label: t('board.pm') }]} />
    </View>
  );
}

const LENGTHS = [30, 60, 90, 120, 180, 240];
export function LengthPicker({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  const { t } = useT();
  const name = (n: number) => (n < 60 ? t('board.lastsMinutes', { count: n }) : n % 60 === 0 ? t('board.lastsHours', { count: n / 60 }) : t('board.lastsBoth', { hours: Math.floor(n / 60), minutes: n % 60 }));
  return <Pick label={t('board.lasts')} value={minutes} onChange={onChange} options={withCurrent(LENGTHS, minutes).map((n) => ({ value: n, label: name(n) }))} />;
}

// ---- The three steps of every form: write, check, done ----

/** What to say after saving, and where to see it. */
export type Done = { title: StringKey; body: StringKey; vars?: Record<string, string | number>; see: StringKey; href: Href };
export type Act = (work: () => Promise<Done>) => void;

export function BoardForm({
  title,
  top,
  fields,
  problems,
  preview,
  postLabel,
  postIcon,
  post,
  blocked = false,
}: {
  title: string;
  /** What can be done without the form, such as taking an alert down. */
  top?: (act: Act, busy: boolean) => ReactNode;
  fields: ReactNode;
  problems: () => StringKey[];
  preview: ReactNode;
  postLabel: string;
  postIcon: LucideIcon;
  post: () => Promise<Done>;
  /** It cannot be sent right now. The preview says why. */
  blocked?: boolean;
}) {
  const { t } = useT();
  const [step, setStep] = useState<'write' | 'check' | Done>('write');
  const [found, setFound] = useState<{ problems: StringKey[]; tries: number }>({ problems: [], tries: 0 });
  const save = useSave();
  const act: Act = (work) => void save.run(async () => setStep(await work()));

  // Android's back button goes from checking to writing, not out of the form.
  useEffect(() => {
    if (step !== 'check' || Platform.OS !== 'android') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep('write');
      return true;
    });
    return () => back.remove();
  }, [step]);

  // A new key for each step, so it opens at the top of the page.
  if (typeof step === 'object') {
    return (
      <Screen key="done" title={title} back={false}>
        <Notice announce tone="good" icon={BadgeCheck} title={t(step.title)} body={t(step.body, step.vars)} />
        <Btn icon={Check} label={t('board.done')} onPress={goBack} />
        <Btn kind="secondary" label={t(step.see)} onPress={() => router.replace(step.href)} />
      </Screen>
    );
  }
  if (step === 'check') {
    return (
      <Screen key="check" title={t('board.checkTitle')} subtitle={t('board.checkHint')} back={false}>
        {preview}
        {save.failed}
        {blocked ? null : <Btn icon={postIcon} label={postLabel} disabled={save.busy} onPress={() => act(post)} />}
        <Btn kind="secondary" icon={PencilLine} label={t('board.goBack')} onPress={() => setStep('write')} />
      </Screen>
    );
  }
  return (
    <Screen key="write" title={title}>
      {top?.(act, save.busy)}
      {save.failed}
      {fields}
      <FixFirst {...found} />
      <Btn
        icon={Eye}
        label={t('board.check')}
        onPress={() => {
          const missing = problems();
          setFound(({ tries }) => ({ problems: missing, tries: tries + 1 }));
          if (missing.length === 0) setStep('check');
        }}
      />
    </Screen>
  );
}
