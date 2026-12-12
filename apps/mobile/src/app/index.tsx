import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  HealthCheckResponse,
  PAWFECT_THEME,
  SPA_STAGE_TIMELINE,
} from '@pawfect/shared';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { InteractiveMascotHeader } from '@/components/pawfect/InteractiveMascotHeader';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';

export default function MobileHomeShell() {
  const [loadingHealth, setLoadingHealth] = useState(false);
  const [healthInfo, setHealthInfo] = useState<string | null>(null);
  const [activeSpaStep, setActiveSpaStep] = useState(1);

  const pingApi = async () => {
    setLoadingHealth(true);
    try {
      const response = await fetch('http://localhost:4000/api/health');
      const data = (await response.json()) as HealthCheckResponse;
      setHealthInfo(`Kết nối thành công: ${data.service} (${data.mascotMood})`);
    } catch {
      setHealthInfo(
        'Đang ở chế độ xem trước UI (Hãy bật npm run dev:api để kết nối máy chủ :4000)',
      );
    } finally {
      setLoadingHealth(false);
    }
  };

  const currentStage = SPA_STAGE_TIMELINE[activeSpaStep];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <InteractiveMascotHeader selectedPetName="Mochi" />

        {/* Widget Live Spa Tracker 5 Bước Dấu Chân */}
        <ChubbyCard>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>🫧 Tiến trình Spa của bé Mochi</Text>
            <Text style={styles.mintPill}>Bước {currentStage.stepIndex}/5</Text>
          </View>

          <View style={styles.pawStepsRow}>
            {SPA_STAGE_TIMELINE.map((step, idx) => {
              const active = idx <= activeSpaStep;
              return (
                <View
                  key={step.stage}
                  style={[styles.pawCircle, active ? styles.pawCircleActive : undefined]}
                >
                  <Text style={styles.stepEmoji}>
                    {idx === activeSpaStep ? step.emoji : '🐾'}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.stageCaptionBox}>
            <Text style={styles.stageTitle}>
              {currentStage.emoji} {currentStage.titleVi}
            </Text>
            <Text style={styles.stageSubtitle}>{currentStage.cuteSubtitleVi}</Text>
          </View>

          <JellyPawButton
            emoji="✨"
            label="Chuyển thử sang bước Spa tiếp theo"
            onPress={() =>
              setActiveSpaStep((prev) => (prev + 1) % SPA_STAGE_TIMELINE.length)
            }
          />
        </ChubbyCard>

        {/* Kiểm tra kết nối Backend API & Loading Dấu Chân */}
        <ChubbyCard>
          <Text style={styles.sectionTitle}>🩺 Kết nối Hệ thống Trung tâm</Text>
          <Text style={styles.bodyText}>
            Đợt 1 (v0.1.0) đã sẵn sàng với bộ màu Pawfect Pastel, 34 bảng dữ liệu và hoạt ảnh
            60fps.
          </Text>

          {loadingHealth ? (
            <PawWalkLoader label="Bốn dấu chân đang chạy đi hỏi thăm máy chủ..." />
          ) : (
            <JellyPawButton
              variant="mint"
              emoji="🐾"
              label="Kiểm tra kết nối API (/api/health)"
              onPress={pingApi}
              style={{ marginTop: 12 }}
            />
          )}

          {healthInfo && !loadingHealth && (
            <View style={styles.healthBanner}>
              <Text style={styles.healthText}>{healthInfo}</Text>
            </View>
          )}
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
  scrollContent: {
    padding: 18,
    gap: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  mintPill: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    color: PAWFECT_THEME.colors.secondaryMintDark,
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  pawStepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pawCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  pawCircleActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  stepEmoji: {
    fontSize: 20,
  },
  stageCaptionBox: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    gap: 4,
  },
  stageTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  stageSubtitle: {
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 19,
  },
  bodyText: {
    marginTop: 6,
    fontSize: 13,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 20,
  },
  healthBanner: {
    marginTop: 12,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    borderRadius: 14,
    padding: 10,
  },
  healthText: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
