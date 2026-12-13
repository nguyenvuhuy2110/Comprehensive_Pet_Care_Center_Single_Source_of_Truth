import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { evaluateMembershipTierByCoins, PAWFECT_THEME } from '@pawfect/shared';
import {
  AnimatedCoinCounter,
  QIAOMU_TOKENS,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { PawfectLogoMark, PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { usePawfectMobile } from '@/context/PawfectAppContext';

const BRANCH_CHOICES = [
  { id: 'br-q1', name: 'Pawfect Flagship Quận 1' },
  { id: 'br-td', name: 'Pawfect Thảo Điền Quận 2' },
  { id: 'br-q7', name: 'Pawfect Phú Mỹ Hưng Quận 7' },
];

export default function CustomerProfileAndAddressesTab() {
  const router = useRouter();
  const {
    user,
    pets,
    familyComboPass,
    savedAddresses,
    customerExtras,
    updateCustomerProfile,
    addOrUpdateSavedAddress,
    removeSavedAddress,
    logoutCustomer,
  } = usePawfectMobile();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone?.startsWith('G-') ? '' : user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [defaultBranchId, setDefaultBranchId] = useState(
    customerExtras.defaultBranchId || 'br-q1',
  );
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Nhà riêng');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('TP. Hồ Chí Minh');
  const [saveToast, setSaveToast] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone.startsWith('G-') ? '' : user.phone);
      setEmail(user.email || '');
    }
  }, [user]);

  const tierMeta = evaluateMembershipTierByCoins(user?.pawCoins ?? 0);

  async function handleSaveProfile() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const msg = await updateCustomerProfile({
      fullName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || null,
      defaultBranchId,
    });
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 3500);
  }

  async function handleAddNewAddress() {
    if (!addrStreet.trim()) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addOrUpdateSavedAddress({
      label: addrLabel.trim() || 'Nhà riêng',
      recipientName: fullName.trim() || user?.fullName || 'Khách hàng',
      recipientPhone: phone.trim() || user?.phone || '0912345678',
      fullAddress: addrStreet.trim(),
      city: addrCity.trim() || 'TP. Hồ Chí Minh',
      isDefault: true,
    });
    setAddrStreet('');
    setShowAddAddress(false);
    setSaveToast('Đã lưu địa chỉ giao hàng mới vào hồ sơ khách hàng!');
    setTimeout(() => setSaveToast(null), 3500);
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* 1. THẺ THÀNH VIÊN & TRẠNG THÁI LIÊN KẾT GOOGLE */}
        <StaggerReveal index={0}>
          <View style={[styles.memberHeroCard, { backgroundColor: tierMeta.pastelBgHex }]}>
            <View style={styles.memberTopRow}>
              <PawfectLogoMark size={50} />
              <View style={{ flex: 1 }}>
                <View style={styles.nameVersionRow}>
                  <Text style={styles.memberName}>{user?.fullName || 'Khách hàng'}</Text>
                  <View style={styles.versionTag}>
                    <Text style={styles.versionTagText}>v2.0 Qiaomu</Text>
                  </View>
                </View>
                <Text style={styles.memberTier}>{tierMeta.titleVi}</Text>
                <View style={styles.providerTagsRow}>
                  {user?.googleLinked && (
                    <View style={styles.googleTag}>
                      <Text style={styles.googleTagText}>✓ Đã liên kết Google</Text>
                    </View>
                  )}
                  <View style={styles.coinTag}>
                    <AnimatedCoinCounter
                      value={user?.pawCoins ?? 0}
                      suffix=" Paw Coins"
                      textStyle={styles.coinTagText}
                    />
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.memberQuickLinks}>
              <TactilePressable
                scaleTo={0.95}
                onPress={() => router.push('/(tabs)/loyalty')}
                style={{ flex: 1 }}
              >
                <View style={styles.memberLinkBtn}>
                  <PetVectorIcon name="royal-crown" size={17} />
                  <Text style={styles.memberLinkText}>
                    Sổ tắm ({familyComboPass.remainingSessions} lượt) &amp; Quà
                  </Text>
                </View>
              </TactilePressable>

              <TactilePressable
                scaleTo={0.95}
                onPress={() => router.push('/(tabs)/pets')}
                style={{ flex: 1 }}
              >
                <View style={styles.memberLinkBtn}>
                  <PetVectorIcon name="pet-id-collar" size={17} />
                  <Text style={styles.memberLinkText}>Hồ sơ {pets.length} bé cưng</Text>
                </View>
              </TactilePressable>
            </View>
          </View>
        </StaggerReveal>

        {user?.needsPhoneOnboarding && (
          <View style={styles.onboardPhoneNotice}>
            <Text style={styles.onboardPhoneText}>
              Bạn vừa đăng nhập bằng Google! Hãy cập nhật số điện thoại dưới đây để lễ tân gọi báo
              đón bé và đồng bộ Sổ tắm gia đình nhé.
            </Text>
          </View>
        )}

        {saveToast && (
          <View style={styles.toastBox}>
            <Text style={styles.toastText}>{saveToast}</Text>
          </View>
        )}

        {/* 2. THÔNG TIN CÁ NHÂN & CƠ SỞ YÊU THÍCH */}
        <StaggerReveal index={1} style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Hồ sơ khách hàng đã lưu</Text>

          <Text style={styles.fieldLabel}>Họ và tên</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Nhập họ tên của bạn"
            placeholderTextColor="#B29B8A"
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>Số điện thoại liên hệ đón bé</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="0912xxxxxx"
            placeholderTextColor="#B29B8A"
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>Địa chỉ Email (Google / Hóa đơn điện tử)</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="email@gmail.com"
            placeholderTextColor="#B29B8A"
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>Cơ sở Pawfect gần nhà ưu tiên</Text>
          <View style={styles.branchChipsWrap}>
            {BRANCH_CHOICES.map((b) => {
              const active = defaultBranchId === b.id;
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setDefaultBranchId(b.id)}
                  style={[styles.branchChip, active ? styles.branchChipActive : null]}
                >
                  <Text
                    style={[styles.branchChipText, active ? styles.branchChipTextActive : null]}
                  >
                    {b.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TactilePressable
            scaleTo={0.97}
            haptic="medium"
            onPress={handleSaveProfile}
            style={styles.saveProfileBtn}
          >
            <Text style={styles.saveProfileText}>Lưu cập nhật hồ sơ</Text>
          </TactilePressable>
        </StaggerReveal>

        {/* 3. SỔ ĐỊA CHỈ GIAO HÀNG */}
        <StaggerReveal index={2} style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Sổ địa chỉ giao hàng ({savedAddresses.length})</Text>
            <Pressable onPress={() => setShowAddAddress((v) => !v)}>
              <Text style={styles.addLink}>{showAddAddress ? 'Đóng' : '+ Thêm địa chỉ'}</Text>
            </Pressable>
          </View>

          {showAddAddress && (
            <View style={styles.addAddrForm}>
              <View style={styles.labelChipRow}>
                {['Nhà riêng', 'Công ty', 'Nhà Ông Bà'].map((lbl) => (
                  <Pressable
                    key={lbl}
                    onPress={() => setAddrLabel(lbl)}
                    style={[
                      styles.branchChip,
                      addrLabel === lbl ? styles.branchChipActive : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.branchChipText,
                        addrLabel === lbl ? styles.branchChipTextActive : null,
                      ]}
                    >
                      {lbl}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={addrStreet}
                onChangeText={setAddrStreet}
                placeholder="Số nhà, tòa chung cư, tên đường, quận..."
                placeholderTextColor="#B29B8A"
                style={styles.input}
              />
              <TextInput
                value={addrCity}
                onChangeText={setAddrCity}
                placeholder="Tỉnh / Thành phố"
                placeholderTextColor="#B29B8A"
                style={styles.input}
              />
              <TactilePressable onPress={handleAddNewAddress} style={styles.saveProfileBtn}>
                <Text style={styles.saveProfileText}>Lưu địa chỉ &amp; đặt làm mặc định</Text>
              </TactilePressable>
            </View>
          )}

          {savedAddresses.map((addr) => (
            <View key={addr.id} style={styles.addressItem}>
              <View style={{ flex: 1 }}>
                <View style={styles.addrHeaderRow}>
                  <Text style={styles.addrBadge}>{addr.label}</Text>
                  {addr.isDefault && <Text style={styles.defaultBadge}>Mặc định</Text>}
                </View>
                <Text style={styles.addrText}>
                  {addr.fullAddress}, {addr.city}
                </Text>
                <Text style={styles.addrContact}>
                  Người nhận: {addr.recipientName} • {addr.recipientPhone}
                </Text>
              </View>

              {savedAddresses.length > 1 && (
                <Pressable onPress={() => removeSavedAddress(addr.id)} style={styles.deleteBtn}>
                  <Text style={styles.deleteText}>Xóa</Text>
                </Pressable>
              )}
            </View>
          ))}
        </StaggerReveal>

        {/* 4. TÙY CHỌN NHẮC LỊCH SỨC KHỎE & ĐĂNG XUẤT AN TOÀN */}
        <StaggerReveal index={3} style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Cài đặt thông báo chăm sóc</Text>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Nhắc tiến trình tắm Spa 5 bước trực tiếp</Text>
            <Switch
              value={customerExtras.notifySpaRealtime}
              onValueChange={(val) => {
                void updateCustomerProfile({ notifySpaRealtime: val });
              }}
              trackColor={{ false: '#E4D8CC', true: '#FF7E6B' }}
            />
          </View>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Nhắc giờ uống thuốc đồng bộ gia đình</Text>
            <Switch
              value={customerExtras.notifyMedication}
              onValueChange={(val) => {
                void updateCustomerProfile({ notifyMedication: val });
              }}
              trackColor={{ false: '#E4D8CC', true: '#38B8A9' }}
            />
          </View>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Cảnh báo trước 4 ngày khi bát hạt sắp hết</Text>
            <Switch
              value={customerExtras.notifySmartPantry}
              onValueChange={(val) => {
                void updateCustomerProfile({ notifySmartPantry: val });
              }}
              trackColor={{ false: '#E4D8CC', true: '#F5B324' }}
            />
          </View>
        </StaggerReveal>

        <TactilePressable
          scaleTo={0.97}
          haptic="medium"
          onPress={async () => {
            await logoutCustomer();
          }}
          style={styles.logoutBtn}
        >
          <Text style={styles.logoutText}>Đăng xuất an toàn khỏi thiết bị</Text>
        </TactilePressable>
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
    paddingTop: 10,
    paddingBottom: 120,
    gap: 15,
  },
  memberHeroCard: {
    borderRadius: 30,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  nameVersionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  memberName: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 20,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  versionTag: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 99,
  },
  versionTagText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  memberTier: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12.5,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 1,
  },
  providerTagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  googleTag: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  googleTagText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: '#1E7B70',
  },
  coinTag: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 99,
  },
  coinTagText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 11,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  memberQuickLinks: {
    flexDirection: 'row',
    gap: 8,
  },
  memberLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10.5,
    borderRadius: 18,
  },
  memberLinkText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11.5,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  onboardPhoneNotice: {
    backgroundColor: '#FFF3E6',
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: '#FFD6B0',
  },
  onboardPhoneText: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  toastBox: {
    backgroundColor: '#E5F8F5',
    borderRadius: 16,
    padding: 12,
  },
  toastText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E7B70',
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: '#EFE4D8',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 2,
  },
  sectionTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 16,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  fieldLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 12,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
  },
  input: {
    height: 46,
    borderRadius: 16,
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#EFE3D7',
    paddingHorizontal: 14,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 13.5,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  branchChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  branchChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: '#F7EFE6',
  },
  branchChipActive: {
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
  },
  branchChipText: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 11.5,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  branchChipTextActive: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  saveProfileBtn: {
    height: 46,
    borderRadius: 23,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveProfileText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addLink: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  addAddrForm: {
    backgroundColor: '#FAF5EE',
    borderRadius: 18,
    padding: 12,
    gap: 8,
  },
  labelChipRow: {
    flexDirection: 'row',
    gap: 6,
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFBF7',
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  addrHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addrBadge: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 11.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  defaultBadge: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    color: '#1E7B70',
    backgroundColor: '#E5F8F5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  addrText: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    fontWeight: '600',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginTop: 3,
  },
  addrContact: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    marginTop: 2,
  },
  deleteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  deleteText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: '#D93B4E',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  toggleLabel: {
    flex: 1,
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 13,
    fontWeight: '700',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    paddingRight: 10,
  },
  logoutBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFE8EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 13.5,
    fontWeight: '900',
    color: '#D93B4E',
  },
});
