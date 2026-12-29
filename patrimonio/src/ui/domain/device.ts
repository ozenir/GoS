import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { setDeviceName } from '@/core';

/** Nome que aparece na lista de aparelhos conectados. */
export function nameDevice(): void {
  if (Platform.OS !== 'web') return setDeviceName(Device.modelName ?? (Platform.OS === 'ios' ? 'iPhone' : 'Android'));
  const ua = navigator.userAgent;
  const kind = /iPhone/.test(ua) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Navegador';
  const app = window.matchMedia('(display-mode: standalone)').matches ? 'app' : /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : 'Safari';
  setDeviceName(`${kind}, ${app}`);
}
