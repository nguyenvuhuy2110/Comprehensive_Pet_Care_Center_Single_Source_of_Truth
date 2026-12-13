import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  QIAOMU_TOKENS,
  QiaomuSubScreenHeader,
} from '@/components/pawfect/AnimateUiPrimitives';
import { PetSoundboardPanel } from '@/components/pawfect/PetSoundboardPanel';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function PetSoundboardTab() {
  const router = useRouter();
  const { selectedPet } = usePawfectMobile();

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <QiaomuSubScreenHeader
          eyebrow="TIỆN ÍCH GỌI BOSS & ĐI XE"
          title={`Âm Thanh Cho ${selectedPet.name}`}
          onBack={() => router.push('/(tabs)/pets')}
        />
        <Text style={styles.subtitle}>
          Phát tần số âm thanh giúp {selectedPet.name} vểnh tai nhìn thẳng camera chụp ảnh đẹp hoặc
          thư giãn êm ái trên đường ngồi xe tới Pawfect Care.
        </Text>

        <View style={styles.cleanCard}>
          <PetSoundboardPanel />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: QIAOMU_TOKENS.palette.canvasWarm,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 118,
    gap: 13,
  },
  subtitle: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    lineHeight: 19,
  },
  cleanCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
});
