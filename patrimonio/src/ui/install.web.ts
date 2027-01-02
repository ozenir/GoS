import { useSyncExternalStore } from 'react';

import type { InstallWay } from './install';

interface InstallEvent extends Event { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> }
const on = typeof window !== 'undefined';
let offer: InstallEvent | null = null;
let done = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

// O navegador avisa uma vez só, e cedo: escuta desde a carga do app.
if (on) {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as InstallEvent; tell(); });
  window.addEventListener('appinstalled', () => { offer = null; done = true; tell(); });
}

const installed = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
/** 'botao': o navegador instala com um toque. 'iphone' e 'menu': só pelo menu dele, e o app mostra o caminho. */
function way(): InstallWay {
  if (installed()) return null;
  if (done) return 'feito';
  if (offer) return 'botao';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  return /Android/.test(ua) ? 'menu' : null;
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useInstall = (): InstallWay => useSyncExternalStore(subscribe, way, () => null);

/** Precisa sair direto do toque. O convite do navegador vale uma vez: recusado, resta o caminho do menu até ele oferecer de novo. */
export async function installApp(): Promise<boolean> {
  const o = offer;
  if (!o) return false;
  offer = null;
  const { outcome } = await o.prompt();
  if (outcome === 'accepted') done = true;
  tell();
  return outcome === 'accepted';
}
