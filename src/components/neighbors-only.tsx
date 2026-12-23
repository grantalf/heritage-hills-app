import { router } from 'expo-router';
import { Lock, LogIn } from 'lucide-react-native';

import { Btn, EmptyState, Screen } from '@/components/ui';
import { useT } from '@/lib/i18n';

/** Shown when a visitor opens a neighbors-only form from a direct link (R-07). */
export function NeighborsOnly({ title }: { title: string }) {
  const { t } = useT();
  return (
    <Screen title={title}>
      <EmptyState icon={Lock} title={t('share.neighborsOnly')} body={t('neighbors.signInBody')} />
      <Btn icon={LogIn} label={t('signIn.start')} onPress={() => router.push('/sign-in')} />
    </Screen>
  );
}
