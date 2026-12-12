import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text } from 'react-native';
import { PAWFECT_THEME } from '@pawfect/shared';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { PetSoundboardPanel } from '@/components/pawfect/PetSoundboardPanel';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function PetSoundboardTab() {
  const { selectedPet } = usePawfectMobile();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageTitle}>🦆 Góc Âm Thanh Gọi {selectedPet.name} & Đi Xe</Text>
        <Text style={styles.subtitle}>
          Tiện ích nhỏ đáng yêu giúp Ba Mẹ gọi {selectedPet.name} nhìn vào camera chụp ảnh đẹp hoặc
          thư giãn êm ái trên đường ngồi taxi/xe hơi tới Pawfect Care!
        </Text>

        <ChubbyCard>
          <PetSoundboardPanel />
        </ChubbyCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
  },
  content: {
    padding: 18,
    paddingBottom: 112,
    gap: 14,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subtitle: {
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 20,
  },
});
