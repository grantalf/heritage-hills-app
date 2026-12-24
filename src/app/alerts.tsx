import { router } from 'expo-router';
import { Bell, PencilLine } from 'lucide-react-native';
import { View } from 'react-native';

import { ALERT_ICON } from '@/components/icons';
import { Btn, Card, EmptyState, inLang, Notice, OnlyInTag, SampleTag, Screen, SectionTitle, Tag, Txt } from '@/components/ui';
import { useLoad } from '@/lib/data/provider';
import type { Alert } from '@/lib/data/types';
import { dayAndClock, shortDay } from '@/lib/dates';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';

export default function AlertsScreen() {
  const { t, tl, language } = useT();
  const { isBoard } = useSession();
  const alerts = useLoad((r) => r.listAlerts());
  const past = useLoad((r) => r.listPastAlerts());
  return (
    <Screen title={t('alerts.title')} subtitle={t('alerts.subtitle')}>
      {alerts?.map((alert) => (
        <Notice key={alert.id} tone={alert.kind} icon={ALERT_ICON[alert.kind]} title={tl(alert.title)} body={tl(alert.body)} lang={alert.onlyIn}>
          {alert.kind === 'urgent' ? <Txt variant="small">{t('alerts.emergencyLine')}</Txt> : null}
          <Txt variant="small" tone="secondary">
            {t('alerts.posted', { when: dayAndClock(alert.postedAt, language) })}
          </Txt>
          <AlertTags alert={alert} />
          {isBoard ? <Btn kind="secondary" icon={PencilLine} label={t('alerts.fix')} onPress={() => router.push({ pathname: '/board/alert', params: { id: alert.id } })} /> : null}
        </Notice>
      ))}
      {alerts && alerts.length === 0 ? <EmptyState icon={Bell} title={t('alerts.empty')} /> : null}

      {past?.length ? (
        <>
          <SectionTitle>{t('alerts.earlier')}</SectionTitle>
          {past.map((alert) => (
            <PastAlert key={alert.id} alert={alert} />
          ))}
        </>
      ) : null}
    </Screen>
  );
}

/** What a reader should know about the words: fixed since, or written in one language so far. */
export function AlertTags({ alert }: { alert: Alert }) {
  const { t, language } = useT();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {alert.correctedAt ? <Tag label={t('alerts.corrected', { when: dayAndClock(alert.correctedAt, language) })} /> : null}
      <OnlyInTag only={alert.onlyIn} />
      {alert.sample ? <SampleTag /> : null}
    </View>
  );
}

/** An alert that is over. A mistake says only that it was one. */
function PastAlert({ alert }: { alert: Alert }) {
  const { t, tl, language } = useT();
  const mistake = alert.takenDown?.why === 'mistake';
  const from = shortDay(alert.postedAt, language);
  const line = alert.takenDown ? t(mistake ? 'alerts.mistake' : 'alerts.over', { from, to: dayAndClock(alert.takenDown.at, language) }) : t('alerts.ended', { from, to: shortDay(alert.expiresAt, language) });
  return (
    <Card>
      <Txt variant="lead" {...inLang(mistake ? undefined : alert.onlyIn)}>
        {mistake ? t('alerts.mistakeTitle') : tl(alert.title)}
      </Txt>
      {mistake ? null : <Txt {...inLang(alert.onlyIn)}>{tl(alert.body)}</Txt>}
      <Txt variant="small" tone="secondary">
        {line}
      </Txt>
      {alert.sample ? <SampleTag /> : null}
    </Card>
  );
}
