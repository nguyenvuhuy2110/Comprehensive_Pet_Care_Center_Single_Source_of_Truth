import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME } from '@pawfect/shared';
import { PetIconName, PetVectorIcon } from './PetBrandIcons';

interface JellyPawButtonProps {
  label: string;
  emoji?: string;
  iconName?: PetIconName;
  variant?: 'peach' | 'mint' | 'berrySos';
  onPress?: () => void;
  style?: ViewStyle;
}

/**
 * Nút bấm Claymorphism 3D đàn hồi lò xo 60fps "Jelly Paw" (Chuẩn UI/UX Pro Max)
 * Ưu tiên dùng Vector Pet Icon sắc nét thay vì Emoji hệ thống
 */
export function JellyPawButton({
  label,
  iconName,
  variant = 'peach',
  onPress,
  style,
}: JellyPawButtonProps) {
  const scale = useSharedValue(1);
  const { damping, stiffness, mass, pressScale } = PAWFECT_THEME.motion.jellyPawSpring;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const gradientMap: Record<'peach' | 'mint' | 'berrySos', [string, string]> = {
    peach: ['#FFA395', '#FF7B69'],
    mint: ['#78D7CD', '#49B3A7'],
    berrySos: ['#FF7B88', '#F2495A'],
  };

  const defaultIconMap: Record<'peach' | 'mint' | 'berrySos', PetIconName> = {
    peach: 'paw-home',
    mint: 'bath-tub',
    berrySos: 'sos-shield',
  };

  const resolvedIcon = iconName || defaultIconMap[variant];

  return (
    <Pressable
      onPressIn={() => {
        scale.value = withSpring(pressScale, { damping, stiffness, mass });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping, stiffness, mass });
      }}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
    >
      <Animated.View style={[styles.shadowWrap, animatedStyle, style]}>
        <LinearGradient
          colors={gradientMap[variant]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.button}
        >
          <View style={styles.iconBubble}>
            <PetVectorIcon
              name={resolvedIcon}
              size={16}
              color="#FFFFFF"
              secondaryColor="#FFFFFF"
            />
          </View>
          <Text style={styles.buttonText}>{label}</Text>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: PAWFECT_THEME.radii.pill,
    shadowColor: '#D67162',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  button: {
    borderRadius: PAWFECT_THEME.radii.pill,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  iconBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
