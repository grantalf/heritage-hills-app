/**
 * Small set of building blocks used by every screen.
 * Rules they enforce (docs/SPEC.md section 4):
 *  - touch targets at least 48 x 48
 *  - icon plus words on every action
 *  - text follows the phone's size setting and the in-app size setting
 *  - start/end layout so right-to-left languages can be added
 */
import { router, type Href } from 'expo-router';
import { ChevronLeft, ChevronRight, Circle, CircleCheck, ExternalLink, type LucideIcon } from 'lucide-react-native';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  I18nManager,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Skyline } from '@/components/skyline';
import { SignPanel } from '@/components/trail';
import type { Lang } from '@/lib/data/types';
import { useT } from '@/lib/i18n';
import { isSafeLink } from '@/lib/links';
import { usePrefs } from '@/lib/prefs';
import { useSky } from '@/lib/sky-provider';
import { BODY_FONT, fontSize, HEADING_FONT, MAX_CONTENT_WIDTH, MIN_TOUCH, radius, space, THEME, type Palette, type Trail } from '@/lib/theme';

/**
 * A part of the app can wear its own colors (the Critter Club game zone does).
 * Every building block below follows them. Palettes are checked for contrast in tests.
 */
export type UIOverride = { palette: Palette; roundness: number };
const OverrideCtx = createContext<UIOverride | undefined>(undefined);
export const UIOverrideProvider = OverrideCtx.Provider;

export function useUI(): {
  c: Palette;
  fs: (size: keyof typeof fontSize) => number;
  scale: number;
  /** Corner radius adjusted for the chosen look. */
  round: (size: number) => number;
  headingFont: string;
  /** The Trailhead pieces: sign, main button, trees. */
  trail: Trail;
  /** False inside a part that wears its own colors, such as the game zone. */
  isTrail: boolean;
} {
  const scheme = useColorScheme();
  const { textScale } = usePrefs();
  const { season } = useSky();
  const mode = THEME[season][scheme === 'dark' ? 'dark' : 'light'];
  const override = useContext(OverrideCtx);
  const c = override?.palette ?? mode.c;
  return {
    c,
    scale: textScale,
    fs: (size) => Math.round(fontSize[size] * textScale),
    round: (size) => Math.round(size * (override?.roundness ?? 1)),
    headingFont: override ? BODY_FONT : HEADING_FONT,
    trail: mode.trail,
    isTrail: !override,
  };
}

type Variant = 'display' | 'title' | 'lead' | 'body' | 'small' | 'label';
type Tone = 'text' | 'secondary' | 'primary' | 'onPrimary' | 'urgent' | 'notice' | 'good';

export function Txt({
  variant = 'body',
  tone = 'text',
  style,
  children,
  ...rest
}: TextProps & { variant?: Variant; tone?: Tone; children: ReactNode }) {
  const { c, fs, headingFont } = useUI();
  const sizes: Record<Variant, TextStyle> = {
    display: { fontSize: fs('display'), lineHeight: fs('display') * 1.2, fontWeight: '700', fontFamily: headingFont },
    title: { fontSize: fs('title'), lineHeight: fs('title') * 1.25, fontWeight: '700', fontFamily: headingFont },
    lead: { fontSize: fs('lead'), lineHeight: fs('lead') * 1.35, fontWeight: '700', fontFamily: headingFont },
    body: { fontSize: fs('body'), lineHeight: fs('body') * 1.45, fontFamily: BODY_FONT },
    small: { fontSize: fs('small'), lineHeight: fs('small') * 1.4, fontFamily: BODY_FONT },
    label: { fontSize: fs('small'), lineHeight: fs('small') * 1.3, fontWeight: '700', fontFamily: BODY_FONT },
  };
  const colors: Record<Tone, string> = {
    text: c.text,
    secondary: c.textSecondary,
    primary: c.primary,
    onPrimary: c.onPrimary,
    urgent: c.urgent,
    notice: c.notice,
    good: c.good,
  };
  const heading = variant === 'display' || variant === 'title';
  return (
    <Text
      accessibilityRole={heading ? 'header' : rest.accessibilityRole}
      {...rest}
      style={[{ color: colors[tone], textAlign: 'auto' }, sizes[variant], style]}>
      {children}
    </Text>
  );
}

