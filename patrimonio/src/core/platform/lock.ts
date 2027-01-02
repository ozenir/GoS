import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

/** Biometria com o código do aparelho como alternativa. */
export const lock = {
  /** false na web e em aparelhos sem biometria nem código de bloqueio. */
  async isAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
    } catch {
      return false;
    }
  },
  /** Sem proteção no aparelho não há o que verificar: devolve true para não trancar a pessoa fora do app. */
  async authenticate(): Promise<boolean> {
    if (!(await lock.isAvailable())) return true;
    try {
      const r = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Desbloqueie para ver suas finanças', cancelLabel: 'Cancelar', fallbackLabel: 'Usar código', disableDeviceFallback: false,
      });
      return r.success;
    } catch {
      return false;
    }
  },
};
