import React, { useEffect, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { PAWFECT_THEME } from '@pawfect/shared';

// ============================================================================
// QIAOMU UI + ANIMATE UI DESIGN TOKENS (ANTI-AI SLOP & FLUID 60FPS MOTION)
// ============================================================================

export const QIAOMU_TOKENS = {
  fonts: {
    regular: 'Nunito_600SemiBold',
    medium: 'Nunito_700Bold',
    bold: 'Nunito_800ExtraBold',
    black: 'Nunito_900Black',
  },
  palette: {
    canvasWarm: '#FFFBF6',
    canvasSunlit: '#FFF6EC',
    surfacePure: '#FFFFFF',
    surfaceTinted: '#FAF4ED',
    inkPrimary: '#3D2B1F',
    inkSecondary: '#7E6655',
    inkMuted: '#B29B8A',
    coralPrimary: '#FF7E6B',
    coralSoft: '#FFEBE6',
    mintAccent: '#38B8A9',
    mintSoft: '#E5F8F5',
    honeyGold: '#F5B324',
    honeySoft: '#FFF6DC',
    berryDanger: '#F2495C',
    berrySoft: '#FFE8EC',
    hairline: 'rgba(138, 102, 77, 0.10)',
  },
  spring: {
    snappy: { damping: 18, stiffness: 260, mass: 0.8 },
    bouncy: { damping: 12, stiffness: 230, mass: 0.75 },
    silky: { damping: 22, stiffness: 190, mass: 0.9 },
  },
};

// ============================================================================
// 1. ANIMATE UI: SLIDING PILL SEGMENTED TABS (SHARED-LAYOUT SPRING INDICATOR)
// ============================================================================

export interface AnimatedTabOption<T extends string> {
  key: T;
  label: string;
  badge?: number;
}

export function AnimatedSegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: AnimatedTabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  style?: ViewStyle;
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.key === value),
  );
  const pillX = useSharedValue(0);

  const tabWidth = containerWidth > 8 ? (containerWidth - 8) / options.length : 0;

  useEffect(() => {
    if (tabWidth > 0) {
      pillX.value = withSpring(activeIdx * tabWidth, QIAOMU_TOKENS.spring.snappy);
    }
  }, [activeIdx, tabWidth, pillX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    width: tabWidth,
    transform: [{ translateX: pillX.value }],
  }));

  function onLayout(e: LayoutChangeEvent) {
    setContainerWidth(e.nativeEvent.layout.width);
  }

  return (
    <View onLayout={onLayout} style={[styles.segmentContainer, style]}>
      {tabWidth > 0 && <Animated.View style={[styles.slidingPill, indicatorStyle]} />}
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <Pressable
            key={opt.key}
            onPress={() => {
              if (opt.key !== value) {
                void Haptics.selectionAsync();
                onChange(opt.key);
              }
            }}
            style={styles.segmentItem}
          >
            <Text style={[styles.segmentLabel, active ? styles.segmentLabelActive : null]}>
              {opt.label}
            </Text>
            {opt.badge && opt.badge > 0 ? (
              <View style={[styles.miniBadge, active ? styles.miniBadgeActive : null]}>
                <Text style={[styles.miniBadgeText, active ? { color: '#FFFFFF' } : null]}>
                  {opt.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// ============================================================================
// 2. ANIMATE UI: TACTILE SCALE PRESSABLE (MICRO-INTERACTION LIFT & BOUNCE)
// ============================================================================

export function TactilePressable({
  children,
  onPress,
  onLongPress,
  disabled,
  scaleTo = 0.95,
  haptic = 'light',
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  scaleTo?: number;
  haptic?: 'none' | 'selection' | 'light' | 'medium';
  style?: ViewStyle | ViewStyle[];
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => {
        scale.value = withSpring(scaleTo, QIAOMU_TOKENS.spring.snappy);
      }}
      onPressOut={() => {
        scale.value = withSpring(1, QIAOMU_TOKENS.spring.bouncy);
      }}
      onLongPress={onLongPress}
      onPress={() => {
        if (haptic === 'selection') void Haptics.selectionAsync();
        else if (haptic === 'light') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        else if (haptic === 'medium') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress?.();
      }}
    >
      <Animated.View style={[style, animStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

// ============================================================================
// 3. ANIMATE UI: ROLLING NUMBER / PULSE COUNTER (FOR PAW COINS & PRICES)
// ============================================================================

export function AnimatedCoinCounter({
  value,
  suffix = '',
  textStyle,
}: {
  value: number;
  suffix?: string;
  textStyle?: object;
}) {
  const [displayed, setDisplayed] = useState(value);
  const popScale = useSharedValue(1);

  useEffect(() => {
    if (value === displayed) return;
    popScale.value = withSequence(
      withTiming(1.22, { duration: 130, easing: Easing.out(Easing.quad) }),
      withSpring(1, QIAOMU_TOKENS.spring.bouncy),
    );
    const start = displayed;
    const diff = value - start;
    const steps = 10;
    let frame = 0;
    const timer = setInterval(() => {
      frame += 1;
      if (frame >= steps) {
        setDisplayed(value);
        clearInterval(timer);
      } else {
        setDisplayed(Math.round(start + (diff * frame) / steps));
      }
    }, 24);
    return () => clearInterval(timer);
  }, [value]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: popScale.value }],
  }));

  return (
    <Animated.Text style={[styles.counterDefault, textStyle, animStyle]}>
      {displayed.toLocaleString('vi-VN')}
      {suffix}
    </Animated.Text>
  );
}

// ============================================================================
// 4. QIAOMU UI: STAGGERED ENTRANCE CONTAINER & EDITORIAL SECTION HEADER
// ============================================================================

export function StaggerReveal({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 55)
        .duration(380)
        .springify()
        .damping(18)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export function QiaomuSectionTitle({
  eyebrow,
  title,
  actionLabel,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={styles.eyebrowText}>{eyebrow}</Text> : null}
        <Text style={styles.editorialTitle}>{title}</Text>
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function QiaomuSubScreenHeader({
  eyebrow,
  title,
  onBack,
  rightSlot,
}: {
  eyebrow?: string;
  title: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}) {
  return (
    <View style={styles.subScreenHeaderRow}>
      <TactilePressable scaleTo={0.92} haptic="selection" onPress={onBack}>
        <View style={styles.backCircleBtn}>
          <Text style={styles.backArrowGlyph}>←</Text>
        </View>
      </TactilePressable>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={styles.eyebrowText}>{eyebrow}</Text> : null}
        <Text style={styles.subScreenTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {rightSlot}
    </View>
  );
}

const styles = StyleSheet.create({
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3ECE3',
    borderRadius: 20,
    padding: 4,
    position: 'relative',
    alignItems: 'center',
  },
  slidingPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#8F684D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    zIndex: 2,
  },
  segmentLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 13,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  segmentLabelActive: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  miniBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: '#E5DBD0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBadgeActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  miniBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  counterDefault: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  eyebrowText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: PAWFECT_THEME.colors.primaryPeachHover,
    marginBottom: 2,
  },
  editorialTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  sectionAction: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  subScreenHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  backCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE4D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrowGlyph: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 17,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginTop: -2,
  },
  subScreenTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
});
