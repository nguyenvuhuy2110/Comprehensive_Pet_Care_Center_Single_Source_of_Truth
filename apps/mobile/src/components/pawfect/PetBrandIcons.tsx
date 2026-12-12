import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { PAWFECT_THEME } from '@pawfect/shared';

export type PetIconName =
  | 'paw-home'
  | 'spa-scissors'
  | 'vet-stethoscope'
  | 'pet-bowl'
  | 'royal-crown'
  | 'pet-id-collar'
  | 'sos-shield'
  | 'bone-coin'
  | 'bell-chime'
  | 'bath-tub'
  | 'sponge-foam'
  | 'shower-rinse'
  | 'hair-dryer'
  | 'treat-bone'
  | 'treat-salmon'
  | 'toy-yarn'
  | 'pink-ribbon'
  | 'vaccine-hero'
  | 'sound-duck'
  | 'gyro-tilt'
  | 'hand-pat'
  | 'star-medal'
  | 'dog-face'
  | 'cat-face';

interface PawfectLogoMarkProps {
  size?: number;
}

/**
 * Logo Thương Hiệu Độc Quyền Pawfect Care:
 * Đệm chân trái tim Claymorphism 3D chuyển sắc Hồng Đào + 4 ngón đệm mũm mĩm + ngôi sao vàng ánh kim
 */
export function PawfectLogoMark({ size = 42 }: PawfectLogoMarkProps) {
  return (
    <View style={[styles.logoShadow, { width: size, height: size, borderRadius: size * 0.34 }]}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id="pawBg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#FFA99C" />
            <Stop offset="55%" stopColor="#FF8A7A" />
            <Stop offset="100%" stopColor="#F06857" />
          </LinearGradient>
          <LinearGradient id="padCream" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="100%" stopColor="#FFEAE5" />
          </LinearGradient>
        </Defs>

        {/* Huy hiệu Squircle Đất Sét Mềm */}
        <Rect x="2" y="2" width="60" height="60" rx="21" fill="url(#pawBg)" />
        <Rect
          x="4.5"
          y="4.5"
          width="55"
          height="55"
          rx="18.5"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.42"
          strokeWidth="2"
        />

        {/* 4 Đệm Ngón Chân Bầu Bĩnh */}
        <Ellipse cx="18" cy="24" rx="5.2" ry="6.8" transform="rotate(-18 18 24)" fill="url(#padCream)" />
        <Ellipse cx="27.5" cy="17.5" rx="5.2" ry="7" transform="rotate(-6 27.5 17.5)" fill="url(#padCream)" />
        <Ellipse cx="37.5" cy="17.5" rx="5.2" ry="7" transform="rotate(6 37.5 17.5)" fill="url(#padCream)" />
        <Ellipse cx="46.5" cy="24" rx="5.2" ry="6.8" transform="rotate(18 46.5 24)" fill="url(#padCream)" />

        {/* Đệm Chính Hình Trái Tim Lộn Ngược Đáng Yêu */}
        <Path
          d="M32 27.5C25.5 27.5 19.5 33.2 19.5 39.8C19.5 44.5 23.2 47.5 27.6 47.5C29.7 47.5 31.1 46.6 32 46.6C32.9 46.6 34.3 47.5 36.4 47.5C40.8 47.5 44.5 44.5 44.5 39.8C44.5 33.2 38.5 27.5 32 27.5Z"
          fill="url(#padCream)"
        />
        {/* Trái tim hồng nhỏ giữa lòng bàn chân */}
        <Path
          d="M32 42.2C32 42.2 27.2 39.1 27.2 36.1C27.2 34.5 28.5 33.4 30 33.4C31 33.4 31.7 34 32 34.6C32.3 34 33 33.4 34 33.4C35.5 33.4 36.8 34.5 36.8 36.1C36.8 39.1 32 42.2 32 42.2Z"
          fill="#FF7B6B"
        />
        {/* Ngôi sao lấp lánh góc trên */}
        <Path
          d="M51 11L52.3 13.7L55 15L52.3 16.3L51 19L49.7 16.3L47 15L49.7 13.7Z"
          fill="#FFC857"
        />
      </Svg>
    </View>
  );
}

interface PetVectorIconProps {
  name: PetIconName;
  size?: number;
  color?: string;
  secondaryColor?: string;
}

/**
 * Hệ thống 24 Biểu Tượng Vector Duotone Bo Tròn Thiết Kế Riêng Cho Pawfect Care
 * Thay thế 100% Emoji hệ thống thô kệch để đạt chuẩn UI/UX Pro Max
 */