/** Page frame: draft banner, header with a labeled back button, scrolling content. */
export function Screen({
  title,
  subtitle,
  back = true,
  children,
  footer,
  hideTitle,
  view = false,
  corner,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  /** The page draws its own title (a game's title sign). */
  hideTitle?: boolean;
  /** Show the Austin skyline behind the top of the sign. */
  view?: boolean;
  /** A button at the top right of the view. */
  corner?: ReactNode;
  /** A short line above the title on the sign. */
  eyebrow?: string;
}) {
  const { c, trail, isTrail } = useUI();
  const { width } = useWindowDimensions();
  const viewHeight = Math.round(Math.min(width, MAX_CONTENT_WIDTH) * 0.5);
  const { t } = useT();
  const insets = useSafeAreaInsets();
  // Each web page gets its own title, for browser tabs, history and screen readers (WCAG 2.4.2; block 5 review, A-03).
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.title = `${title} · Heritage Hills`;
  }, [title]);
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={{ backgroundColor: c.sample, paddingTop: insets.top }}>
        <Text
          accessibilityRole="text"
          style={{ color: c.onSample, textAlign: 'center', fontSize: 13, fontWeight: '700', fontFamily: BODY_FONT, paddingVertical: 5, paddingHorizontal: space.lg }}>
          {t('draft.banner')}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: space.lg,
          paddingBottom: space.xxl + (footer ? 0 : insets.bottom),
          gap: space.lg,
          width: '100%',
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: 'center',
        }}>
        {back && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={({ pressed }) => [styles.backButton, { opacity: pressed ? 0.6 : 1 }]}>
            {I18nManager.isRTL ? <ChevronRight color={c.primary} size={24} /> : <ChevronLeft color={c.primary} size={24} />}
            <Txt tone="primary" variant="lead">
              {t('common.back')}
            </Txt>
          </Pressable>
        )}
        {view ? (
          <View style={{ height: viewHeight, marginHorizontal: -space.lg, marginTop: back ? 0 : -space.lg, marginBottom: -(space.lg + Math.round(viewHeight * 0.32)), padding: space.lg, alignItems: 'flex-end' }}>
            <Skyline height={viewHeight} />
            {corner}
          </View>
        ) : null}
        {hideTitle ? null : isTrail ? (
          <SignPanel>
            {eyebrow ? (
              <Txt variant="label" style={{ color: trail.onSign }}>
                {eyebrow}
              </Txt>
            ) : null}
            <Txt variant="display" style={{ color: trail.onSign }}>
              {title}
            </Txt>
            {subtitle ? <Txt style={{ color: trail.onSign }}>{subtitle}</Txt> : null}
          </SignPanel>
        ) : (
          <View style={{ gap: space.xs }}>
            <Txt variant="display">{title}</Txt>
            {subtitle ? <Txt tone="secondary">{subtitle}</Txt> : null}
          </View>
        )}
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            padding: space.lg,
            paddingBottom: space.lg + insets.bottom,
            borderTopWidth: 1,
            borderTopColor: c.surfaceStrong,
            backgroundColor: c.background,
          }}>
          <View style={{ width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'plain' | 'soft' }) {
  const { c, round } = useUI();
  return (
    <View style={[{ backgroundColor: tone === 'soft' ? c.primarySoft : c.surface, borderRadius: round(radius.lg), padding: space.lg, gap: space.sm }, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm, gap: space.md }}>
      <Txt variant="title" style={{ flexShrink: 1 }}>
        {children}
      </Txt>
      {action}
    </View>
  );
}

export function IconBubble({ icon: Icon, tone = 'primary', size = 44 }: { icon: LucideIcon; tone?: 'primary' | 'urgent' | 'notice' | 'good' | 'neutral'; size?: number }) {
  const { c } = useUI();
  const bg = { primary: c.primarySoft, urgent: c.urgentSoft, notice: c.noticeSoft, good: c.goodSoft, neutral: c.surfaceStrong }[tone];
  const fg = { primary: c.primary, urgent: c.urgent, notice: c.notice, good: c.good, neutral: c.text }[tone];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon color={fg} size={Math.round(size * 0.52)} />
    </View>
  );
}

/**
 * A tappable row that goes somewhere. It has no spoken name of its own on purpose: phones and
 * browsers then read every word in it, so a tag such as "Canceled" is never left out (R-15).
 */
