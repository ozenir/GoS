import { AppState } from 'react-native';
import { create } from 'zustand';
import { emptyData, SCHEMA_VERSION } from '../domain/empty';
import { host, markVisit, sameVisit } from '../platform/host';
import { token } from '../platform/token';
import { systemToday } from '../store/clock';
import { financeStorage, type FinanceStore, type Link, useFinance } from '../store/finance';
import { call, type Me, ServerError, serverUrl, type SignedIn, type SyncReply } from './api';
import { changes, type Entry, join, merge, type Records, remember, split } from './records';

export type SyncStatus =
  | 'aguardando' | 'sincronizando' | 'em-dia'
  | 'sem-conexao'
  /** A sessão acabou: precisa da senha de novo. */
  | 'entrar'
  /** O servidor voltou de um backup: a pessoa escolhe de onde continuar. */
  | 'escolher'
  | 'erro';
interface SyncState { status: SyncStatus; lastSync: number | null; message: string | null }
export const useSync = create<SyncState>()(() => ({ status: 'aguardando', lastSync: null, message: null }));

/** `me` só existe depois de falar com o servidor; sem internet, o app segue com o que já está neste aparelho. */
interface AccountState { phase: 'verificando' | 'pronto'; me: Me | null; notice: string | null }
export const useAccount = create<AccountState>()(() => ({ phase: host.hosted ? 'verificando' : 'pronto', me: null, notice: null }));

const finance = () => useFinance.getState();
const show = (status: SyncStatus, message: string | null = null) => {
  const s = useSync.getState();
  if (s.status !== status || s.message !== message) useSync.setState({ status, message });
};

// ───────────── Sincronização ─────────────

const sameLink = (a: Link | null, b: Link | null) => !!a && !!b && a.url === b.url && a.user === b.user && a.epoch === b.epoch;
const send = (link: Link, key: string, registros: Entry[]) =>
  call<SyncReply>(link.url, '/v1/sincronizar', key, { epoca: link.epoch, desde: link.rev, esquema: SCHEMA_VERSION, registros });

/** Uma rodada: envia o que mudou aqui; se o servidor andou, junta e envia de novo. */
async function round(): Promise<void> {
  const key = await token.read();
  for (let turn = 0; turn < 8; turn++) {
    const { link } = finance();
    if (!link) return;
    if (!key) { show('entrar'); return; }
    const out = changes(split(finance()), link.seen);
    if (out.length) show('sincronizando');
    const r = await send(link, key, out);
    // A espera pode ter durado: a pessoa pode ter saído ou apagado tudo no meio.
    const now = finance();
    if (!sameLink(now.link, link)) return;
    if (r.situacao === 'restaurado') { show('escolher'); return; }
    if (r.situacao === 'em-dia') {
      if (out.length) useFinance.setState({ link: { ...link, rev: r.rev, seen: remember(link.seen, out) } });
      useSync.setState({ status: 'em-dia', message: null, lastSync: Date.now() });
      return;
    }
    // Relê os dados: o que a pessoa mudou durante a espera também entra na junção.
    const joined = join(merge(split(now), link.seen, r.registros, r.bases), now);
    useFinance.setState({ ...joined, link: { ...link, rev: r.rev, seen: remember(link.seen, r.registros) } });
  }
  throw new ServerError(0, 'Outro aparelho está enviando muitas mudanças. Tentamos de novo em instantes.');
}

let running: Promise<void> | null = null;
let again = false;
let failures = 0;

/** Uma rodada por vez. Um pedido durante a rodada faz outra em seguida. */
export function syncNow(): Promise<void> {
  if (running) { again = true; return running; }
  if (!useFinance.persist.hasHydrated() || !finance().link || useSync.getState().status === 'escolher') return Promise.resolve();
  running = round().then(() => { failures = 0; }, (e: unknown) => {
    failures++;
    const status = e instanceof ServerError ? e.status : -1;
    if (status === 401 && (e as ServerError).code === 'removida') wipe((e as Error).message);
    else if (status === 401) { void token.clear(); show('entrar'); }
    else if (status === 0 || status === 429 || status >= 500) show('sem-conexao', (e as Error).message);
    else show('erro', status > 0 ? (e as Error).message : 'Os dados do servidor não puderam ser lidos neste aparelho. Atualize o app e tente de novo.');
  }).finally(() => {
    running = null;
    if (again) { again = false; void syncNow(); }
  });
  return running;
}

