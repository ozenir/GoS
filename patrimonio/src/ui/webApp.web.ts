/** Abre sem internet e pede ao navegador que não descarte os dados por falta de espaço. */
export function startWebApp(): void {
  if (__DEV__) return;
  navigator.serviceWorker?.register('/sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => false);
}

/** Barra de status e bordas do navegador acompanham o tema escolhido no app. */
export function paintBrowser(color: string): void {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', color));
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
}