export function RowLink({
  icon,
  title,
  subtitle,
  href,
  onPress,
  right,
  tags,
  tone,
}: {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  href?: Href;
  onPress?: () => void;
  right?: ReactNode;
  /** Labels under the words, so they never squeeze a long name at large text sizes. */
  tags?: ReactNode;
  tone?: 'primary' | 'urgent' | 'notice' | 'good' | 'neutral';
}) {
  const { c, round } = useUI();
  const Chevron = I18nManager.isRTL ? ChevronLeft : ChevronRight;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress ?? (() => href && router.push(href))}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.surfaceStrong : c.surface, borderRadius: round(radius.lg) }]}>
      {icon ? <IconBubble icon={icon} tone={tone} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="lead">{title}</Txt>
        {subtitle ? (
          <Txt variant="small" tone="secondary">
            {subtitle}
          </Txt>
        ) : null}
        {tags ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>{tags}</View> : null}
      </View>
      {right ?? <Chevron color={c.textSecondary} size={22} />}
    </Pressable>
  );
}

/** Same look as RowLink, but it is information only and cannot be pressed. */
export function InfoRow({ icon, title, subtitle, right }: { icon?: LucideIcon; title: string; subtitle?: string; right?: ReactNode }) {
  const { c, round } = useUI();
  return (
    <View accessible style={[styles.row, { backgroundColor: c.surface, borderRadius: round(radius.lg) }]}>
      {icon ? <IconBubble icon={icon} tone="neutral" /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="lead">{title}</Txt>
        {subtitle ? (
          <Txt variant="small" tone="secondary">
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}

type BtnKind = 'primary' | 'secondary' | 'quiet' | 'danger';
export function Btn({
  label,
  onPress,
  icon: Icon,
  kind = 'primary',
  disabled,
  hint,
  compact,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  kind?: BtnKind;
  disabled?: boolean;
  hint?: string;
  /** For short answers side by side. They share the row and wrap when text is large. */
  compact?: boolean;
}) {
  const { c, round, trail, isTrail } = useUI();
  const bg = isTrail
    ? { primary: trail.accent, secondary: c.surface, quiet: 'transparent', danger: c.surface }[kind]
    : { primary: c.primary, secondary: 'transparent', quiet: 'transparent', danger: 'transparent' }[kind];
  const fg = isTrail
    ? { primary: trail.onAccent, secondary: c.text, quiet: c.primary, danger: c.urgent }[kind]
    : { primary: c.onPrimary, secondary: c.primary, quiet: c.primary, danger: c.urgent }[kind];
  const border = isTrail
    ? { primary: trail.accent, secondary: c.border, quiet: 'transparent', danger: c.urgent }[kind]
    : { primary: c.primary, secondary: c.primary, quiet: 'transparent', danger: c.urgent }[kind];
  /** The thick lower edge that makes a button look like something to press. */
  const edge = isTrail && kind !== 'quiet' ? { borderBottomWidth: 4, borderBottomColor: kind === 'primary' ? trail.accentEdge : border } : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled }}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isTrail ? { minHeight: 56 } : null,
        compact ? { paddingHorizontal: space.md, flexGrow: 1, flexBasis: 84 } : null,
        { backgroundColor: bg, borderColor: border, borderRadius: round(radius.md), opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
        edge,
      ]}>
      {Icon ? <Icon color={fg} size={22} strokeWidth={isTrail ? 2.5 : 2} /> : null}
      <Txt variant="lead" style={{ color: fg, textAlign: 'center', flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function LinkBtn({ label, url }: { label: string; url: string }) {
  if (!isSafeLink(url)) return null;
  return <Btn kind="secondary" icon={ExternalLink} label={label} onPress={() => void Linking.openURL(url).catch(() => undefined)} />;
}

type TagTone = 'sample' | 'draft' | 'neutral' | 'good' | 'notice' | 'urgent';
export function Tag({ label, tone = 'neutral' }: { label: string; tone?: TagTone }) {
  const { c, fs } = useUI();
  const bg = { sample: c.sample, draft: c.noticeSoft, neutral: c.surfaceStrong, good: c.goodSoft, notice: c.noticeSoft, urgent: c.urgentSoft }[tone];
  const fg = { sample: c.onSample, draft: c.notice, neutral: c.text, good: c.good, notice: c.notice, urgent: c.urgent }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start', maxWidth: '100%' }}>
      <Text style={{ color: fg, fontSize: fs('small') - 2, fontWeight: '700', fontFamily: BODY_FONT }}>{label}</Text>
    </View>
  );
}

export function SampleTag() {
  const { t } = useT();
  return <Tag tone="sample" label={t('common.sample')} />;
}

/** Tells a screen reader which language words are in, when it is not the app's own (WCAG 3.1.2). */
export const inLang = (lang?: Lang) => (lang ? { accessibilityLanguage: lang, lang } : {});

/** For readers of a language the board has not written yet (R-04). */
export function OnlyInTag({ only }: { only?: Lang }) {
  const { t, language } = useT();
  return only && only !== language ? <Tag label={t(`common.onlyIn.${only}`)} /> : null;
}

export function Notice({
  icon,
  title,
  body,
  tone = 'notice',
  children,
  announce = false,
  lang,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  tone?: 'urgent' | 'notice' | 'good' | 'primary';
  children?: ReactNode;
  /** Set on notices that appear after an action (sent, saved, reported, deleted), so screen readers say them (WCAG 4.1.3; block 5 review, A-01). */
  announce?: boolean;
  /** The language of the title and body, when it is not the app's own. */
  lang?: Lang;
}) {
  const { c, round } = useUI();
  const spoken = body ? `${title}. ${body}` : title;
  useEffect(() => {
    if (announce) AccessibilityInfo.announceForAccessibility(spoken);
    // Said once, when the notice appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [announce]);
  const bg = { urgent: c.urgentSoft, notice: c.noticeSoft, good: c.goodSoft, primary: c.primarySoft }[tone];
  const fg = { urgent: c.urgent, notice: c.notice, good: c.good, primary: c.primary }[tone];
  const Icon = icon;
  return (
    <View
      accessibilityRole={announce && tone === 'urgent' ? 'alert' : undefined}
      accessibilityLiveRegion={announce ? (tone === 'urgent' ? 'assertive' : 'polite') : undefined}
      style={{ backgroundColor: bg, borderRadius: round(radius.lg), padding: space.lg, gap: space.sm, borderStartWidth: 5, borderStartColor: fg }}>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
        <Icon color={fg} size={24} />
        <Txt variant="lead" style={{ flex: 1 }} {...inLang(lang)}>
          {title}
        </Txt>
      </View>
      {body ? <Txt {...inLang(lang)}>{body}</Txt> : null}
      {children}
    </View>
  );
}

/** A labeled checkbox row. */
export function CheckRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (next: boolean) => void }) {
  const { c, round } = useUI();
  const Icon = checked ? CircleCheck : Circle;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      aria-checked={checked}
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.surfaceStrong : c.surface, borderRadius: round(radius.lg) }]}>
      <Icon color={checked ? c.primary : c.textSecondary} size={28} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="lead">{label}</Txt>
        {hint ? (
          <Txt variant="small" tone="secondary">
            {hint}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Pick one of a few options. */
export function Choices<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; icon?: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { c } = useUI();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((option) => {
        const selected = option.value === value;
        const Icon = option.icon;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            aria-checked={selected}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.choice,
              {
                backgroundColor: selected ? c.primary : pressed ? c.surfaceStrong : c.surface,
                borderColor: selected ? c.primary : c.border,
              },
            ]}>
            {Icon ? <Icon size={20} color={selected ? c.onPrimary : c.text} /> : null}
            <Txt variant="label" style={{ color: selected ? c.onPrimary : c.text }}>
              {option.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: LucideIcon; title: string; body?: string }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
      <IconBubble icon={icon} tone="neutral" size={56} />
      <Txt variant="lead" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      {body ? (
        <Txt tone="secondary" style={{ textAlign: 'center' }}>
          {body}
        </Txt>
      ) : null}
    </Card>
  );
}

export function Bullets({ items }: { items: string[] }) {
  const { c } = useUI();
  return (
    <View style={{ gap: space.sm }}>
      {items.map((item, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary, marginTop: 9 }} />
          <Txt style={{ flex: 1 }}>{item}</Txt>
        </View>
      ))}
    </View>
  );
}

/** A text box with its label always visible. */
export function Field({ label, hint, ...rest }: TextInputProps & { label: string; hint?: string }) {
  const { c, fs, round, isTrail } = useUI();
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="label">{label}</Txt>
      {hint ? (
        <Txt variant="small" tone="secondary">
          {hint}
        </Txt>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={c.textSecondary}
        {...rest}
        style={[
          {
            minHeight: 52,
            borderWidth: 1.5,
            borderColor: c.border,
            borderRadius: round(radius.md),
            paddingHorizontal: space.lg,
            paddingVertical: space.md,
            fontSize: fs('body'),
            fontFamily: BODY_FONT,
            color: c.text,
            backgroundColor: isTrail ? c.surface : c.background,
            textAlign: 'auto',
          },
          rest.style,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    gap: 2,
    paddingEnd: space.md,
    marginStart: -6,
    marginBottom: -space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 64,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 52,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: MIN_TOUCH,
    minWidth: MIN_TOUCH,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
});
