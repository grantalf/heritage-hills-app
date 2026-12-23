import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { CalendarDays, House, Leaf, Menu, Users, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, useWindowDimensions, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUI } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { TAB_MIN_WIDTH, tabLabelSize, tabWidth } from '@/lib/tab-label';

export default function TabsLayout() {
  const { c, fs } = useUI();
  const { width, fontScale } = useWindowDimensions();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  // Follows both text size settings, then shrinks only as far as needed to keep each word whole (R-10).
  const labels = [t('tabs.home'), t('tabs.events'), t('tabs.neighbors'), t('tabs.nature'), t('tabs.more')];
  const size = tabLabelSize(labels, (fs('small') - 1) * Math.min(fontScale, 1.6), width - 8);
  return (
    <Tabs style={{ flex: 1, backgroundColor: c.background }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList
        // Screen readers then say "tab 2 of 5" (block 5 review, A-07).
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          backgroundColor: c.surface,
          borderTopWidth: 1,
          borderTopColor: c.surfaceStrong,
          paddingBottom: insets.bottom,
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
        <TabTrigger name="nature" href="/nature" asChild>
          <TabButton icon={Leaf} label={t('tabs.nature')} size={size} />
        </TabTrigger>
        <TabTrigger name="more" href="/more" asChild>
          <TabButton icon={Menu} label={t('tabs.more')} size={size} />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({ icon: Icon, label, size, isFocused, ...props }: TabTriggerSlotProps & { icon: LucideIcon; label: string; size: number }) {
  const { c } = useUI();
  const color = isFocused ? c.primary : c.textSecondary;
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
        paddingVertical: 8,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View
        style={{
          minWidth: TAB_MIN_WIDTH,
          alignItems: 'center',
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: isFocused ? c.primarySoft : 'transparent',
        }}>
        <Icon color={color} size={24} strokeWidth={isFocused ? 2.5 : 2} />
      </View>
      <Text
        numberOfLines={1}
        allowFontScaling={false}
        style={{ color, fontSize: size, lineHeight: size * 1.25, fontWeight: isFocused ? '700' : '600', textAlign: 'center' }}>
        {label}
      </Text>
    </Pressable>
  );
}