/** Desconectado por outro aparelho, como quando este foi perdido: a cópia dos dados sai daqui. */
function wipe(message: string): void {
  finance().eraseAll();
  useAccount.setState({ me: null, notice: `${message} Os dados que estavam nele foram apagados.` });
}

const POLL = 20_000;
/** Ao abrir, ao voltar ao app, logo depois de cada mudança e, com o app aberto, a cada 20 s. */
export function watchSync(): () => void {
  let soon: ReturnType<typeof setTimeout> | undefined;
  let last = 0;
  const go = () => { last = Date.now(); void syncNow(); };
  const open = () => { void resume().then(go); };
  const offHydrate = useFinance.persist.onFinishHydration(open);
  const offStore = useFinance.subscribe((now: FinanceStore, before: FinanceStore) => {
    // "Apagar tudo" e a demonstração desfazem o vínculo sem mexer no que está no servidor.
    if (before.link && !now.link) { void forget(before.link); return; }
    if (!now.link || now.link !== before.link) return;
    clearTimeout(soon);
    soon = setTimeout(go, 1500);
  });
  const app = AppState.addEventListener('change', (s) => { if (s === 'active' || s === 'background') { clearTimeout(soon); go(); } });
  const timer = setInterval(() => {
    // Sem resposta, espaça as tentativas até uma por minuto.
    if (AppState.currentState === 'active' && Date.now() - last >= Math.min(POLL * (failures + 1), 60_000) - 500) go();
  }, POLL);
  if (useFinance.persist.hasHydrated()) open();
  return () => { offHydrate(); offStore(); app.remove(); clearInterval(timer); clearTimeout(soon); };
}

// ───────────── Entrar e sair ─────────────

export interface Credentials { url: string; user: string; password: string; code?: string; email?: string; keep?: boolean }
export type SignInMode = 'entrar' | 'conta';
/** De onde continuar quando os dois lados têm dados. */
export type Choice = 'servidor' | 'juntar';

let pending: { link: Link; key: string } | null = null;

const hasData = () => {
  const s = finance();
  return s.profile.onboarded && !s.demo && [...split(s).keys()].some((k) => !k.startsWith('profile/') && !k.startsWith('tutorial/'));
};

async function start(link: Link, key: string, choice: Choice | null): Promise<void> {
  const s = finance();
  const fresh = { ...link, rev: 0, seen: {} };
  if (choice === 'juntar' || (link.rev === 0 && hasData())) {
    await token.write(key);
    useFinance.setState({ link: fresh });
  } else if (link.rev === 0) {
    await token.write(key);
    // Demonstração não vai para o servidor: a conta nova começa limpa.
    if (s.demo || !s.profile.onboarded) s.startEmpty(s.profile.name || link.user[0].toUpperCase() + link.user.slice(1));
    useFinance.setState({ link: fresh });
  } else {
    const r = await send(fresh, key, []);
    if (r.situacao !== 'juntar') throw new ServerError(0, 'O servidor mudou durante a entrada. Tente de novo.');
    const records: Records = new Map(r.registros);
    const joined = join(records, { ...emptyData(systemToday()), rates: s.rates, settings: { ...s.settings, tutorial: undefined } });
    await token.write(key);
    useFinance.setState({ ...joined, link: { ...link, rev: r.rev, seen: remember({}, r.registros) } });
  }
  await financeStorage.flush();
  useSync.setState({ status: 'aguardando', message: null, lastSync: null });
  await syncNow();
}

const keyOf = (r: SignedIn) => r.chave ?? 'cookie';
const linkOf = (url: string, me: Me, brief?: boolean): Link => ({ url, user: me.usuario, epoch: me.epoca, rev: me.rev, seen: {}, ...(brief ? { brief } : {}) });

