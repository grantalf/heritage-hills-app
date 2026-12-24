import { BadgeCheck, Gavel, ShieldCheck, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Btn, Card, inLang, Notice, OnlyInTag, RowLink, SampleTag, Screen, Tag, Txt, useUI } from '@/components/ui';
import { stillHolds, type VerifyResult } from '@/lib/audit';
import { OUTCOME } from '@/lib/board';
import { useLoad } from '@/lib/data/provider';
import { austinDate } from '@/lib/dates';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';

export default function DecisionsScreen() {
  const { t, tl, language } = useT();
  const { c, fs } = useUI();
  const { repo, isBoard } = useSession();
  const decisions = useLoad((r) => r.listDecisions());
  const minutes = useLoad((r) => r.listMinutes());
  const [result, setResult] = useState<VerifyResult | undefined>();

  const latest = minutes?.find((m) => m.record.count > 0);
  const holds = !latest || stillHolds(decisions ?? [], latest.record);
  /** Entry number -> the entry that fixes it. */
  const fixedBy = new Map((decisions ?? []).filter((e) => e.content.corrects).map((e) => [e.content.corrects, e.index + 1]));

  return (
    <Screen title={t('decisions.title')} subtitle={t('decisions.subtitle')}>
      <Txt>{t('decisions.intro')}</Txt>
      {isBoard ? <RowLink icon={Gavel} title={t('board.decisionNew')} href="/board/decision" /> : null}

      <Btn icon={ShieldCheck} label={t('decisions.check')} onPress={() => void repo.verifyDecisions().then(setResult)} />
      {result?.ok ? (
        <Notice announce tone="good" icon={BadgeCheck} title={t('decisions.okTitle', { count: result.count })} body={t('decisions.okBody')}>
          {latest && holds ? <Txt>{t('decisions.minutesOk', { count: latest.record.count, date: austinDate(latest.meetingAt, language) })}</Txt> : null}
          <Txt variant="small">{t('decisions.code')}</Txt>
          <Text selectable style={{ fontFamily: 'monospace', fontSize: fs('small') - 2, color: c.text }}>
            {result.head}
          </Text>
        </Notice>
      ) : null}
      {result?.ok && latest && !holds ? (
        <Notice announce tone="urgent" icon={TriangleAlert} title={t('decisions.minutesOffTitle')} body={t('decisions.minutesOffBody', { date: austinDate(latest.meetingAt, language) })} />
      ) : null}
      {result && !result.ok ? (
        <Notice announce tone="urgent" icon={TriangleAlert} title={t('decisions.brokenTitle')} body={t('decisions.brokenBody', { index: result.brokenAt + 1 })} />
      ) : null}

      {[...(decisions ?? [])].reverse().map(({ index, at, content, hash }) => (
        <Card key={index}>
          <Txt variant="small" tone="secondary">
            {t('decisions.entry', { index: index + 1 })} · {austinDate(at, language)}
          </Txt>
          <Txt variant="lead" {...inLang(content.onlyIn)}>
            {tl(content.summary)}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Tag tone={content.outcome.en === OUTCOME.approved.en ? 'good' : 'neutral'} label={tl(content.outcome)} />
            {content.corrects ? <Tag tone="notice" label={t('decisions.fixes', { index: content.corrects })} /> : null}
            {fixedBy.has(index + 1) ? <Tag tone="notice" label={t('decisions.fixedBy', { index: fixedBy.get(index + 1) ?? 0 })} /> : null}
            <OnlyInTag only={content.onlyIn} />
            <SampleTag />
          </View>
          <Txt variant="small" tone="secondary">
            {t('decisions.fingerprint')}: {hash.slice(0, 12)}…
          </Txt>
        </Card>
      ))}
      <Txt variant="small" tone="secondary">
        {t('decisions.footnote')}
      </Txt>
    </Screen>
  );
}
