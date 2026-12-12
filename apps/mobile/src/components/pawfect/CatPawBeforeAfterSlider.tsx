import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME, PetSpecies } from '@pawfect/shared';

interface CatPawBeforeAfterSliderProps {
  petName: string;
  species: PetSpecies;
  styleName?: string | null;
}

/**
 * Thanh Kéo Trượt Bàn Chân Mèo So Sánh Ảnh Before / After Dán Khung Sticker Thương Hiệu
 */
export function CatPawBeforeAfterSlider({
  petName,
  species,
  styleName,
}: CatPawBeforeAfterSliderProps) {
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const petEmoji = species === PetSpecies.CAT ? '🐱' : '🐶';

  const presets = [15, 35, 50, 70, 90];

  return (
    <View style={styles.frame}>
      <View style={styles.brandStickerTop}>
        <Text style={styles.brandStickerText}>🐾 PAWFECT CARE SPA • MÀN LỘT XÁC CỦA {petName.toUpperCase()}</Text>
      </View>

      <View style={styles.comparisonViewport}>
        {/* Lớp Nền Phải: AFTER (Thơm phức, gọn gàng, đeo nơ) */}
        <View style={styles.afterLayer}>
          <Text style={styles.bigVisual}>{petEmoji}🎀✨</Text>
          <Text style={styles.afterTag}>AFTER • {styleName || 'Bông Xù Thơm Phức'}</Text>
        </View>

        {/* Lớp Phủ Trái: BEFORE (Lông xù rối trước khi tắm) cắt theo splitPercent */}
        <View style={[styles.beforeLayer, { width: `${splitPercent}%` }]}>
          <Text style={styles.bigVisual}>{petEmoji}🧶🍂</Text>
          <Text style={styles.beforeTag}>BEFORE • Lông Xù</Text>
        </View>

        {/* Thanh chia & Nút kéo Bàn Chân Mèo */}
        <View style={[styles.dividerLine, { left: `${splitPercent}%` }]}>
          <View style={styles.catPawHandle}>
            <Text style={{ fontSize: 16 }}>🐾</Text>
          </View>
        </View>
      </View>

      {/* Thanh điều chỉnh vị trí Bàn Chân Mèo mượt mà trên cả cảm ứng & web */}
      <View style={styles.sliderTrackRow}>
        <Text style={styles.trackHint}>Trước tắm</Text>
        <View style={styles.stepsBar}>
          {presets.map((pct) => {
            const active = splitPercent === pct;
            return (
              <Pressable
                key={pct}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setSplitPercent(pct);
                }}
                style={[styles.stepDot, active ? styles.stepDotActive : undefined]}
              >
                <Text style={{ fontSize: active ? 13 : 10 }}>{active ? '🐾' : '•'}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.trackHint}>Sau tỉa xinh</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 22,
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  brandStickerTop: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    paddingVertical: 7,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  brandStickerText: {
    fontSize: 11,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  comparisonViewport: {
    height: 150,
    position: 'relative',
    justifyContent: 'center',
  },
  afterLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  beforeLayer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#F5ECE2',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bigVisual: {
    fontSize: 38,
  },
  beforeTag: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  afterTag: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dividerLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catPawHandle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
  },
  stepsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  trackHint: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
  },
});
