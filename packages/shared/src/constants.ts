import { SpaStage } from './enums';

export const BUSINESS_RULES = {
  FREE_CANCEL_HOURS_BEFORE: 2,
  PICKUP_CROSS_SELL_DISCOUNT_PERCENT: 5,
  SMART_PANTRY_ALERT_DAYS_LEFT: 4,
  PAW_COINS_PER_10K_VND: 1,
  SOCIAL_SHARE_BONUS_COINS: 15,
  ONTIME_VACCINE_BONUS_COINS: 30,
} as const;

export interface SpaStageMeta {
  stage: SpaStage;
  stepIndex: number;
  titleVi: string;
  cuteSubtitleVi: string;
  animationEffect: 'paw_wave' | 'mint_bubbles' | 'warm_wind' | 'scissors_snip' | 'sparkle_stars';
  emoji: string;
}

export const SPA_STAGE_TIMELINE: SpaStageMeta[] = [
  {
    stage: SpaStage.CHECKED_IN,
    stepIndex: 1,
    titleVi: 'Đã đón bé & Kiểm tra 30s',
    cuteSubtitleVi: 'Bé đã làm quen với cô Groomer và kiểm tra da lông an toàn!',
    animationEffect: 'paw_wave',
    emoji: '🐾',
  },
  {
    stage: SpaStage.BATHING,
    stepIndex: 2,
    titleVi: 'Đang tắm bọt thảo dược',
    cuteSubtitleVi: 'Bong bóng xà phòng thơm mát, massage gãi cằm cực phê~',
    animationEffect: 'mint_bubbles',
    emoji: '🫧',
  },
  {
    stage: SpaStage.DRYING_BRUSHING,
    stepIndex: 3,
    titleVi: 'Đang sấy ấm & Chải bung lông',
    cuteSubtitleVi: 'Lông bé đang được sấy bông xù như cục bông gòn!',
    animationEffect: 'warm_wind',
    emoji: '💨',
  },
  {
    stage: SpaStage.STYLING_TRIMMING,
    stepIndex: 4,
    titleVi: 'Đang cắt tỉa tạo kiểu xinh',
    cuteSubtitleVi: 'Tỉa gọn từng ngón chân và tạo form mặt tròn đáng yêu!',
    animationEffect: 'scissors_snip',
    emoji: '✂️',
  },
  {
    stage: SpaStage.READY_SPARKLE,
    stepIndex: 5,
    titleVi: 'Thơm phức lấp lánh — Chờ ba mẹ đón!',
    cuteSubtitleVi: 'Bé đã xịt dưỡng thơm tho và nhận Phiếu Bé Ngoan hôm nay!',
    animationEffect: 'sparkle_stars',
    emoji: '✨',
  },
];

export const PET_SOUNDBOARD_PRESETS = [
  {
    id: 'rubber_duck',
    labelVi: 'Vịt cao su chít chít',
    purposeVi: 'Thu hút cún nhìn thẳng vào camera chụp ảnh Pet ID',
    emoji: '🦆',
    frequencyHz: 1850,
  },
  {
    id: 'kibble_shake',
    labelVi: 'Tiếng lắc hộp hạt giòn',
    purposeVi: 'Gọi bé chạy lại ngay lập tức',
    emoji: '🥣',
    frequencyHz: 920,
  },
  {
    id: 'kitten_meow',
    labelVi: 'Mèo con kêu meo meo',
    purposeVi: 'Thu hút sự tò mò vểnh tai của cả mèo và cún',
    emoji: '🐱',
    frequencyHz: 1320,
  },
  {
    id: 'calm_car_ride',
    labelVi: 'Nhạc êm dịu đi xe tới tiệm',
    purposeVi: 'Giúp bé giảm lo âu khi ngồi taxi/ô tô đến phòng khám',
    emoji: '🎵',
    frequencyHz: 432,
  },
] as const;

export const DEFAULT_AVATAR_BADGES = [
  {
    code: 'BRAVE_VACCINE_HERO',
    nameVi: 'Dũng Sĩ Tiêm Phòng Không Khóc',
    emoji: '🛡️',
    unlockRuleVi: 'Hoàn thành mũi tiêm phòng đúng lịch hẹn',
  },
  {
    code: 'PINK_RIBBON_SPA',
    nameVi: 'Nơ Hồng Thơm Phức',
    emoji: '🎀',
    unlockRuleVi: 'Nhận đủ 3 Phiếu Bé Ngoan 5 sao khi đi Spa',
  },
  {
    code: 'ROYAL_BOSS_CROWN',
    nameVi: 'Vương Miện Boss VIP',
    emoji: '👑',
    unlockRuleVi: 'Sở hữu Sổ tắm Combo hoặc đạt hạng Vàng trở lên',
  },
] as const;
