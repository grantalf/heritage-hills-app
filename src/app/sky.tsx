import { Redirect } from 'expo-router';
import { Hammer } from 'lucide-react-native';

import { Card, Choices, Notice, Screen, Txt } from '@/components/ui';
import { DEMO } from '@/lib/demo';
import { useT } from '@/lib/i18n';
import { WEATHER_KINDS, type WeatherKind } from '@/lib/sky';
import { useSky } from '@/lib/sky-provider';
import { SEASONS, type Season } from '@/lib/theme';

/** Draft only: try each season, day and night, and each kind of weather. */
export default function SkyScreen() {
  const { t } = useT();
  const { tried, setTried } = useSky();
  if (!DEMO) return <Redirect href="/" />;
  return (
    <Screen title={t('sky.title')} subtitle={t('sky.subtitle')} view>
      <Card>
        <Txt variant="lead">{t('sky.season')}</Txt>
        <Choices<Season | 'real'>
          label={t('sky.season')}
          value={tried.season ?? 'real'}
          onChange={(next) => setTried({ ...tried, season: next === 'real' ? undefined : next })}
          options={[{ value: 'real', label: t('sky.today') }, ...SEASONS.map((s) => ({ value: s, label: t(`sky.season.${s}`) }))]}
        />
      </Card>
      <Card>
        <Txt variant="lead">{t('sky.time')}</Txt>
        <Choices<'real' | 'day' | 'night'>
          label={t('sky.time')}
          value={tried.day === undefined ? 'real' : tried.day ? 'day' : 'night'}
          onChange={(next) => setTried({ ...tried, day: next === 'real' ? undefined : next === 'day' })}
          options={[
            { value: 'real', label: t('sky.now') },
            { value: 'day', label: t('sky.day') },
            { value: 'night', label: t('sky.night') },
          ]}
        />
      </Card>
      <Card>
        <Txt variant="lead">{t('sky.weather')}</Txt>
        <Choices<WeatherKind | 'none'>
          label={t('sky.weather')}
          value={tried.weather ?? 'none'}
          onChange={(next) => setTried({ ...tried, weather: next === 'none' ? undefined : next })}
          options={[{ value: 'none', label: t('sky.none') }, ...WEATHER_KINDS.map((w) => ({ value: w, label: t(`sky.weather.${w}`) }))]}
        />
      </Card>
      <Notice icon={Hammer} tone="notice" title={t('common.draft')} body={t('sky.draft')} />
    </Screen>
  );
}
