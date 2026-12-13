import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Tự động phát hiện địa chỉ IP mạng LAN của máy tính chạy Expo Metro Bundler (VD: 192.168.1.4)
 * để điện thoại iPhone thật quét QR gọi thẳng tới @pawfect/api (port 4000) qua Wi-Fi mà không bị kẹt ở localhost!
 */
export function resolveMobileApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/$/, '');
  }

  if (Platform.OS !== 'web') {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
        .manifest2?.extra?.expoGo?.debuggerHost;

    if (hostUri) {
      const hostIp = hostUri.split(':')[0]?.trim();
      if (hostIp && hostIp !== 'localhost' && hostIp !== '127.0.0.1') {
        return `http://${hostIp}:4000/api`;
      }
    }
  }

  return 'http://localhost:4000/api';
}
