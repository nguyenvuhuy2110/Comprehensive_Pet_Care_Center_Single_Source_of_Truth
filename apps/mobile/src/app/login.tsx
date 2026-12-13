import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
  const { loginCustomer, loginWithGoogleOneTap, registerCustomer } = usePawfectMobile();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleGoogleLogin() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setErrorMsg(null);
    try {
      const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
      if (googleClientId) {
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
      }
      await loginWithGoogleOneTap({
        email: 'thaovy.petlover@gmail.com',
        fullName: 'Phạm Thảo Vy',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập Google chưa thành công');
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
    if (mode === 'register' && !fullName.trim()) {
      setErrorMsg('Vui lòng nhập họ tên của bạn');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      if (mode === 'login') {
        await loginCustomer(identifier, password);
      } else {
        await registerCustomer(fullName, identifier, password);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Thông tin đăng nhập chưa chính xác');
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
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Nhân vật 3D Pixar Mochi tắm nắng chào đón */}
            <StaggerReveal index={0} style={styles.heroCenter}>
              <View style={styles.brandRow}>
                <PawfectLogoMark size={34} />
                <Text style={styles.brandText}>Pawfect Care</Text>
                <View style={styles.v2Badge}>
                  <Text style={styles.v2BadgeText}>v2.0 Pixar 3D</Text>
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
                Theo dõi Spa 3D trực tiếp, sổ sức khỏe gia đình &amp; bữa ăn an toàn không dị ứng
              </Text>
            </StaggerReveal>

            {/* Khung Đăng Nhập Qiaomu UI + Animate UI */}
            <StaggerReveal index={1} style={styles.formSheet}>
              <TactilePressable
                scaleTo={0.97}
                haptic="medium"
                onPress={handleGoogleLogin}
                disabled={loading}
              >
                <View style={styles.googleBtn}>
                  <GoogleOfficialLogo />
                  <Text style={styles.googleBtnText}>Tiếp tục bằng tài khoản Google</Text>
                </View>
              </TactilePressable>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>hoặc dùng số điện thoại</Text>
                <View style={styles.dividerLine} />
              </View>

              <AnimatedSegmentedTabs
                options={[
                  { key: 'login', label: 'Đăng nhập' },
                  { key: 'register', label: 'Tạo tài khoản' },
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
                  placeholder="Họ và tên của bạn"
                  placeholderTextColor="#B29B8A"
                  style={styles.input}
                />
              )}

              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder={mode === 'register' ? 'Số điện thoại di động' : 'Số điện thoại hoặc Email'}
                placeholderTextColor="#B29B8A"
                autoCapitalize="none"
                keyboardType={mode === 'register' ? 'phone-pad' : 'default'}
                style={styles.input}
              />

              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Mật khẩu"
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
                      ? 'Đang xác thực & lưu Keychain...'
                      : mode === 'login'
                        ? 'Đăng nhập & Lưu hồ sơ trên máy'
                        : 'Tạo hồ sơ khách hàng mới'}
                  </Text>
                </View>
              </TactilePressable>

              <View style={styles.quickTestRow}>
                <Text style={styles.quickTestHint}>Điền nhanh tài khoản mẫu:</Text>
                <Pressable onPress={() => fillQuickDemoAccount('MOM')} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>Mẹ Thảo Vy</Text>
                </Pressable>
                <Pressable onPress={() => fillQuickDemoAccount('DAD')} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>Ba Gia Bảo</Text>
                </Pressable>
              </View>
            </StaggerReveal>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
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
    paddingTop: 10,
    paddingBottom: 32,
    justifyContent: 'space-between',
    flexGrow: 1,
  },
  heroCenter: {
    alignItems: 'center',
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  brandText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 18.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.3,
  },
  v2Badge: {
    backgroundColor: '#FFE8E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  v2BadgeText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    color: '#D85A47',
  },
  pixarHeroFrame: {
    width: 192,
    height: 192,
    borderRadius: 48,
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
    width: 186,
    height: 186,
  },
  welcomeTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 23,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    textAlign: 'center',
    marginTop: 10,
    letterSpacing: -0.4,
  },
  welcomeSub: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 10,
  },
  formSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 20,
    gap: 11,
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
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8DDD2',
  },
  googleBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 14.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#F2E7DC',
  },
  dividerLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#B29B8A',
  },
  input: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#EFE3D7',
    paddingHorizontal: 15,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 14,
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
    height: 50,
    borderRadius: 25,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    shadowColor: '#FF7E6B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  submitBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
  quickTestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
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
});
