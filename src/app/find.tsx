import type { Href } from 'expo-router';
import { BookOpen, CalendarDays, CalendarX2, CircleHelp, Compass, PiggyBank, Wrench, type LucideIcon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { EmptyState, Field, RowLink, Screen, Txt } from '@/components/ui';
import { useLoad } from '@/lib/data/provider';
import type { CommunityEvent, L, Lang } from '@/lib/data/types';
import { clock, longDay } from '@/lib/dates';
import { find, searchWords, type FindItem } from '@/lib/find';
import { dictionaries, useT, type StringKey } from '@/lib/i18n';
import { space } from '@/lib/theme';

type Row = FindItem & { href: Href; icon: LucideIcon };

/** Pages of the app, with words people might use for them. */
const PAGES: { key: StringKey; hint: StringKey; href: Href; words: string }[] = [
  { key: 'share.title', hint: 'share.subtitle', href: '/share', words: 'borrow lend tool ladder drill saw shovel book toy puzzle pedir prestado prestar herramienta escalera taladro libro juguete' },
  { key: 'association.title', hint: 'association.subtitle', href: '/association', words: 'board president vote bylaws meeting mesa directiva presidente votar reunion' },
  { key: 'minutes.title', hint: 'minutes.subtitle', href: '/minutes', words: 'notes acta junta resumen notas' },
  { key: 'decisions.title', hint: 'decisions.subtitle', href: '/decisions', words: 'vote approved aprobado votacion' },
  { key: 'resources.title', hint: 'resources.subtitle', href: '/resources', words: 'money save bill electric water solar grant dinero ahorrar recibo luz agua beca' },
  { key: 'garden.title', hint: 'garden.subtitle', href: '/garden', words: 'plot vegetables flowers huerto parcela verduras flores jardin' },
  { key: 'nature.title', hint: 'nature.subtitle', href: '/nature', words: 'creek tree plants wildlife birds arroyo arbol plantas animales aves' },
  { key: 'volunteer.title', hint: 'volunteer.subtitle', href: '/volunteer', words: 'sign up offer time ayudar voluntario tiempo' },
  { key: 'flowers.title', hint: 'flowers.subtitle', href: '/flowers', words: 'visit lonely visita compania' },
  { key: 'help.title', hint: 'help.subtitle', href: '/help', words: 'neighbor kind vecino ayudar' },
  { key: 'critters.title', hint: 'critters.subtitle', href: '/critters', words: 'game play kids pets dog cat animals juego jugar ninos mascotas perro gato' },
  { key: 'safety.title', hint: 'safety.subtitle', href: '/safety', words: 'emergency police fire 911 311 report emergencia policia bomberos reportar' },
  { key: 'privacy.title', hint: 'privacy.subtitle', href: '/privacy', words: 'delete my data information account borrar datos informacion cuenta' },
  { key: 'settings.title', hint: 'settings.subtitle', href: '/settings', words: 'spanish english bigger letters espanol ingles letra grande' },
  { key: 'alerts.title', hint: 'alerts.subtitle', href: '/alerts', words: 'news warning noticias' },
];
const eventLine = (e: CommunityEvent, lang: Lang) => `${e.canceledAt ? `${dictionaries[lang]['events.canceled']}. ` : ''}${longDay(e.startsAt, lang)}, ${clock(e.startsAt, lang)}`;
const both = (key: StringKey): L => ({ en: dictionaries.en[key], es: dictionaries.es[key] });

export default function FindScreen() {
  const { t, tl, language } = useT();
  const [query, setQuery] = useState('');
  const data = useLoad(async (r) => ({ events: await r.listEvents(), shelf: await r.listShareItems(), resources: await r.listResources(), articles: await r.listArticles() }));

  const rows = useMemo<Row[]>(
    () => [
      ...PAGES.map((p) => ({ id: p.key, title: both(p.key), detail: both(p.hint), words: p.words, href: p.href, icon: Compass })),
      ...(data?.shelf ?? []).map((s) => ({ id: s.id, title: s.title, detail: both(`share.status.${s.status}`), href: { pathname: '/share/[id]', params: { id: s.id } } as Href, icon: Wrench })),
      ...(data?.events ?? []).map((e) => ({ id: e.id, title: e.title, detail: { en: eventLine(e, 'en'), es: eventLine(e, 'es') }, words: `${e.summary.en} ${e.summary.es}`, href: { pathname: '/event/[id]', params: { id: e.id } } as Href, icon: e.canceledAt ? CalendarX2 : CalendarDays })),
      ...(data?.resources ?? []).map((r) => ({ id: r.id, title: r.title, detail: { en: r.provider, es: r.provider }, words: `${r.summary.en} ${r.summary.es}`, href: '/resources' as Href, icon: PiggyBank })),
      ...(data?.articles ?? []).map((a) => ({ id: a.id, title: a.title, detail: a.summary, href: { pathname: '/ecosystem/[id]', params: { id: a.id } } as Href, icon: BookOpen })),
    ],
    [data],
  );
  const found = useMemo(() => find(query, rows), [query, rows]);
  const asked = searchWords(query).length > 0;

  return (
    <Screen title={t('find.title')}>
      <Field label={t('find.label')} hint={t('find.hint')} value={query} onChangeText={setQuery} autoFocus returnKeyType="search" maxLength={80} />
      <View accessibilityLiveRegion="polite" aria-live="polite">
        {asked && found.length > 0 ? <Txt variant="label">{t('find.count', { count: found.length })}</Txt> : null}
      </View>
      {asked && found.length === 0 ? <EmptyState icon={CircleHelp} title={t('find.none')} body={t('find.noneHint')} /> : null}
      <View key={language} style={{ gap: space.sm }}>
        {found.map((row) => (
          <RowLink key={row.id} icon={row.icon} title={tl(row.title)} subtitle={row.detail ? tl(row.detail) : undefined} href={row.href} />
        ))}
      </View>
      <Txt variant="small" tone="secondary">
        {t('find.private')}
      </Txt>
    </Screen>
  );
}
