import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME, PetCardDto, PetSpecies } from '@pawfect/shared';

interface PetBubbleSwitcherProps {
  pets: PetCardDto[];
  selectedPetId: string;
  onSelect: (petId: string) => void;
}

/**
 * Thanh chuyển đổi nhanh "Bé đang chọn" dạng bong bóng Avatar tròn có tai mèo/cún ở đầu Trang chủ
 */
export function PetBubbleSwitcher({
  pets,
  selectedPetId,
  onSelect,
}: PetBubbleSwitcherProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {pets.map((pet) => {
        const active = pet.id === selectedPetId;
        const speciesEmoji = pet.species === PetSpecies.CAT ? '🐱' : '🐶';
        const frameEmoji = pet.unlockedBadges[0]?.iconEmoji || '';

        return (
          <Pressable
            key={pet.id}
            onPress={() => {
              void Haptics.selectionAsync();
              onSelect(pet.id);
            }}
            style={[styles.bubble, active ? styles.bubbleActive : undefined]}
          >
            <View style={[styles.avatarCircle, active ? styles.avatarActive : undefined]}>
              <Text style={styles.emojiText}>
                {speciesEmoji}
                {frameEmoji}
              </Text>
            </View>
            <View>
              <Text style={[styles.petName, active ? styles.petNameActive : undefined]}>
                {pet.name}
              </Text>
              <Text style={styles.petWeight}>{pet.weightKg} kg</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 10,
    paddingVertical: 2,
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PAWFECT_THEME.colors.surfaceCard,
    borderRadius: PAWFECT_THEME.radii.pill,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  bubbleActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PAWFECT_THEME.colors.backgroundSoftApricot,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarActive: {
    backgroundColor: '#FFFFFF',
  },
  emojiText: {
    fontSize: 17,
  },
  petName: {
    fontSize: 14,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  petNameActive: {
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  petWeight: {
    fontSize: 11,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
  },
});
