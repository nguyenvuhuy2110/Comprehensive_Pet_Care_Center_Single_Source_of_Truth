import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BUSINESS_RULES, PAWFECT_THEME, SpaReportCardDto } from '@pawfect/shared';
import { JellyPawButton } from './JellyPawButton';

interface SpaReportCardViewProps {
  petName: string;
  reportCard: SpaReportCardDto;
  onShareEarnCoins: () => void;
}

/**
 * Thiệp "Phiếu Bé Ngoan Đi Spa" đóng dấu bông hoa hồng 🌸 — Vũ khí Viral Marketing 0đ
 */
export function SpaReportCardView({
  petName,
  reportCard,
  onShareEarnCoins,
}: SpaReportCardViewProps) {
  return (
    <View style={styles.certificate}>
      <View style={styles.ribbonHeader}>
        <Text style={styles.ribbonTitle}>🌸 PHIẾU BÉ NGOAN ĐI SPA • PAWFECT CARE 🌸</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.stampRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.babyName}>Trao tặng bé ngoan: {petName}</Text>
            <Text style={styles.scentLine}>✨ Mùi hương hôm nay: {reportCard.scentUsed}</Text>
          </View>
          <View style={styles.roseSeal}>
            <Text style={{ fontSize: 28 }}>🌺</Text>
            <Text style={styles.sealText}>BÉ NGOAN</Text>
          </View>
        </View>

        <View style={styles.scoresGrid}>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>🛁 Hợp tác tắm bọt</Text>
            <Text style={styles.starsText}>{'⭐'.repeat(reportCard.bathCooperationStars)}</Text>
          </View>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>💨 Dũng cảm máy sấy</Text>
            <Text style={styles.starsText}>{'⭐'.repeat(reportCard.dryerBraveryStars)}</Text>
          </View>
        </View>

        <View style={styles.noteQuote}>
          <Text style={styles.noteLabel}>💌 Lời nhắn từ cô Master Groomer:</Text>
          <Text style={styles.noteContent}>&ldquo;{reportCard.groomerSweetNote}&rdquo;</Text>
        </View>

        <JellyPawButton
          emoji="📲"
          label={
            reportCard.sharedAt
              ? 'Đã khoe Phiếu Bé Ngoan (+15 Xu đã vào ví!)'
              : `Khoe Phiếu Bé Ngoan lên Story (+${BUSINESS_RULES.SOCIAL_SHARE_BONUS_COINS} Paw Coins)`
          }
          onPress={onShareEarnCoins}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  certificate: {
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#FFB3C1',
    backgroundColor: '#FFF9FA',
    overflow: 'hidden',
  },
  ribbonHeader: {
    backgroundColor: '#FFE0E6',
    paddingVertical: 10,
    alignItems: 'center',
  },
  ribbonTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#D64560',
  },
  body: {
    padding: 16,
    gap: 12,
  },
  stampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  babyName: {
    fontSize: 18,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  scentLine: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  roseSeal: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#FF6B8B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#D64560',
  },
  scoresGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  scoreBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
    marginBottom: 4,
  },
  starsText: {
    fontSize: 13,
  },
  noteQuote: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFD6DF',
  },
  noteLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
    marginBottom: 3,
  },
  noteContent: {
    fontSize: 13,
    fontStyle: 'italic',
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
    lineHeight: 19,
  },
});