export function PetVectorIcon({
  name,
  size = 24,
  color = PAWFECT_THEME.colors.textCocoa,
  secondaryColor = PAWFECT_THEME.colors.primaryPeachPaw,
}: PetVectorIconProps) {
  switch (name) {
    case 'paw-home':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M4 13.2L14 4.5L24 13.2V22.5C24 23.9 22.9 25 21.5 25H6.5C5.1 25 4 23.9 4 22.5V13.2Z"
            fill={secondaryColor}
            fillOpacity={0.22}
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx="14" cy="17.5" r="2.7" fill={secondaryColor} />
          <Circle cx="10.8" cy="13.8" r="1.3" fill={color} />
          <Circle cx="14" cy="12.6" r="1.3" fill={color} />
          <Circle cx="17.2" cy="13.8" r="1.3" fill={color} />
        </Svg>
      );

    case 'spa-scissors':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Circle cx="8.5" cy="20" r="3.5" fill={secondaryColor} fillOpacity={0.28} stroke={color} strokeWidth={2.1} />
          <Circle cx="19.5" cy="20" r="3.5" fill={secondaryColor} fillOpacity={0.28} stroke={color} strokeWidth={2.1} />
          <Path
            d="M11 17.5L21 5.5M17 17.5L7 5.5"
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Circle cx="21.5" cy="11" r="2.2" fill={secondaryColor} />
          <Circle cx="6.5" cy="11.5" r="1.4" fill={secondaryColor} />
        </Svg>
      );

    case 'vet-stethoscope':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M7 5V11C7 14.3 9.7 17 13 17C16.3 17 19 14.3 19 11V5"
            fill="none"
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Path
            d="M13 17V20.5C13 22.7 14.8 24.5 17 24.5C19.2 24.5 21 22.7 21 20.5V17.5"
            fill="none"
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Circle cx="21" cy="15.5" r="2.8" fill={secondaryColor} stroke={color} strokeWidth={1.9} />
          <Path d="M11.5 9.8H14.5M13 8.3V11.3" stroke={secondaryColor} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );

    case 'pet-bowl':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M7.5 13C7.5 10.5 10.4 8.5 14 8.5C17.6 8.5 20.5 10.5 20.5 13"
            fill={secondaryColor}
            fillOpacity={0.45}
            stroke={color}
            strokeWidth={2}
          />
          <Path
            d="M5.5 13.5H22.5L24.5 21.2C24.8 22.5 23.8 23.8 22.4 23.8H5.6C4.2 23.8 3.2 22.5 3.5 21.2L5.5 13.5Z"
            fill={secondaryColor}
            fillOpacity={0.24}
            stroke={color}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <Path d="M11 18.8H17" stroke={secondaryColor} strokeWidth={2.6} strokeLinecap="round" />
        </Svg>
      );

    case 'royal-crown':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M4.5 20.5L3.5 9.5L9.8 14L14 7L18.2 14L24.5 9.5L23.5 20.5H4.5Z"
            fill="#FFC857"
            fillOpacity={0.55}
            stroke={color}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
          <Rect x="4.5" y="21.5" width="19" height="2.8" rx="1.4" fill={secondaryColor} />
          <Circle cx="14" cy="15.5" r="1.7" fill={secondaryColor} />
        </Svg>
      );

    case 'pet-id-collar':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Ellipse
            cx="14"
            cy="10.5"
            rx="9.5"
            ry="4.8"
            fill={secondaryColor}
            fillOpacity={0.24}
            stroke={color}
            strokeWidth={2.2}
          />
          <Circle cx="14" cy="20.2" r="4.5" fill="#FFC857" stroke={color} strokeWidth={2} />
          <Circle cx="14" cy="20.2" r="1.4" fill={color} />
        </Svg>
      );

    case 'sos-shield':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M14 3.5L23 7.2V13.8C23 19.2 19.2 23.4 14 25C8.8 23.4 5 19.2 5 13.8V7.2L14 3.5Z"
            fill="#FF5C6C"
            fillOpacity={0.25}
            stroke="#FF5C6C"
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          <Path d="M14 10V18M10 14H18" stroke="#FF5C6C" strokeWidth={2.8} strokeLinecap="round" />
        </Svg>
      );

    case 'bone-coin':
    case 'treat-bone':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M8.5 11C7.1 11 6 9.9 6 8.5C6 7.1 7.1 6 8.5 6C9.7 6 10.7 6.8 11 7.9L17 10.5C17.3 9.4 18.3 8.5 19.5 8.5C20.9 8.5 22 9.6 22 11C22 12.2 21.1 13.2 20 13.5C21.1 13.8 22 14.8 22 16C22 17.4 20.9 18.5 19.5 18.5C18.3 18.5 17.3 17.7 17 16.6L11 14C10.7 15.1 9.7 16 8.5 16C7.1 16 6 14.9 6 13.5C6 12.3 6.9 11.3 8.5 11Z"
            fill="#FFC857"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      );

    case 'treat-salmon':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M5 17.5C6.5 10.5 13.5 7 21.5 8.5C23 13.5 19.5 20.5 11.5 21.5C8 21.8 5.5 20 5 17.5Z"
            fill="#FF8A7A"
            stroke={color}
            strokeWidth={2}
          />
          <Path d="M10 12.5C12.5 13.5 14.5 15.5 15.5 18.5" stroke="#FFFBF5" strokeWidth={2} strokeLinecap="round" />
          <Path d="M14.5 10.2C16.8 11.2 18.5 13 19.2 15.5" stroke="#FFFBF5" strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );

    case 'toy-yarn':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Circle cx="13" cy="14" r="8.5" fill="#B892FF" fillOpacity={0.45} stroke={color} strokeWidth={2.1} />
          <Path d="M7 10.5C11 10.5 16 14.5 18 19.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M8.5 18.5C12 15 15.5 11.5 19.5 9.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M19.5 19.5C22 21 23.5 23 25 22" fill="none" stroke={secondaryColor} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );

    case 'bell-chime':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M14 4.5C9.8 4.5 7 7.6 7 12V16.8L5 19.5H23L21 16.8V12C21 7.6 18.2 4.5 14 4.5Z"
            fill={secondaryColor}
            fillOpacity={0.28}
            stroke={color}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
          <Circle cx="14" cy="22.2" r="2.2" fill={secondaryColor} />
        </Svg>
      );

    case 'bath-tub':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Circle cx="9" cy="9.5" r="2.6" fill="#5EC2B7" fillOpacity={0.45} />
          <Circle cx="14" cy="8" r="3.2" fill="#5EC2B7" fillOpacity={0.35} />
          <Circle cx="19" cy="9.8" r="2.4" fill="#5EC2B7" fillOpacity={0.45} />
          <Path
            d="M4 13.5H24L22.2 20.5C21.8 22.1 20.4 23.2 18.8 23.2H9.2C7.6 23.2 6.2 22.1 5.8 20.5L4 13.5Z"
            fill="#E4F7F4"
            stroke={color}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
        </Svg>
      );

    case 'sponge-foam':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Rect x="5" y="9" width="18" height="11" rx="5.5" fill="#FFC857" stroke={color} strokeWidth={2} />
          <Circle cx="10" cy="13.5" r="1.2" fill={color} />
          <Circle cx="15" cy="16" r="1.4" fill={color} />
          <Circle cx="18.5" cy="12.8" r="1" fill={color} />
          <Circle cx="20.5" cy="6.8" r="2.2" fill="#5EC2B7" />
        </Svg>
      );

    case 'shower-rinse':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path d="M6 7C6 5 8 4 11 4H14C17 4 19 6 19 9H9" fill="#5EC2B7" fillOpacity={0.35} stroke={color} strokeWidth={2.1} strokeLinecap="round" />
          <Path d="M10 14V17M14 14V19M18 14V17M12 21V23M16 21V23" stroke="#5EC2B7" strokeWidth={2.3} strokeLinecap="round" />
        </Svg>
      );

    case 'hair-dryer':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M5 10.5C5 8 7 6.5 10 6.5L18.5 8V14L10 15.5C7 15.5 5 13.5 5 10.5Z"
            fill="#B892FF"
            fillOpacity={0.4}
            stroke={color}
            strokeWidth={2.1}
          />
          <Path d="M9.5 15.5L11.5 22.5H14.5L13 15.2" fill="none" stroke={color} strokeWidth={2.1} strokeLinejoin="round" />
          <Path d="M21.5 9.5H24.5M21.5 12.5H25" stroke={secondaryColor} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );

    case 'pink-ribbon':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M14 14L6 8.5V19.5L14 14ZM14 14L22 8.5V19.5L14 14Z"
            fill="#FF8A7A"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Circle cx="14" cy="14" r="2.8" fill="#FFEAE5" stroke={color} strokeWidth={1.9} />
        </Svg>
      );

    case 'vaccine-hero':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M14 3.8L22.5 7.4V14C22.5 19.1 18.8 23.2 14 24.6C9.2 23.2 5.5 19.1 5.5 14V7.4L14 3.8Z"
            fill="#5EC2B7"
            fillOpacity={0.35}
            stroke={color}
            strokeWidth={2.1}
          />
          <Path d="M10.5 14.3L13 16.8L18 11.5" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );

    case 'sound-duck':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Circle cx="11.5" cy="10" r="4.2" fill="#FFC857" stroke={color} strokeWidth={2} />
          <Path
            d="M8 14C6 15.2 5.5 18 6.8 20.2C8 22 10.5 22.8 14.5 22.8C19.5 22.8 22.5 20.2 22.5 16.8C22.5 14.8 20.5 14 18.5 14.8C16.5 15.5 14 14.8 13 13.8"
            fill="#FFC857"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Path d="M7.2 10L4.5 11L7.3 12" fill="#FF8A7A" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Circle cx="11" cy="9.4" r="1" fill={color} />
        </Svg>
      );

    case 'gyro-tilt':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Rect x="8" y="4.5" width="12" height="19" rx="3.2" fill={secondaryColor} fillOpacity={0.22} stroke={color} strokeWidth={2} />
          <Ellipse cx="14" cy="14" rx="11" ry="4.5" fill="none" stroke={secondaryColor} strokeWidth={1.9} strokeDasharray="3 2" />
        </Svg>
      );

    case 'hand-pat':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M9 14V8.5C9 7.7 9.7 7 10.5 7C11.3 7 12 7.7 12 8.5V12.5M12 12V6.8C12 6 12.7 5.3 13.5 5.3C14.3 5.3 15 6 15 6.8V12M15 12V7.8C15 7 15.7 6.3 16.5 6.3C17.3 6.3 18 7 18 7.8V13.5L19.8 12.5C20.6 12.1 21.5 12.5 21.8 13.3C22.5 15.5 20.8 21.5 15.5 22.5H12.5C9.5 22.5 7.5 19.8 7.5 16.5V12C7.5 11.2 8.2 10.5 9 10.5"
            fill={secondaryColor}
            fillOpacity={0.25}
            stroke={color}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );

    case 'star-medal':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Circle cx="14" cy="12" r="7.5" fill="#FFC857" fillOpacity={0.5} stroke={color} strokeWidth={2} />
          <Path d="M10.5 18.8L8.5 24.5L14 22L19.5 24.5L17.5 18.8" fill={secondaryColor} stroke={color} strokeWidth={1.9} strokeLinejoin="round" />
          <Circle cx="14" cy="12" r="2.6" fill={secondaryColor} />
        </Svg>
      );

    case 'dog-face':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Ellipse cx="6.2" cy="14.5" rx="3.2" ry="5.5" fill="#E6B996" stroke={color} strokeWidth={1.9} />
          <Ellipse cx="21.8" cy="14.5" rx="3.2" ry="5.5" fill="#E6B996" stroke={color} strokeWidth={1.9} />
          <Circle cx="14" cy="14" r="7.8" fill="#F7DEC8" stroke={color} strokeWidth={2} />
          <Circle cx="11.2" cy="12.8" r="1.3" fill={color} />
          <Circle cx="16.8" cy="12.8" r="1.3" fill={color} />
          <Ellipse cx="14" cy="15.5" rx="1.8" ry="1.3" fill={color} />
          <Circle cx="9.2" cy="15.5" r="1.4" fill="#FF8A7A" fillOpacity={0.55} />
          <Circle cx="18.8" cy="15.5" r="1.4" fill="#FF8A7A" fillOpacity={0.55} />
        </Svg>
      );

    case 'cat-face':
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M6.5 12L5.5 5.5L11.5 8.5C12.3 8.3 13.1 8.2 14 8.2C14.9 8.2 15.7 8.3 16.5 8.5L22.5 5.5L21.5 12C22.3 13.3 22.8 14.8 22.8 16.4C22.8 20.8 18.9 23.5 14 23.5C9.1 23.5 5.2 20.8 5.2 16.4C5.2 14.8 5.7 13.3 6.5 12Z"
            fill="#E8ECF2"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Circle cx="10.8" cy="15.2" r="1.4" fill={color} />
          <Circle cx="17.2" cy="15.2" r="1.4" fill={color} />
          <Path d="M13 17.5L14 18.6L15 17.5Z" fill="#FF8A7A" />
          <Circle cx="8.8" cy="17.5" r="1.4" fill="#FF8A7A" fillOpacity={0.55} />
          <Circle cx="19.2" cy="17.5" r="1.4" fill="#FF8A7A" fillOpacity={0.55} />
        </Svg>
      );
  }
}

const styles = StyleSheet.create({
  logoShadow: {
    shadowColor: '#F06857',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
});
