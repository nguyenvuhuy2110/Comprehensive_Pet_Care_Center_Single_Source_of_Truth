import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { PAWFECT_THEME, PetCardDto, PetSpecies } from '@pawfect/shared';
import { PetVectorIcon } from './PetBrandIcons';

interface PetBubbleSwitcherProps {
  pets: PetCardDto[];
  selectedPetId: string;
  onSelect: (petId: string) => void;
}

/**
 * Thanh chuyển đổi nhanh "Bé đang chọn" chuẩn Claymorphism + Biểu tượng Vector Thú cưng độc quyền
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
        const hasCrown =
          (pet.equippedFrameCode || '').includes('CROWN') ||
          pet.unlockedBadges.some((b) => b.code.includes('CROWN'));

        return (
          <Pressable
            key={pet.id}
            onPress={() => {
              void Haptics.selectionAsync();
              onSelect(pet.id);
            }}
          >
            <LinearGradient
              colors={active ? ['#FFE6DF', '#FFF4EE'] : ['#FFFFFF', '#FFFCF8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.bubble, active ? styles.bubbleActive : undefined]}
            >
              <View style={[styles.avatarCircle, active ? styles.avatarActive : undefined]}>
                <PetVectorIcon
                  name={pet.species === PetSpecies.CAT ? 'cat-face' : 'dog-face'}
                  size={24}
                  color={PAWFECT_THEME.colors.textCocoa}
                  secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
                />
                {hasCrown && (
                  <View style={styles.crownCorner}>
                    <PetVectorIcon name="royal-crown" size={13} />
                  </View>
                )}
              </View>
              <View>
                <Text style={[styles.petName, active ? styles.petNameActive : undefined]}>
                  {pet.name}
                </Text>
                <Text style={styles.petWeight}>
                  {pet.breed} • {pet.weightKg} kg
                </Text>
              </View>
            </LinearGradient>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 10,
    paddingVertical: 3,
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 99,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#F3E5D8',
    shadowColor: '#C99A82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  bubbleActive: {
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF4E8',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarActive: {
    backgroundColor: '#FFFFFF',
  },
  crownCorner: {
    position: 'absolute',
    top: -4,
    right: -4,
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
