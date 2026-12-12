import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PAWFECT_THEME } from '@pawfect/shared';
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function MobileAuthScreen() {
  const router = useRouter();
  const { loginCustomer, registerCustomer } = usePawfectMobile();
  const [mode, setMode] = useState<'onboarding' | 'login' | 'register'>('onboarding');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('0912345678');
  const [password, setPassword] = useState('Khachhang@123');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    await loginCustomer(identifier, password);
    setLoading(false);
    router.replace('/(tabs)');
  };

  const handleRegister = async () => {
    if (!fullName.trim()) return;
    setLoading(true);
    await registerCustomer(fullName, identifier, password);
    setLoading(false);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        {mode === 'onboarding' ? (
          <ChubbyCard backgroundColor={PAWFECT_THEME.colors.backgroundSoftApricot}>
            <Text style={styles.mascotHero}>🐶🛁🐱</Text>
            <Text style={styles.heroTitle}>Chào mừng Ba Mẹ đến với Pawfect Care!</Text>
            <Text style={styles.heroDesc}>
              Một chiếc app ấm áp gói trọn Sổ sức khỏe Pet ID, Theo dõi bé đi tắm Spa 5 bước dấu
              chân, Khám thú y và Quầy đồ ăn chống dị ứng cho riêng bé nhà bạn.
            </Text>

            <View style={styles.highlights}>
              <Text style={styles.highlightItem}>🪪 Thẻ Căn Cước Pet ID lật 3D & Vòng cổ QR</Text>
              <Text style={styles.highlightItem}>👨‍👩‍👧 Chế độ &quot;Ba Mẹ Cùng Chăm&quot; đồng bộ cả nhà</Text>
              <Text style={styles.highlightItem}>🦆 Nút kêu chít chít gọi Boss nhìn Camera</Text>
            </View>

            <JellyPawButton
              emoji="🐾"
              label="Bắt đầu đăng nhập ngay"
              onPress={() => setMode('login')}
            />
            <JellyPawButton
              variant="mint"
              emoji="✨"
              label="Tạo tài khoản mới cho Ba Mẹ"
              onPress={() => setMode('register')}
              style={{ marginTop: 10 }}
            />
          </ChubbyCard>
        ) : (
          <ChubbyCard>
            <Text style={styles.mascotHero}>{mode === 'login' ? '🐶💗' : '🐱🎀'}</Text>
            <Text style={styles.heroTitle}>
              {mode === 'login' ? 'Mừng Ba Mẹ quay lại!' : 'Gia nhập đại gia đình Pawfect'}
            </Text>

            {mode === 'register' && (
              <View style={styles.field}>
                <Text style={styles.label}>Họ tên Ba / Mẹ</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Ví dụ: Phạm Thảo Vy"
                  style={styles.input}
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>Số điện thoại hoặc Email</Text>
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="0912345678"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Mật khẩu</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={styles.input}
              />
            </View>

            {loading ? (
              <PawWalkLoader label="Đang mở sổ căn cước các bé cưng..." />
            ) : (
              <JellyPawButton
                emoji="🐾"
                label={mode === 'login' ? 'Vào Nhà Thăm Các Bé' : 'Hoàn Tất Đăng Ký'}
                onPress={mode === 'login' ? handleLogin : handleRegister}
                style={{ marginTop: 8 }}
              />
            )}

            <JellyPawButton
              variant="mint"
              emoji="🔄"
              label={
                mode === 'login'
                  ? 'Chưa có tài khoản? Đăng ký mới'
                  : 'Đã có tài khoản? Đăng nhập'
              }
              onPress={() => setMode(mode === 'login' ? 'register' : 'login')}
              style={{ marginTop: 10 }}
            />
          </ChubbyCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
  },
  content: {
    padding: 20,
    justifyContent: 'center',
    flexGrow: 1,
  },
  mascotHero: {
    fontSize: 52,
    textAlign: 'center',
    marginBottom: 10,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
    textAlign: 'center',
    marginBottom: 8,
  },
  heroDesc: {
    fontSize: 14,
    color: PAWFECT_THEME.colors.textLatte,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 16,
  },
  highlights: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    gap: 8,
    marginBottom: 18,
  },
  highlightItem: {
    fontSize: 13,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    marginBottom: 6,
  },
  input: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: PAWFECT_THEME.radii.input,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: PAWFECT_THEME.colors.textCocoa,
  },
});
