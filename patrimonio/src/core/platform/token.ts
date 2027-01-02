import * as SecureStore from 'expo-secure-store';

const KEY = 'patrimonio.servidor';
/** Chave de acesso ao servidor, no cofre do sistema (Keychain/Keystore). */
export const token = {
  read: (): Promise<string | null> => SecureStore.getItemAsync(KEY).catch(() => null),
  write: (v: string): Promise<void> => SecureStore.setItemAsync(KEY, v, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }),
  clear: (): Promise<void> => SecureStore.deleteItemAsync(KEY).catch(() => {}),
};
