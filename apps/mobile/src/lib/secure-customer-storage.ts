import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  AuthTokensResponseDto,
  CustomerAddressDto,
  UpdateCustomerProfileInput,
} from '@pawfect/shared';

const KEY_SESSION = 'pawfect_secure_session_v130';
const KEY_PROFILE_EXTRAS = 'pawfect_secure_profile_extras_v130';

export interface StoredCustomerExtras {
  defaultBranchId: string | null;
  defaultBranchName: string | null;
  notifyMedication: boolean;
  notifySmartPantry: boolean;
  notifySpaRealtime: boolean;
  savedAddresses: CustomerAddressDto[];
}

async function setItemSafe(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItemSafe(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItemSafe(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function persistMobileAuthSession(session: AuthTokensResponseDto): Promise<void> {
  await setItemSafe(KEY_SESSION, JSON.stringify(session));
}

export async function loadMobileAuthSession(): Promise<AuthTokensResponseDto | null> {
  try {
    const raw = await getItemSafe(KEY_SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as AuthTokensResponseDto;
  } catch {
    return null;
  }
}

export async function clearMobileAuthSession(): Promise<void> {
  await deleteItemSafe(KEY_SESSION);
}

export async function persistCustomerExtras(extras: StoredCustomerExtras): Promise<void> {
  await setItemSafe(KEY_PROFILE_EXTRAS, JSON.stringify(extras));
}

export async function loadCustomerExtras(): Promise<StoredCustomerExtras | null> {
  try {
    const raw = await getItemSafe(KEY_PROFILE_EXTRAS);
    if (!raw) return null;
    return JSON.parse(raw) as StoredCustomerExtras;
  } catch {
    return null;
  }
}

export function applyProfilePatchLocally(
  current: StoredCustomerExtras,
  patch: UpdateCustomerProfileInput,
  branchNameLookup?: string | null,
): StoredCustomerExtras {
  return {
    ...current,
    ...(patch.defaultBranchId !== undefined
      ? {
          defaultBranchId: patch.defaultBranchId || null,
          defaultBranchName: branchNameLookup ?? current.defaultBranchName,
        }
      : {}),
    ...(patch.notifyMedication !== undefined ? { notifyMedication: patch.notifyMedication } : {}),
    ...(patch.notifySmartPantry !== undefined
      ? { notifySmartPantry: patch.notifySmartPantry }
      : {}),
    ...(patch.notifySpaRealtime !== undefined
      ? { notifySpaRealtime: patch.notifySpaRealtime }
      : {}),
  };
}
