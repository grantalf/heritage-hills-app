import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { CalendarDays, House, Menu, Users, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, useWindowDimensions, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUI } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { tabLabelSize, tabWidth } from '@/lib/tab-label';
import { HEADING_FONT, radius } from '@/lib/theme';

export default function TabsLayout() {
  const { c, fs, trail } = useUI();
  const { width, fontScale } = useWindowDimensions();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  // Follows both text size settings, then shrinks only as far as needed to keep each word whole (R-10).
  const labels = [t('tabs.home'), t('tabs.events'), t('tabs.neighbors'), t('tabs.more')];
  const size = tabLabelSize(labels, (fs('small') - 1) * Math.min(fontScale, 1.6), width - 8);
  return (
    <Tabs style={{ flex: 1, backgroundColor: c.background }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList
        // Screen readers then say "tab 2 of 4" (block 5 review, A-07).
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          backgroundColor: trail.sign,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
          paddingHorizontal: 4,
        }}>
        <TabTrigger name="home" href="/" asChild>
          <TabButton icon={House} label={t('tabs.home')} size={size} />
        </TabTrigger>
        <TabTrigger name="events" href="/events" asChild>
          <TabButton icon={CalendarDays} label={t('tabs.events')} size={size} />
        </TabTrigger>
        <TabTrigger name="neighbors" href="/neighbors" asChild>
          <TabButton icon={Users} label={t('tabs.neighbors')} size={size} />
        </TabTrigger>
        <TabTrigger name="more" href="/more" asChild>
          <TabButton icon={Menu} label={t('tabs.more')} size={size} />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({ icon: Icon, label, size, isFocused, ...props }: TabTriggerSlotProps & { icon: LucideIcon; label: string; size: number }) {
  const { trail } = useUI();
  const color = isFocused ? trail.onAccent : trail.onSign;
  return (
    <Pressable
      {...(props as PressableProps)}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      aria-selected={!!isFocused}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: tabWidth(label, size),
        minHeight: 60,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        paddingVertical: 6,
        marginHorizontal: 2,
        borderRadius: radius.md,
        backgroundColor: isFocused ? trail.accent : 'transparent',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Icon color={color} size={24} strokeWidth={isFocused ? 2.6 : 2.2} />
      <Text
        numberOfLines={1}
        allowFontScaling={false}
        style={{ color, fontSize: size, lineHeight: size * 1.25, fontWeight: '700', fontFamily: HEADING_FONT, textAlign: 'center' }}>
        {label}
      </Text>
    </Pressable>
  );
}
