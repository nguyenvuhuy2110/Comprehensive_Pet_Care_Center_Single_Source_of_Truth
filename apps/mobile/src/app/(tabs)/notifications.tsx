import React, { useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  NOTIFICATION_CATEGORIES_CATALOG,
  NotificationCenterCategory,
  PAWFECT_THEME,
} from '@pawfect/shared';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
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
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>🔔 Thông Báo &amp; Đánh Giá Sao</Text>
            <Text style={styles.subtitle}>
              Gom gọn tiến trình Spa, giờ uống thuốc, lịch tiêm, bát hạt &amp; ưu đãi sinh nhật
            </Text>
          </View>
          <Pressable onPress={() => router.push('/(tabs)')} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Trang chủ</Text>
          </Pressable>
        </View>

        {/* Chuyển Tab: Trung Tâm Thông Báo vs Đánh Giá Groomer / Bác Sĩ */}
        <View style={styles.modeSwitchWrap}>
          <Pressable
            onPress={() => setActiveMode('NOTIFICATIONS')}
            style={[
              styles.modeTab,
              activeMode === 'NOTIFICATIONS' ? styles.modeTabActive : undefined,
            ]}
          >
            <Text
              style={[
                styles.modeTabText,
                activeMode === 'NOTIFICATIONS' ? styles.modeTabTextActive : undefined,
              ]}
            >
              🔔 Thông báo ({unreadNotificationCount} mới)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveMode('REVIEWS')}
            style={[styles.modeTab, activeMode === 'REVIEWS' ? styles.modeTabActive : undefined]}
          >
            <Text
              style={[
                styles.modeTabText,
                activeMode === 'REVIEWS' ? styles.modeTabTextActive : undefined,
              ]}
            >
              ⭐ Đánh giá Dịch vụ ({pendingReviewsCount} chờ)
            </Text>
          </Pressable>
        </View>

        {activeMode === 'NOTIFICATIONS' ? (
          <>
            {/* Bộ lọc nhóm nhắc nhở */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterPillsRow}
            >
              <Pressable
                onPress={() => setSelectedCategory('ALL')}
                style={[
                  styles.filterChip,
                  selectedCategory === 'ALL' ? styles.filterChipActive : undefined,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedCategory === 'ALL' ? styles.filterChipTextActive : undefined,
                  ]}
                >
                  🐾 Tất cả ({notifications.length})
                </Text>
              </Pressable>

              {NOTIFICATION_CATEGORIES_CATALOG.slice(0, 5).map((cat) => {
                const active = selectedCategory === cat.category;
                return (
                  <Pressable
                    key={cat.category}
                    onPress={() => setSelectedCategory(cat.category)}
                    style={[styles.filterChip, active ? styles.filterChipActive : undefined]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active ? styles.filterChipTextActive : undefined,
                      ]}
                    >
                      {cat.iconEmoji} {cat.labelVi}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Nút đánh dấu đã đọc tất cả */}
            {unreadNotificationCount > 0 && (
              <View style={styles.readAllRow}>
                <Text style={styles.unreadSummaryText}>
                  Bạn có {unreadNotificationCount} nhắc nhở chưa đọc
                </Text>
                <Pressable onPress={markAllNotificationsAsRead}>
                  <Text style={styles.readAllLink}>✓ Đánh dấu đã đọc tất cả</Text>
                </Pressable>
              </View>
            )}

            {/* Danh sách thẻ thông báo Pastel */}
            {filteredNotifications.length === 0 ? (
              <ChubbyCard>
                <Text style={styles.emptyText}>
                  ✨ Không có thông báo nào trong mục này. Các bé đều đang khoẻ mạnh và đủ hạt!
                </Text>
              </ChubbyCard>
            ) : (
              filteredNotifications.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={async () => {
                    await markNotificationAsRead(item.id);
                    if (item.deepLink) {
                      router.push(item.deepLink as '/(tabs)/spa-tracker');
                    }
                  }}
                  style={[
                    styles.notifCard,
                    !item.isRead ? styles.notifCardUnread : undefined,
                  ]}
                >
                  <View style={[styles.notifIconWrap, { backgroundColor: item.pastelBgHex }]}>
                    <Text style={{ fontSize: 22 }}>{item.iconEmoji}</Text>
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
                      • Chạm để mở nhanh →
                    </Text>
                  </View>
                </Pressable>
              ))
            )}
          </>
        ) : (
          <>
            <ChubbyCard>
              <Text style={styles.reviewIntroTitle}>
                🌟 Đánh Giá Chuyên Viên Spa &amp; Bác Sĩ Thú Y
              </Text>
              <Text style={styles.reviewIntroSub}>
                Mỗi buổi dịch vụ hoàn tất được gửi đánh giá xác thực 1 lần duy nhất giúp trung tâm
                tính KPI minh bạch cho đội ngũ và tặng ngay{' '}
                <Text style={{ fontWeight: '900', color: PAWFECT_THEME.colors.primaryPeachHover }}>
                  +5 Paw Coins 🦴
                </Text>{' '}
                vào ví gia đình!
              </Text>
            </ChubbyCard>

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
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
  },
  content: {
    padding: 18,
    paddingBottom: 112,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textLatte,
    marginTop: 2,
  },
  backBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    borderRadius: PAWFECT_THEME.radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  backBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  modeSwitchWrap: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: PAWFECT_THEME.radii.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: PAWFECT_THEME.radii.pill,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  filterPillsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: PAWFECT_THEME.radii.pill,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  filterChipActive: {
    backgroundColor: PAWFECT_THEME.colors.textCocoa,
    borderColor: PAWFECT_THEME.colors.textCocoa,
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textLatte,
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
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
  },
  readAllLink: {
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
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  notifCardUnread: {
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: '#FFFCFA',
  },
  notifIconWrap: {
    width: 46,
    height: 46,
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
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  categoryPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 99,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
  },
  notifTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  notifBody: {
    fontSize: 12,
    lineHeight: 17,
    color: PAWFECT_THEME.colors.textLatte,
    fontWeight: '600',
  },
  notifTime: {
    fontSize: 11,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.primaryPeachHover,
    marginTop: 2,
  },
  emptyText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
    textAlign: 'center',
  },
  reviewIntroTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  reviewIntroSub: {
    fontSize: 12,
    lineHeight: 18,
    color: PAWFECT_THEME.colors.textLatte,
    fontWeight: '600',
    marginTop: 4,
  },
});
