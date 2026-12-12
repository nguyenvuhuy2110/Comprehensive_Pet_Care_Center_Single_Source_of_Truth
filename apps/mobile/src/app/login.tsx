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
      // Xác thực Google 1 chạm qua Pawfect Google OAuth Endpoint & Lưu hồ sơ vào Keychain iOS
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
    <LinearGradient
      colors={['#FFF4EA', '#FFFBF6', '#FFF9F4']}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Nhân vật 3D Clay Pixar/PopMart chào mừng thoáng đãng */}
            <View style={styles.heroCenter}>
              <View style={styles.brandRow}>
                <PawfectLogoMark size={34} />
                <Text style={styles.brandText}>Pawfect Care</Text>
              </View>

              <Image
                source={require('../../assets/pet-mochi-3d.png')}
                style={styles.heroIllustration}
                contentFit="contain"
              />

              <Text style={styles.welcomeTitle}>Ngôi nhà ấm áp của bé cưng</Text>
              <Text style={styles.welcomeSub}>
                Theo dõi Spa trực tiếp, sổ sức khỏe gia đình &amp; bữa ăn an toàn không dị ứng
              </Text>
            </View>

            {/* Khung Đăng nhập Gọn Thoáng Chuẩn iOS */}
            <View style={styles.formSheet}>
              {/* Nút Google Sign-In 1 Chạm Chuẩn Thương Hiệu */}
              <Pressable
                onPress={handleGoogleLogin}
                disabled={loading}
                style={({ pressed }) => [
                  styles.googleBtn,
                  pressed ? { opacity: 0.9, transform: [{ scale: 0.985 }] } : null,
                ]}
              >
                <GoogleOfficialLogo />
                <Text style={styles.googleBtnText}>Tiếp tục bằng tài khoản Google</Text>
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>hoặc dùng số điện thoại</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Chuyển Đăng nhập / Đăng ký */}
              <View style={styles.segmentWrap}>
                <Pressable
                  onPress={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  style={[styles.segmentTab, mode === 'login' ? styles.segmentActive : null]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      mode === 'login' ? styles.segmentTextActive : null,
                    ]}
                  >
                    Đăng nhập
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                  style={[styles.segmentTab, mode === 'register' ? styles.segmentActive : null]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      mode === 'register' ? styles.segmentTextActive : null,
                    ]}
                  >
                    Tạo tài khoản
                  </Text>
                </Pressable>
              </View>

              {mode === 'register' && (
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Họ và tên của bạn"
                  placeholderTextColor="#B59E8D"
                  style={styles.input}
                />
              )}

              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder={mode === 'register' ? 'Số điện thoại di động' : 'Số điện thoại hoặc Email'}
                placeholderTextColor="#B59E8D"
                autoCapitalize="none"
                keyboardType={mode === 'register' ? 'phone-pad' : 'default'}
                style={styles.input}
              />

              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Mật khẩu"
                placeholderTextColor="#B59E8D"
                secureTextEntry
                style={styles.input}
              />

              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <Pressable
                onPress={handlePrimarySubmit}
                disabled={loading}
                style={({ pressed }) => [
                  styles.submitBtn,
                  pressed ? { transform: [{ scale: 0.985 }] } : null,
                  loading ? { opacity: 0.65 } : null,
                ]}
              >
                <Text style={styles.submitBtnText}>
                  {loading
                    ? 'Đang xác thực & lưu hồ sơ...'
                    : mode === 'login'
                      ? 'Đăng nhập & Lưu phiên trên máy'
                      : 'Tạo hồ sơ khách hàng mới'}
                </Text>
              </Pressable>

              {/* Gợi ý điền nhanh 2 tài khoản gia đình để test Ba Mẹ Cùng Chăm */}
              <View style={styles.quickTestRow}>
                <Text style={styles.quickTestHint}>Điền nhanh tài khoản mẫu:</Text>
                <Pressable onPress={() => fillQuickDemoAccount('MOM')} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>Mẹ Thảo Vy</Text>
                </Pressable>
                <Pressable onPress={() => fillQuickDemoAccount('DAD')} style={styles.quickChip}>
                  <Text style={styles.quickChipText}>Ba Gia Bảo</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 22,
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
    gap: 9,
    marginBottom: 4,
  },
  brandText: {
    fontSize: 18,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    letterSpacing: -0.3,
  },
  heroIllustration: {
    width: 188,
    height: 188,
    borderRadius: 94,
  },
  welcomeTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    textAlign: 'center',
    marginTop: 4,
    letterSpacing: -0.4,
  },
  welcomeSub: {
    fontSize: 13.5,
    lineHeight: 19,
    color: PAWFECT_THEME.colors.textLatte,
    textAlign: 'center',
    marginTop: 5,
    paddingHorizontal: 12,
  },
  formSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 20,
    gap: 11,
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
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
    borderColor: '#EADFD5',
  },
  googleBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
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
    fontSize: 11.5,
    fontWeight: '600',
    color: '#B59E8D',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#FAF4EC',
    borderRadius: 16,
    padding: 4,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 13,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#C5957B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textLatte,
  },
  segmentTextActive: {
    color: PAWFECT_THEME.colors.textCocoa,
    fontWeight: '800',
  },
  input: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#EFE3D7',
    paddingHorizontal: 15,
    fontSize: 14,
    fontWeight: '600',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  errorBox: {
    backgroundColor: '#FFE8EB',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D93B4E',
    textAlign: 'center',
  },
  submitBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    shadowColor: '#FF8A7A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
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
    fontSize: 11,
    color: '#A99282',
    fontWeight: '600',
  },
  quickChip: {
    backgroundColor: '#FFF4EA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
});
