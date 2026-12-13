import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  NOTIFICATION_CATEGORIES_CATALOG,
  NotificationCenterCategory,
  PAWFECT_THEME,
} from '@pawfect/shared';
import {
  AnimatedSegmentedTabs,
  QIAOMU_TOKENS,
  QiaomuSubScreenHeader,
  StaggerReveal,
} from '@/components/pawfect/AnimateUiPrimitives';
import { PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { ServiceStarReviewCard } from '@/components/pawfect/ServiceStarReviewCard';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function NotificationsAndReviewsScreen() {
  const router = useRouter();
  const {
    notifications,
    unreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    reviewableAppointments,
    submitServiceStarReview,
  } = usePawfectMobile();

  const [activeMode, setActiveMode] = useState<'NOTIFICATIONS' | 'REVIEWS'>('NOTIFICATIONS');
  const [selectedCategory, setSelectedCategory] = useState<NotificationCenterCategory>('ALL');

  const pendingReviewsCount = useMemo(
    () => reviewableAppointments.filter((a) => !a.existingReview).length,
    [reviewableAppointments],
  );

  const filteredNotifications = useMemo(() => {
    if (selectedCategory === 'ALL') return notifications;
    return notifications.filter((n) => n.category === selectedCategory);
  }, [notifications, selectedCategory]);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <QiaomuSubScreenHeader
          eyebrow="TRUNG TÂM THÔNG BÁO REALTIME"
          title="Thông Báo & Đánh Giá"
          onBack={() => router.push('/(tabs)')}
        />

        <AnimatedSegmentedTabs
          options={[
            {
              key: 'NOTIFICATIONS',
              label: 'Thông báo mới',
              badge: unreadNotificationCount,
            },
            {
              key: 'REVIEWS',
              label: 'Đánh giá dịch vụ',
              badge: pendingReviewsCount,
            },
          ]}
          value={activeMode}
          onChange={setActiveMode}
        />

        {activeMode === 'NOTIFICATIONS' ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterPillsRow}
            >
              <Pressable
                onPress={() => setSelectedCategory('ALL')}
                style={[
                  styles.filterChip,
                  selectedCategory === 'ALL' ? styles.filterChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedCategory === 'ALL' ? styles.filterChipTextActive : null,
                  ]}
                >
                  Tất cả ({notifications.length})
                </Text>
              </Pressable>

              {NOTIFICATION_CATEGORIES_CATALOG.slice(0, 5).map((cat) => {
                const active = selectedCategory === cat.category;
                return (
                  <Pressable
                    key={cat.category}
                    onPress={() => setSelectedCategory(cat.category)}
                    style={[styles.filterChip, active ? styles.filterChipActive : null]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active ? styles.filterChipTextActive : null,
                      ]}
                    >
                      {cat.labelVi}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {unreadNotificationCount > 0 && (
              <View style={styles.readAllRow}>
                <Text style={styles.unreadSummaryText}>
                  Có {unreadNotificationCount} thông báo chưa đọc
                </Text>
                <Pressable onPress={markAllNotificationsAsRead}>
                  <Text style={styles.readAllLink}>✓ Đánh dấu đã đọc hết</Text>
                </Pressable>
              </View>
            )}

            {filteredNotifications.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Chưa có thông báo nào trong mục này. Các bé đều đang khoẻ mạnh và vui tươi!
                </Text>
              </View>
            ) : (
              filteredNotifications.map((item, idx) => (
                <StaggerReveal key={item.id} index={Math.min(idx, 5)}>
                  <Pressable
                    onPress={async () => {
                      await markNotificationAsRead(item.id);
                      if (item.deepLink) {
                        router.push(item.deepLink as '/(tabs)/spa-tracker');
                      }
                    }}
                    style={[
                      styles.notifCard,
                      !item.isRead ? styles.notifCardUnread : null,
                    ]}
                  >
                    <View style={[styles.notifIconWrap, { backgroundColor: item.pastelBgHex }]}>
                      <PetVectorIcon
                        name="bell-chime"
                        size={21}
                        color={QIAOMU_TOKENS.palette.inkPrimary}
                        secondaryColor={QIAOMU_TOKENS.palette.coralPrimary}
                      />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={styles.notifTopRow}>
                        <View
                          style={[styles.categoryPill, { backgroundColor: item.pastelBgHex }]}
                        >
                          <Text style={[styles.categoryPillText, { color: item.badgeTextHex }]}>
                            {item.labelVi}
                          </Text>
                        </View>
                        {!item.isRead && <View style={styles.unreadDot} />}
                      </View>
                      <Text style={styles.notifTitle}>{item.title}</Text>
                      <Text style={styles.notifBody}>{item.body}</Text>
                      <Text style={styles.notifTime}>
                        {new Date(item.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                        })}{' '}
                        • Chạm để mở →
                      </Text>
                    </View>
                  </Pressable>
                </StaggerReveal>
              ))
            )}
          </>
        ) : (
          <>
            <View style={styles.reviewIntroCard}>
              <Text style={styles.reviewIntroTitle}>
                Đánh Giá Chuyên Viên Spa &amp; Bác Sĩ Thú Y
              </Text>
              <Text style={styles.reviewIntroSub}>
                Mỗi buổi dịch vụ hoàn tất được gửi đánh giá xác thực 1 lần giúp trung tâm tính KPI
                minh bạch và tặng ngay{' '}
                <Text style={{ fontWeight: '900', color: PAWFECT_THEME.colors.primaryPeachHover }}>
                  +5 Paw Coins
                </Text>{' '}
                vào ví gia đình!
              </Text>
            </View>

            {reviewableAppointments.map((appt) => (
              <ServiceStarReviewCard
                key={appt.appointmentId}
                appointment={appt}
                onSubmitReview={submitServiceStarReview}
              />
            ))}
          </>
        )}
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
    gap: 12,
  },
  filterPillsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  filterChipActive: {
    backgroundColor: QIAOMU_TOKENS.palette.inkPrimary,
    borderColor: QIAOMU_TOKENS.palette.inkPrimary,
  },
  filterChipText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  readAllRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  unreadSummaryText: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  readAllLink: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  notifCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  notifCardUnread: {
    borderColor: QIAOMU_TOKENS.palette.coralPrimary,
    backgroundColor: '#FFFCFA',
  },
  notifIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
  },
  categoryPillText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10.5,
    fontWeight: '800',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  notifTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  notifBody: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    fontWeight: '600',
  },
  notifTime: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  emptyText: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12.5,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    textAlign: 'center',
  },
  reviewIntroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  reviewIntroTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 15,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  reviewIntroSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    fontWeight: '600',
    marginTop: 4,
  },
});