/** 'escolher' quando há dados aqui e no servidor: nada muda até `choose`. */
export async function signIn(mode: SignInMode, c: Credentials): Promise<'pronto' | 'escolher'> {
  const url = host.hosted ? host.origin : serverUrl(c.url);
  if (!c.password || !c.user.trim()) throw new ServerError(400, 'Preencha o usuário e a senha.');
  const body = mode === 'entrar' ? { usuario: c.user, senha: c.password, manter: !!c.keep } : { usuario: c.user, senha: c.password, codigo: c.code, email: c.email?.trim() ?? '', manter: !!c.keep };
  const r = await call<SignedIn>(url, mode === 'entrar' ? '/v1/entrar' : '/v1/conta', null, body);
  return enter(linkOf(url, r, host.hosted && !c.keep), r);
}
async function enter(link: Link, r: SignedIn): Promise<'pronto' | 'escolher'> {
  const old = finance().link;
  markVisit();
  useAccount.setState({ me: r, notice: null });
  // Mesma conta, sessão vencida: continua de onde parou, sem perguntar nada.
  if (sameLink(old, link)) {
    await token.write(keyOf(r));
    if (!!old?.brief !== !!link.brief) useFinance.setState({ link: { ...old!, brief: link.brief } });
    show('aguardando');
    await syncNow();
    return 'pronto';
  }
  // No navegador, os dados de outra conta não se misturam com os desta.
  if (host.hosted && old && old.user !== link.user) finance().eraseAll();
  if (r.rev > 0 && hasData()) { pending = { link, key: keyOf(r) }; return 'escolher'; }
  await start(link, keyOf(r), null);
  return 'pronto';
}

/** Ao abrir no endereço do servidor: descobre se a sessão do cookie ainda vale. */
async function resume(): Promise<void> {
  const { link } = finance();
  if (host.hosted && link?.brief && !sameVisit()) finance().eraseAll();
  if (host.hosted) {
    try {
      const me = await call<Me>(host.origin, '/v1/sessao', null);
      useAccount.setState({ me });
      const now = finance().link;
      if (!now || now.user !== me.usuario) await enter(linkOf(host.origin, me, !!now?.brief), me);
    } catch (e) {
      if (e instanceof ServerError && e.status === 401) { if (e.code === 'removida' && finance().link) wipe(e.message); else show('entrar'); }
      // Sem resposta do servidor: quem já tinha entrado continua com a cópia deste aparelho.
    }
    useAccount.setState({ phase: 'pronto' });
  } else if (link) void refreshMe().catch(() => {});
}
export const refreshMe = async (): Promise<Me> => { const me = await authed<Me>('/v1/sessao'); useAccount.setState({ me }); return me; };

export async function choose(choice: Choice): Promise<void> {
  if (pending) {
    const p = pending;
    await start(p.link, p.key, choice);
    pending = null;
    return;
  }
  // O servidor foi restaurado: mesma sessão, contagem nova.
  const { link } = finance();
  const key = await token.read();
  if (!link || !key) { show('entrar'); return; }
  const r = await send({ ...link, epoch: '-', rev: 0 }, key, []);
  await start({ ...link, epoch: r.epoca, rev: r.rev }, key, choice);
}
/** Desiste de entrar: encerra a sessão que ficou aberta à espera da escolha. */
export function cancelChoice(): void {
  if (pending) void call(pending.link.url, '/v1/sair', pending.key, {}).catch(() => {});
  pending = null;
}

async function forget(link: Link): Promise<void> {
  const key = await token.read();
  await token.clear();
  useSync.setState({ status: 'aguardando', message: null, lastSync: null });
  if (!host.hosted && key) await call(link.url, '/v1/sair', key, {}).catch(() => {});
}
/**
 * No celular, os dados continuam no aparelho e no servidor; só param de conversar.
 * No navegador, que pode ser de outra pessoa, o que falta é enviado e a cópia sai daqui.
 */
export async function signOut(): Promise<void> {
  if (host.hosted) {
    await syncNow();
    if (useSync.getState().status === 'sem-conexao') throw new ServerError(0, 'O servidor não respondeu, e suas últimas mudanças ainda não foram enviadas. Tente sair quando ele voltar.');
    await call(host.origin, '/v1/sair', null, {}).catch((e: unknown) => { if (!(e instanceof ServerError) || e.status !== 401) throw e; });
    finance().eraseAll();
    useAccount.setState({ me: null, notice: null });
    return;
  }
  useFinance.setState({ link: null });
  useAccount.setState({ me: null });
}

/** Um pedido com a sessão deste aparelho. */
export async function authed<T>(path: string, body?: unknown): Promise<T> {
  const { link } = finance();
  const key = await token.read();
  if (!link || !key) throw new ServerError(401, 'Entre novamente para continuar.');
  return call<T>(link.url, path, key, body);
}
/** Apaga a conta e os dados do servidor. No celular, o que está no aparelho fica. */
export async function removeServerAccount(senha: string): Promise<void> {
  await authed('/v1/conta/excluir', { senha });
  if (host.hosted) finance().eraseAll();
  else useFinance.setState({ link: null });
  useAccount.setState({ me: null, notice: host.hosted ? 'Sua conta foi excluída.' : null });
}
