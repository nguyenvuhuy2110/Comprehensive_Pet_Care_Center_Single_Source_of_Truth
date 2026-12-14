import type { StyleProp, ViewStyle } from 'react-native';

declare module 'react-native-safe-area-context' {
  export interface NativeSafeAreaViewProps {
    style?: StyleProp<ViewStyle>;
  }
}
