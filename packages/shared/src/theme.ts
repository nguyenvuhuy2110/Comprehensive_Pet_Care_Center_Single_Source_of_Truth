/**
 * Hệ thống Thiết kế Giao diện Thú cưng: "Pawfect Pastel & Warm Cream"
 * Dùng chung xuyên suốt cho cả Mobile App (Expo) và Web Portal (Next.js Tailwind)
 */
export const PAWFECT_THEME = {
  colors: {
    // Nền Kem Sữa Yến Mạch ấm áp (thay nền trắng/xám lạnh)
    backgroundCream: '#FFFBF5',
    backgroundSoftApricot: '#FFF4E6',
    surfaceCard: '#FFFFFF',
    borderBiscuit: '#F3E5D8',

    // Chữ Nâu Cacao Lông Cún dịu mắt (thay màu đen cứng)
    textCocoa: '#4A3728',
    textLatte: '#8C7362',
    textMutedSand: '#B59E8D',

    // Hồng Đào Đệm Chân Mèo — Nút bấm chính, Đặt lịch Spa & Dấu chân
    primaryPeachPaw: '#FF8A7A',
    primaryPeachHover: '#F26B5B',
    primaryPeachSoft: '#FFEAE5',

    // Xanh Bạc Hà Bọt Tắm & Thú Y Dịu — Khám bệnh, Sổ tiêm, Nhãn Bác sĩ khuyên dùng
    secondaryMintBubble: '#5EC2B7',
    secondaryMintDark: '#3BA398',
    secondaryMintSoft: '#E4F7F4',

    // Vàng Bánh Quy Xương Thưởng — Paw Coins, Happy Hour, Sao đánh giá
    accentButterBiscuit: '#FFC857',
    accentButterDark: '#E0A224',
    accentButterSoft: '#FFF5D6',

    // Tím Phấn Nước Hoa Spa — Lookbook mẫu lông, Sổ tắm Combo, Hộp quà sinh nhật
    accentLavenderCollar: '#B892FF',
    accentLavenderSoft: '#F3ECFF',

    // Đỏ Dâu Mũi Cún — Nút Cấp cứu SOS & Cảnh báo Dị ứng thức ăn
    dangerBerryNose: '#FF5C6C',
    dangerBerrySoft: '#FFE5E8',
  },

  radii: {
    sm: 12,
    input: 16,
    card: 24,
    heroCard: 32,
    pill: 9999,
  },

  shadows: {
    warmCard: '0 10px 28px -6px rgba(74, 55, 40, 0.07)',
    peachGlow: '0 8px 20px -4px rgba(255, 138, 122, 0.35)',
    mintGlow: '0 8px 20px -4px rgba(94, 194, 183, 0.30)',
  },

  typography: {
    headingFont: 'Nunito',
    accentFont: 'Quicksand',
    bodyFont: 'Plus Jakarta Sans',
  },

  /**
   * Thông số vật lý lò xo 60fps dùng chung cho Reanimated 3 & Framer Motion
   */
  motion: {
    jellyPawSpring: {
      damping: 12,
      stiffness: 260,
      mass: 0.7,
      pressScale: 0.94,
    },
    stampSlamSpring: {
      damping: 10,
      stiffness: 320,
      mass: 0.8,
      initialScale: 2.2,
    },
    cardFlipDurationMs: 480,
    pawWalkStepIntervalMs: 220,
    mascotSleepStartHour: 21,
    mascotWakeHour: 6,
  },
} as const;

export type PawfectTheme = typeof PAWFECT_THEME;
