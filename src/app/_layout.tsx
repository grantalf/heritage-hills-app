import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RepoProvider } from '@/lib/data/provider';
import { FONTS } from '@/lib/fonts';
import { PrefsProvider } from '@/lib/prefs';
import { SkyProvider, useSky } from '@/lib/sky-provider';
import { THEME } from '@/lib/theme';

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts(FONTS);
  // On phones, wait a moment for the bundled fonts so words do not jump. If a font fails, the phone's own font is used.
  if (Platform.OS !== 'web' && !fontsReady && !fontError) return null;
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <RepoProvider>
          <SkyProvider>
            <Navigator />
          </SkyProvider>
        </RepoProvider>
      </PrefsProvider>
    </SafeAreaProvider>
  );
}

function Navigator() {
  const scheme = useColorScheme();
  const { season } = useSky();
  const { c } = THEME[season][scheme === 'dark' ? 'dark' : 'light'];
  return (
    <>
      {/* The draft banner at the top is dark in light mode and light in dark mode. */}
      <StatusBar style={scheme === 'dark' ? 'dark' : 'light'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }} />
    </>
  );
}
