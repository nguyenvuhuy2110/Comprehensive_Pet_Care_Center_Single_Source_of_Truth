import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  PAWFECT_THEME,
  REVIEW_QUICK_PRAISE_TAGS,
  ReviewableAppointmentDto,
  UserRole,
} from '@pawfect/shared';
import { ChubbyCard } from './ChubbyCard';
import { JellyPawButton } from './JellyPawButton';

interface ServiceStarReviewCardProps {
  appointment: ReviewableAppointmentDto;
  onSubmitReview: (params: {
    appointmentId: string;
    rating: number;
    comment: string;
    quickTags: string[];
  }) => Promise<{ message: string; bonusCoins: number }>;
}

export function ServiceStarReviewCard({
  appointment,
  onSubmitReview,
}: ServiceStarReviewCardProps) {
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([REVIEW_QUICK_PRAISE_TAGS[0]]);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isVet = appointment.staffRole === UserRole.VET;

  function toggleQuickTag(tag: string) {
    Haptics.selectionAsync().catch(() => undefined);
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  async function handleSend() {
    setSubmitting(true);
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      const res = await onSubmitReview({
        appointmentId: appointment.appointmentId,
        rating,
        comment,
        quickTags: selectedTags,
      });
      setToastMsg(res.message);
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Không thể gửi đánh giá lúc này.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ChubbyCard>
      <View style={styles.headerRow}>
        <View style={[styles.roleIconBox, isVet ? styles.vetBg : styles.groomerBg]}>
          <Text style={{ fontSize: 22 }}>{isVet ? '🩺' : '✂️'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.serviceTitle}>{appointment.serviceName}</Text>
          <Text style={styles.staffMeta}>
            {appointment.staffName} ({appointment.staffTitle})
          </Text>
          <Text style={styles.petMeta}>
            🐾 Bé {appointment.petName} • 📍 {appointment.branchName}
          </Text>
        </View>
      </View>

      {appointment.existingReview ? (
        <View style={styles.reviewedBox}>
          <View style={styles.reviewedTopRow}>
            <Text style={styles.reviewedBadge}>
              ✓ Đã đánh giá {'⭐'.repeat(appointment.existingReview.rating)} (
              {appointment.existingReview.rating}/5)
            </Text>
            <Text style={styles.reviewedDate}>
              {new Date(appointment.existingReview.createdAt).toLocaleDateString('vi-VN')}
            </Text>
          </View>
          {appointment.existingReview.comment ? (
            <Text style={styles.reviewedComment}>{appointment.existingReview.comment}</Text>
          ) : null}
          {toastMsg ? <Text style={styles.rewardText}>{toastMsg}</Text> : null}
        </View>
      ) : (
        <View style={styles.formWrap}>
          {/* Chọn 1..5 Sao */}
          <Text style={styles.promptLabel}>
            Chấm điểm hài lòng cho {isVet ? 'Bác sĩ' : 'Chuyên viên Spa'}:
          </Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= rating;
              return (
                <Pressable
                  key={star}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
                    setRating(star);
                  }}
                  style={[styles.starButton, active ? styles.starButtonActive : undefined]}
                >
                  <Text style={styles.starEmoji}>{active ? '⭐' : '☆'}</Text>
                </Pressable>
              );
            })}
            <Text style={styles.ratingHint}>
              {rating === 5
                ? 'Tuyệt vời 10 điểm!'
                : rating === 4
                  ? 'Rất hài lòng'
                  : rating === 3
                    ? 'Tạm ổn'
                    : 'Cần góp ý thêm'}
            </Text>
          </View>

          {/* Tag khen nhanh */}
          <View style={styles.tagsWrap}>
            {REVIEW_QUICK_PRAISE_TAGS.map((tag) => {
              const chosen = selectedTags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => toggleQuickTag(tag)}
                  style={[styles.tagChip, chosen ? styles.tagChipChosen : undefined]}
                >
                  <Text style={[styles.tagChipText, chosen ? styles.tagChipTextChosen : undefined]}>
                    {tag}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Ô nhập nhận xét */}
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder={`Viết đôi lời nhắn gửi tới ${appointment.staffName}...`}
            placeholderTextColor={PAWFECT_THEME.colors.textMutedSand}
            multiline
            style={styles.commentInput}
          />

          <JellyPawButton
            emoji="🌟"
            label={
              submitting
                ? 'Đang gửi đánh giá...'
                : 'Gửi Đánh Giá & Nhận +5 Paw Coins 🦴'
            }
            onPress={handleSend}
          />
        </View>
      )}
    </ChubbyCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  roleIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groomerBg: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
  },
  vetBg: {
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  staffMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.primaryPeachHover,
    marginTop: 2,
  },
  petMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 1,
  },
  formWrap: {
    marginTop: 12,
    gap: 10,
  },
  promptLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  starButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starButtonActive: {
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    borderColor: PAWFECT_THEME.colors.accentButterBiscuit,
  },
  starEmoji: {
    fontSize: 19,
  },
  ratingHint: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: PAWFECT_THEME.radii.pill,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  tagChipChosen: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  tagChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
  },
  tagChipTextChosen: {
    color: PAWFECT_THEME.colors.primaryPeachHover,
    fontWeight: '800',
  },
  commentInput: {
    minHeight: 64,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12.5,
    color: PAWFECT_THEME.colors.textCocoa,
    textAlignVertical: 'top',
  },
  reviewedBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintSoft,
    gap: 6,
  },
  reviewedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewedBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
  reviewedDate: {
    fontSize: 11,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
  },
  reviewedComment: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textCocoa,
    fontWeight: '600',
  },
  rewardText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
