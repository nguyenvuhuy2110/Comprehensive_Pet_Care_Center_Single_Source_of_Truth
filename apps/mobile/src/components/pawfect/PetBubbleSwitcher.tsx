import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { PetCardDto, PetSpecies } from '@pawfect/shared';
import { QIAOMU_TOKENS, TactilePressable } from './AnimateUiPrimitives';
import { PetVectorIcon } from './PetBrandIcons';

interface PetBubbleSwitcherProps {
  pets: PetCardDto[];
  selectedPetId: string;
  onSelect: (petId: string) => void;
}

/**
 * Thanh chuyển thú cưng Pixar 3D Portrait Pill (Qiaomu UI + Animate UI Tactile Spring)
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
        const portraitSource =
          pet.species === PetSpecies.CAT
            ? require('../../../assets/bo-pixar-happy.png')
            : require('../../../assets/mochi-pixar-happy.png');

        return (
          <TactilePressable
            key={pet.id}
            haptic="selection"
            scaleTo={0.94}
            onPress={() => onSelect(pet.id)}
          >
            <View style={[styles.pillCard, active ? styles.pillCardActive : null]}>
              <View style={[styles.avatarRing, active ? styles.avatarRingActive : null]}>
                <Image
                  source={portraitSource}
                  style={styles.avatarImg}
                  contentFit="cover"
                />
                {hasCrown && (
                  <View style={styles.crownCorner}>
                    <PetVectorIcon name="royal-crown" size={13} />
                  </View>
                )}
              </View>
              <View>
                <Text style={[styles.petName, active ? styles.petNameActive : null]}>
                  {pet.name}
                </Text>
                <Text style={styles.petMeta}>
                  {pet.breed} • {pet.weightKg} kg
                </Text>
              </View>
            </View>
          </TactilePressable>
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
  pillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 99,
    paddingVertical: 6,
    paddingLeft: 7,
    paddingRight: 15,
    borderWidth: 1.5,
    borderColor: '#EFE4D8',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  pillCardActive: {
    backgroundColor: '#FFF3EE',
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  avatarRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FAF1E6',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  avatarRingActive: {
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  avatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  crownCorner: {
    position: 'absolute',
    top: -4,
    right: -3,
    backgroundColor: '#FFF9E6',
    borderRadius: 8,
    padding: 1,
  },
  petName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  petNameActive: {
    color: '#E65F4B',
  },
  petMeta: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
});
