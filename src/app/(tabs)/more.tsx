import { Brush, ChartColumn, CloudSun, Gamepad2, HandHeart, Info, Landmark, Leaf, LifeBuoy, Megaphone, PiggyBank, Settings, ShieldCheck, Sparkles, Sprout, Swords } from 'lucide-react-native';
import { View } from 'react-native';

import { Card, Choices, RowLink, Screen, SectionTitle, Txt } from '@/components/ui';
import type { DemoRole } from '@/lib/data/types';
import { DEMO } from '@/lib/demo';
import { useT } from '@/lib/i18n';
import { rescueHome } from '@/lib/quest/levels';
import { useSession } from '@/lib/session';
import { space } from '@/lib/theme';

const ROLES: DemoRole[] = ['visitor', 'neighbor', 'board'];

export default function MoreScreen() {
  const { t } = useT();
  const { repo, role, isBoard } = useSession();

  return (
    <Screen back={false} title={t('more.title')}>
      {DEMO ? (
      <Card>
        <Txt variant="lead">{t('more.demoTitle')}</Txt>
        <Txt variant="small" tone="secondary">
          {t('more.demoBody')}
        </Txt>
        <Choices
          label={t('more.demoTitle')}
          value={role}
          onChange={(next) => void repo.setRole(next)}
          options={ROLES.map((r) => ({ value: r, label: t(`role.${r}`) }))}
        />
        <Txt variant="small" tone="secondary">
          {t(`role.${role}.can`)}
        </Txt>
      </Card>
      ) : null}

      {isBoard ? <RowLink icon={Megaphone} tone="notice" title={t('board.title')} subtitle={t('board.subtitle')} href="/board" /> : null}
      {isBoard ? <RowLink icon={Brush} tone="notice" title={t('maker.boardRow')} subtitle={t('maker.boardRowHint')} href="/portraits" /> : null}

      <SectionTitle>{t('more.neighborhood')}</SectionTitle>
      <View style={{ gap: space.sm }}>
        <RowLink icon={Landmark} title={t('association.title')} subtitle={t('association.subtitle')} href="/association" />
        <RowLink icon={Leaf} title={t('nature.title')} subtitle={t('home.ecosystemHint')} href="/nature" />
        <RowLink icon={Sprout} title={t('garden.title')} subtitle={t('garden.subtitle')} href="/garden" />
        <RowLink icon={PiggyBank} title={t('resources.title')} subtitle={t('resources.subtitle')} href="/resources" />
        <RowLink icon={ChartColumn} title={t('numbers.title')} subtitle={t('numbers.subtitle')} href="/numbers" />
        <RowLink icon={Sparkles} title={t('capital.title')} subtitle={t('capital.subtitle')} href="/capital" />
        <RowLink icon={HandHeart} title={t('help.title')} subtitle={t('help.subtitle')} href="/help" />
        <RowLink icon={Swords} title={t('rescue.title')} subtitle={t('rescue.subtitle')} href={rescueHome(new Date(), DEMO)} />
        {DEMO ? <RowLink icon={CloudSun} title={t('sky.title')} subtitle={t('sky.subtitle')} href="/sky" /> : null}
        {DEMO ? <RowLink icon={Gamepad2} title={t('workshop.title')} subtitle={t('workshop.subtitle')} href="/workshop" /> : null}
      </View>

      <SectionTitle>{t('more.app')}</SectionTitle>
      <View style={{ gap: space.sm }}>
        <RowLink icon={Settings} title={t('settings.title')} subtitle={t('settings.subtitle')} href="/settings" />
        <RowLink icon={ShieldCheck} title={t('privacy.title')} subtitle={t('privacy.subtitle')} href="/privacy" />
        <RowLink icon={LifeBuoy} title={t('safety.title')} subtitle={t('safety.subtitle')} href="/safety" />
        <RowLink icon={Info} title={t('about.title')} subtitle={t('about.subtitle')} href="/about" />
      </View>
    </Screen>
  );
}
