import { router } from 'expo-router';
import { FileText, PencilLine } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Btn, Card, EmptyState, inLang, OnlyInTag, RowLink, SampleTag, Screen, Tag, Txt, useUI } from '@/components/ui';
import { useLoad } from '@/lib/data/provider';
import { austinDate } from '@/lib/dates';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';

/** What happened at each meeting, newest first. Anyone can read it. */
export default function MinutesScreen() {
  const { t, tl, language } = useT();
  const { c, fs } = useUI();
  const { isBoard } = useSession();
  const minutes = useLoad((r) => r.listMinutes());
  return (
    <Screen title={t('minutes.title')} subtitle={t('minutes.subtitle')}>
      {isBoard ? <RowLink icon={PencilLine} title={t('board.minutesNew')} href="/board/minutes" /> : null}
      {minutes?.map((m) => (
        <Card key={m.id}>
          <Txt variant="title">{austinDate(m.meetingAt, language)}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Tag tone={m.status === 'approved' ? 'good' : 'notice'} label={t(`minutes.${m.status}`)} />
            <OnlyInTag only={m.onlyIn} />
            {m.sample ? <SampleTag /> : null}
          </View>
          <Txt {...inLang(m.onlyIn)}>{tl(m.summary)}</Txt>
          {m.next ? (
            <>
              <Txt variant="label">{t('minutes.next')}</Txt>
              <Txt {...inLang(m.onlyIn)}>{tl(m.next)}</Txt>
            </>
          ) : null}
          {m.record.count > 0 ? (
            <>
              <Txt variant="small" tone="secondary">
                {t('minutes.code', { count: m.record.count })}
              </Txt>
              <Text selectable style={{ fontFamily: 'monospace', fontSize: fs('small') - 2, color: c.text }}>
                {m.record.code}
              </Text>
            </>
          ) : null}
          {isBoard && m.status === 'draft' ? <Btn kind="secondary" icon={PencilLine} label={t('minutes.fix')} onPress={() => router.push({ pathname: '/board/minutes', params: { id: m.id } })} /> : null}
        </Card>
      ))}
      {minutes && minutes.length === 0 ? <EmptyState icon={FileText} title={t('minutes.empty')} /> : null}
    </Screen>
  );
}
