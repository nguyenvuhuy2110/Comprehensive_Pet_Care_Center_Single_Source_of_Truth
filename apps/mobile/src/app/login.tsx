import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import Svg, { Path } from 'react-native-svg';
import { PAWFECT_THEME } from '@pawfect/shared';
import {
  AnimatedSegmentedTabs,
  QIAOMU_TOKENS,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { PawfectLogoMark } from '@/components/pawfect/PetBrandIcons';
import { usePawfectMobile } from '@/context/PawfectAppContext';

WebBrowser.maybeCompleteAuthSession();

function GoogleOfficialLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.4 0-.7-.1-1.4-.2-2H12z"
      />
      <Path
        fill="#34A853"
        d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.1l-3.3 2.5C4.8 19.7 8.1 22 12 22z"
      />
      <Path
        fill="#FBBC05"
        d="M6.4 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9L3.1 7.6C2.4 8.9 2 10.4 2 12s.4 3.1 1.1 4.4l3.3-2.5z"
      />
      <Path
        fill="#4285F4"
        d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8C16.9 3 14.7 2 12 2 8.1 2 4.8 4.3 3.1 7.6l3.3 2.5C7.2 7.8 9.4 6 12 6z"
      />
    </Svg>
  );
}

export default function MobileAuthScreen() {
  const { apiBaseUrl, loginCustomer, loginWithGoogleOneTap, registerCustomer } =
    usePawfectMobile();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverStatus, setServerStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  async function pingLiveServer() {
    setServerStatus('checking');
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${apiBaseUrl}/health`, { signal: controller.signal });
      clearTimeout(timer);
      setServerStatus(res.ok ? 'online' : 'offline');
    } catch {
      setServerStatus('offline');
    }
  }

  useEffect(() => {
    void pingLiveServer();
  }, [apiBaseUrl]);

  // Modal chọn / nhập tài khoản Google thật khi chưa cấu hình EXPO_PUBLIC_GOOGLE_CLIENT_ID
  const [showGoogleSheet, setShowGoogleSheet] = useState(false);
  const [googleEmailInput, setGoogleEmailInput] = useState('');
  const [googleNameInput, setGoogleNameInput] = useState('');
  const [googleTokenInput, setGoogleTokenInput] = useState('');

  async function handleGoogleButtonPress() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setErrorMsg(null);
    const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim();

    if (googleClientId) {
      setLoading(true);
      try {
        const redirectUri = 'https://auth.expo.io/@nvh2110/pawfect-care-center';
        const authUrl =
          `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
            googleClientId,
          )}` +
          `&redirect_uri=${encodeURIComponent(redirectUri)}` +
          `&response_type=token&scope=${encodeURIComponent('openid profile email')}`;
        const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
        if (result.type === 'success' && result.url.includes('access_token=')) {
          const fragment = result.url.split('#')[1] || '';
          const params = new URLSearchParams(fragment);
          const googleAccessToken = params.get('access_token') || undefined;
          await loginWithGoogleOneTap({ googleAccessToken });
          return;
        }
        setErrorMsg('Bạn đã hủy cửa sổ đăng nhập Google.');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập Google chưa thành công');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Mở hộp thoại đăng nhập bằng chính Gmail thật của người dùng & lưu lên Database Server!
    setShowGoogleSheet(true);
  }

  async function handleConfirmGoogleIdentity() {
    if (googleTokenInput.trim().length > 15) {
      setLoading(true);
      setErrorMsg(null);
      try {
        await loginWithGoogleOneTap({ googleAccessToken: googleTokenInput.trim() });
        setShowGoogleSheet(false);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Google Access Token không hợp lệ');
      } finally {
        setLoading(false);
      }
      return;
    }

    const emailTrimmed = googleEmailInput.trim().toLowerCase();
    const nameTrimmed = googleNameInput.trim();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      setErrorMsg('Vui lòng nhập đúng địa chỉ Email Google của bạn (VD: tenban@gmail.com)');
      return;
    }
    if (nameTrimmed.length < 2) {
      setErrorMsg('Vui lòng nhập tên hiển thị tài khoản Google của bạn');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      await loginWithGoogleOneTap({
        email: emailTrimmed,
        fullName: nameTrimmed,
      });
      setShowGoogleSheet(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể liên kết tài khoản Google');
    } finally {
      setLoading(false);
    }
  }

  async function handlePrimarySubmit() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!identifier.trim() || !password.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ Số điện thoại/Email và mật khẩu');
      return;
    }
    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setErrorMsg('Vui lòng nhập họ và tên đầy đủ của bạn');
        return;
      }
      const cleanPhone = identifier.trim().replace(/\s+/g, '');
      if (!/^[0-9+]{9,15}$/.test(cleanPhone)) {
        setErrorMsg('Số điện thoại đăng ký cần gồm 9–15 chữ số (VD: 0987654321)');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Mật khẩu cần tối thiểu 6 ký tự');
        return;
      }
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      if (mode === 'login') {
        await loginCustomer(identifier.trim(), password);
      } else {
        await registerCustomer(
          fullName.trim(),
          identifier.trim().replace(/\s+/g, ''),
          password,
          registerEmail.trim() || undefined,
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Thông tin xác thực chưa chính xác');
    } finally {
      setLoading(false);
    }
  }

  function fillQuickDemoAccount(which: 'MOM' | 'DAD') {
    void Haptics.selectionAsync();
    setMode('login');
    setErrorMsg(null);
    if (which === 'MOM') {
      setIdentifier('0912345678');
      setPassword('Khachhang@123');
    } else {
      setIdentifier('0912345679');
      setPassword('Khachhang@123');
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient
        colors={['#FFF2E5', '#FFFBF6', '#FFF9F2']}
        style={styles.absFill}
      />
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Nhân vật 3D Pixar Mochi chào mừng */}
            <StaggerReveal index={0} style={styles.heroCenter}>
              <View style={styles.brandRow}>
                <PawfectLogoMark size={34} />
                <Text style={styles.brandText}>Pawfect Care</Text>
                <View style={styles.v2Badge}>
                  <Text style={styles.v2BadgeText}>v2.1 Realtime</Text>
                </View>
              </View>

              <View style={styles.pixarHeroFrame}>
                <Image
                  source={require('../../assets/mochi-pixar-happy.png')}
                  style={styles.heroIllustration}
                  contentFit="cover"
                />
              </View>

              <Text style={styles.welcomeTitle}>Ngôi nhà ấm áp của bé cưng</Text>
              <Text style={styles.welcomeSub}>
                Đồng bộ Realtime với Phòng Spa, Phòng Khám Bác Sĩ &amp; 3 Cơ Sở Pawfect Care
              </Text>

              <Pressable
                onPress={() => void pingLiveServer()}
                style={{
                  marginTop: 10,
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 999,
                  backgroundColor:
                    serverStatus === 'online'
                      ? '#E5F7F0'
                      : serverStatus === 'offline'
                        ? '#FFE8EC'
                        : '#FFF4E2',
                  borderWidth: 1,
                  borderColor:
                    serverStatus === 'online'
                      ? '#6CC6A8'
                      : serverStatus === 'offline'
                        ? '#F27D93'
                        : '#F3D6B5',
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontFamily: 'Nunito_700Bold',
                    color:
                      serverStatus === 'online'
                        ? '#1F7A5C'
                        : serverStatus === 'offline'
                          ? '#B42341'
                          : '#8A5A2B',
                  }}
                >
                  {serverStatus === 'online'
                    ? `Đã kết nối Server Realtime (${apiBaseUrl})`
                    : serverStatus === 'offline'
                      ? `Mất kết nối API (${apiBaseUrl}) • Chạm để thử lại`
                      : `Đang kiểm tra kết nối Server (${apiBaseUrl})...`}
                </Text>
              </Pressable>
            </StaggerReveal>

            {/* Khung Đăng Nhập & Tạo Tài Khoản Thật */}
            <StaggerReveal index={1} style={styles.formSheet}>
              <TactilePressable
                scaleTo={0.97}
                haptic="medium"
                onPress={handleGoogleButtonPress}
                disabled={loading}
              >
                <View style={styles.googleBtn}>
                  <GoogleOfficialLogo />
                  <Text style={styles.googleBtnText}>Tiếp tục bằng tài khoản Google</Text>
                </View>
              </TactilePressable>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>hoặc đăng ký / đăng nhập SĐT</Text>
                <View style={styles.dividerLine} />
              </View>

              <AnimatedSegmentedTabs
                options={[
                  { key: 'login', label: 'Đăng nhập' },
                  { key: 'register', label: 'Tạo tài khoản mới' },
                ]}
                value={mode}
                onChange={(next) => {
                  setMode(next);
                  setErrorMsg(null);
                }}
              />

              {mode === 'register' && (
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Họ và tên của bạn (VD: Nguyễn Vũ Huy)"
                  placeholderTextColor="#B29B8A"
                  style={styles.input}
                />
              )}

              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder={
                  mode === 'register'
                    ? 'Số điện thoại di động (VD: 0987654321)'
                    : 'Số điện thoại hoặc Email đã đăng ký'
                }
                placeholderTextColor="#B29B8A"
                autoCapitalize="none"
                keyboardType={mode === 'register' ? 'phone-pad' : 'default'}
                style={styles.input}
              />

              {mode === 'register' && (
                <TextInput
                  value={registerEmail}
                  onChangeText={setRegisterEmail}
                  placeholder="Địa chỉ Email (Không bắt buộc)"
                  placeholderTextColor="#B29B8A"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.input}
                />
              )}

              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={mode === 'register' ? 'Tạo mật khẩu (tối thiểu 6 ký tự)' : 'Mật khẩu'}
                placeholderTextColor="#B29B8A"
                secureTextEntry
                style={styles.input}
              />

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <TactilePressable
                scaleTo={0.97}
                haptic="medium"
                onPress={handlePrimarySubmit}
                disabled={loading}
              >
                <View style={[styles.submitBtn, loading ? { opacity: 0.65 } : null]}>
                  <Text style={styles.submitBtnText}>
                    {loading
                      ? 'Đang kết nối máy chủ...'
                      : mode === 'login'
                        ? 'Đăng nhập vào hệ thống'
                        : 'Tạo tài khoản thật & Nhận +50 Xu'}
                  </Text>
                </View>
              </TactilePressable>

              <View style={styles.quickTestRow}>
                <Text style={styles.quickTestHint}>Tài khoản mẫu có sẵn:</Text>
                <Pressable onPress={() => fillQuickDemoAccount('MOM')} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>Mẹ Thảo Vy</Text>
                </Pressable>
                <Pressable onPress={() => fillQuickDemoAccount('DAD')} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>Ba Gia Bảo</Text>
                </Pressable>
              </View>

              <Text style={styles.serverEndpointHint} numberOfLines={1}>
                Máy chủ đồng bộ: {apiBaseUrl}
              </Text>
            </StaggerReveal>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* BOTTOM SHEET ĐĂNG NHẬP TÀI KHOẢN GOOGLE THẬT */}
      <Modal
        visible={showGoogleSheet}
        animationType="slide"
        transparent
        onRequestClose={() => setShowGoogleSheet(false)}
      >
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ width: '100%' }}
          >
            <View style={styles.googleSheetCard}>
              <View style={styles.sheetHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                  <GoogleOfficialLogo />
                  <Text style={styles.sheetTitle}>Đăng nhập bằng Google</Text>
                </View>
                <Pressable onPress={() => setShowGoogleSheet(false)}>
                  <Text style={styles.closeText}>Đóng</Text>
                </Pressable>
              </View>

              <Text style={styles.sheetSub}>
                Nhập địa chỉ Gmail của bạn để tạo mới hoặc liên kết hồ sơ khách hàng thực trên máy
                chủ Pawfect Care (hoặc điền `EXPO_PUBLIC_GOOGLE_CLIENT_ID` trong `.env` để bật trình
                duyệt Google Cloud OAuth).
              </Text>

              <TextInput
                value={googleNameInput}
                onChangeText={setGoogleNameInput}
                placeholder="Tên tài khoản Google (VD: Nguyễn Vũ Huy)"
                placeholderTextColor="#B29B8A"
                style={styles.input}
              />

              <TextInput
                value={googleEmailInput}
                onChangeText={setGoogleEmailInput}
                placeholder="Địa chỉ Gmail của bạn (VD: huy@gmail.com)"
                placeholderTextColor="#B29B8A"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />

              <TextInput
                value={googleTokenInput}
                onChangeText={setGoogleTokenInput}
                placeholder="(Tùy chọn) Dán Google OAuth Access Token thật nếu có"
                placeholderTextColor="#B29B8A"
                autoCapitalize="none"
                style={styles.input}
              />

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <TactilePressable
                scaleTo={0.97}
                haptic="medium"
                onPress={handleConfirmGoogleIdentity}
                disabled={loading}
              >
                <View style={styles.submitBtn}>
                  <Text style={styles.submitBtnText}>
                    {loading ? 'Đang liên kết Google...' : 'Xác nhận & Lưu hồ sơ Google'}
                  </Text>
                </View>
              </TactilePressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  absFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
    justifyContent: 'space-between',
    flexGrow: 1,
  },
  heroCenter: {
    alignItems: 'center',
    marginBottom: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  brandText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 18.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.3,
  },
  v2Badge: {
    backgroundColor: '#E4F8F4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  v2BadgeText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    color: '#1E7B70',
  },
  pixarHeroFrame: {
    width: 176,
    height: 176,
    borderRadius: 44,
    overflow: 'hidden',
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    shadowColor: '#8F6242',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 6,
  },
  heroIllustration: {
    width: 170,
    height: 170,
  },
  welcomeTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 22,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: -0.4,
  },
  welcomeSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    textAlign: 'center',
    marginTop: 3,
    paddingHorizontal: 10,
  },
  formSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 18,
    gap: 10,
    borderWidth: 1,
    borderColor: '#EFE4D8',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 6,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8DDD2',
  },
  googleBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 1,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#F2E7DC',
  },
  dividerLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11,
    fontWeight: '600',
    color: '#B29B8A',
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
  errorBox: {
    backgroundColor: '#FFE8EB',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: '#D93B4E',
    textAlign: 'center',
  },
  submitBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    shadowColor: '#FF7E6B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.26,
    shadowRadius: 12,
  },
  submitBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  quickTestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  quickTestHint: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11,
    color: '#A99282',
    fontWeight: '600',
  },
  quickChip: {
    backgroundColor: '#FFF3EB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  quickChipText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  serverEndpointHint: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 10,
    color: '#B8A393',
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(46, 33, 24, 0.42)',
    justifyContent: 'flex-end',
  },
  googleSheetCard: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 22,
    paddingBottom: 34,
    gap: 11,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 17,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  closeText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 13,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
  sheetSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: QIAOMU_TOKENS.palette.inkSecondary,
  },
});
