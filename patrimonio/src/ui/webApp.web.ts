import { flushStorage } from '@/core';

/** Abre sem internet e pede ao navegador que não descarte os dados por falta de espaço. */
export function startWebApp(): void {
  if (__DEV__) return;
  navigator.serviceWorker?.register('/sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => false);
  keepFresh();
}

const AWAY = 60_000;
/** Telas com algo que ainda não foi salvo ou que se perderia ao recarregar. */
const BUSY = /^\/(nova|transacao|importar|assistente|simuladores|redefinir|confirmar-email)(\/|$)/;
/** Todos os arquivos da página: o nome de cada um muda com o conteúdo, e o primeiro quase nunca muda. */
const bundle = (html: string) => (html.match(/\/_expo\/static\/js\/web\/[^"'\s]+\.js/g) ?? []).sort().join();

/**
 * Abrir do zero já traz a versão nova. Aqui é a volta de segundo plano, que no celular pode levar dias sem recarregar:
 * se houver versão nova, troca sem avisar, antes do primeiro toque e nunca com algo por salvar. Senão, fica para a próxima volta.
 */
function keepFresh(): void {
  const mine = bundle([...document.querySelectorAll('script[src]')].map((s) => s.outerHTML).join());
  if (!mine) return;
  let left = 0;
  let touched = true;
  let stale = false;
  const free = () => !touched && document.visibilityState === 'visible' && !BUSY.test(window.location.pathname) && !document.querySelector('[aria-modal="true"]')
    && ![...document.querySelectorAll<HTMLInputElement>('input, textarea')].some((x) => x.value);
  const look = async () => {
    if (!stale) {
      // '/index.html' não está no cache do sw.js: a resposta vem sempre de quem publica.
      const r = await fetch('/index.html', { cache: 'no-store' });
      const theirs = r.ok ? bundle(await r.text()) : '';
      stale = !!theirs && theirs !== mine;
    }
    if (!stale || !free()) return;
    await flushStorage();
    if (free()) window.location.reload();
  };
  for (const e of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(e, () => { touched = true; }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { left = Date.now(); return; }
    if (!left || Date.now() - left < AWAY) return;
    touched = false;
    look().catch(() => {});
  });
}

/** Barra de status e bordas do navegador acompanham o tema escolhido no app. */
export function paintBrowser(color: string): void {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', color));
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
}
