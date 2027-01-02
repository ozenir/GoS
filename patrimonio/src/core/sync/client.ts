import { AppState } from 'react-native';
import { create } from 'zustand';
import { emptyData, SCHEMA_VERSION } from '../domain/empty';
import { host, markVisit, sameVisit } from '../platform/host';
import { token } from '../platform/token';
import { systemToday } from '../store/clock';
import { financeStorage, type FinanceStore, type Link, useFinance } from '../store/finance';
import { dropSlot, everyLink, fill, type Slot, slot, type SpaceId, spaceOf, swapTo } from '../store/spaces';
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
interface AccountState {
  phase: 'verificando' | 'pronto'; me: Me | null; notice: string | null;
  /** Nome do espaço que a pessoa acabou de perder, para a tela avisar uma vez. */
  lost?: string | null;
}
export const useAccount = create<AccountState>()(() => ({ phase: host.hosted ? 'verificando' : 'pronto', me: null, notice: null }));

const finance = () => useFinance.getState();
const show = (status: SyncStatus, message: string | null = null) => {
  const s = useSync.getState();
  if (s.status !== status || s.message !== message) useSync.setState({ status, message });
};

// ───────────── Sincronização ─────────────

const sameAccount = (a: Link | null, b: Link | null) => !!a && !!b && a.url === b.url && a.user === b.user && a.epoch === b.epoch;
const send = (link: Link, key: string, registros: Entry[]) =>
  call<SyncReply>(link.url, '/v1/sincronizar', key, { epoca: link.epoch, desde: link.rev, esquema: SCHEMA_VERSION, registros, ...(link.space ? { espaco: link.space.id } : {}) });

/** O que este espaço troca com o servidor. Perfil e tutorial são da pessoa: não vão para o compartilhado. */
function own({ data, link }: Slot): Records {
  const all = split(data);
  if (link.space) for (const k of [...all.keys()]) if (/^(profile|tutorial)\//.test(k)) all.delete(k);
  return all;
}
const pendingIn = (x: Slot) => changes(own(x), x.link.seen);

/** Quem registrou cada lançamento: o servidor diz; o que acabou de sair daqui é de quem está usando. */
function authors(link: Link, entries: readonly Entry[], told?: Record<string, string>): Record<string, string> {
  const by = { ...link.by, ...told };
  for (const [k, v] of entries) {
    if (v === null) delete by[k];
    else if (!told && !link.seen[k] && k.startsWith('transactions/')) by[k] = link.user;
  }
  return by;
}

/** Uma rodada em um espaço: envia o que mudou aqui; se o servidor andou, junta e envia de novo. */
async function round(id: SpaceId): Promise<void> {
  const key = await token.read();
  const showHere: typeof show = (...a) => { if (spaceOf(finance().link) === id) show(...a); };
  for (let turn = 0; turn < 8; turn++) {
    const at = slot(id);
    if (!at) return;
    if (!key) { show('entrar'); return; }
    let { link } = at;
    let out = pendingIn(at);
    // Quem só pode ver não envia. Se algo daqui difere, como no que ficou por enviar antes de o acesso mudar, vale a cópia do servidor.
    const reset = link.space?.access === 'ver' && out.length > 0;
    if (reset) { link = { ...link, rev: 0, seen: {}, by: {} }; out = []; }
    if (out.length) showHere('sincronizando');
    let r: SyncReply;
    try { r = await send(link, key, out); } catch (e) {
      if (!link.space || !(e instanceof ServerError)) throw e;
      if (e.code === 'espaco') { lose(link.space.id); return; }
      const now = slot(id);
      if (e.code !== 'so-ver' || !now) throw e;
      fill(id, { ...now, link: { ...now.link, space: { ...link.space, access: 'ver' } } });
      continue;
    }
    // A espera pode ter durado: a pessoa pode ter saído ou apagado tudo no meio.
    const now = slot(id);
    if (!now || !sameAccount(now.link, at.link)) return;
    const space = link.space && { ...now.link.space!, access: r.acesso ?? link.space.access };
    if (r.situacao === 'restaurado') {
      if (!link.space) { showHere('escolher'); return; }
      // Em um espaço de várias pessoas, cada aparelho devolve o que o servidor perdeu.
      fill(id, { ...now, link: { ...link, space, epoch: r.epoca, rev: 0, seen: {} } });
      continue;
    }
    if (r.situacao === 'em-dia') {
      if (reset) fill(id, { data: join(new Map(), now.data), link: { ...link, space, rev: r.rev } });
      else if (out.length || space?.access !== link.space?.access) {
        fill(id, { ...now, link: { ...link, ...(space ? { space, by: authors(link, out) } : {}), rev: r.rev, seen: remember(link.seen, out) } });
      }
      if (spaceOf(finance().link) === id) useSync.setState({ status: 'em-dia', message: null, lastSync: Date.now() });
      return;
    }
    // Relê os dados: o que a pessoa mudou durante a espera também entra na junção.
    fill(id, {
      data: join(merge(reset ? new Map() : own(now), link.seen, r.registros, r.bases), now.data),
      link: { ...link, ...(space ? { space, by: authors(link, r.registros, r.autores ?? {}) } : {}), rev: r.rev, seen: remember(link.seen, r.registros) },
    });
  }
  throw new ServerError(0, 'Outro aparelho está enviando muitas mudanças. Tentamos de novo em instantes.');
}
/** Primeiro o espaço aberto; depois os guardados que ainda têm algo para enviar. */
async function rounds(): Promise<void> {
  await round(spaceOf(finance().link));
  for (const { link } of finance().shelf) {
    const at = slot(spaceOf(link));
    if (at && pendingIn(at).length) await round(spaceOf(link));
  }
}
/** A pessoa saiu ou foi retirada do espaço, ou ele foi excluído: a cópia sai deste aparelho. */
function lose(id: string, quiet = false): void {
  const name = slot(id)?.link.space?.name;
  if (!name) return;
  const open = spaceOf(finance().link) === id;
  dropSlot(id);
  if (!quiet) useAccount.setState({ lost: name });
  void financeStorage.flush();
  if (open) { useSync.setState({ status: 'aguardando', message: null, lastSync: null }); void syncNow(); }
}

let running: Promise<void> | null = null;
let again = false;
let failures = 0;

/** Uma rodada por vez. Um pedido durante a rodada faz outra em seguida. */
export function syncNow(): Promise<void> {
  if (running) { again = true; return running; }
  if (!useFinance.persist.hasHydrated() || !finance().link || useSync.getState().status === 'escolher') return Promise.resolve();
  running = rounds().then(() => { failures = 0; }, (e: unknown) => {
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
    // Só o que a pessoa mudou: o que a sincronização e a troca de espaço gravam muda o vínculo ou os espaços guardados.
    if (!now.link || now.link !== before.link || now.shelf !== before.shelf) return;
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
  setMe(r, { notice: null });
  // Mesma conta, sessão vencida: continua de onde parou, sem perguntar nada.
  if (sameAccount(old, link)) {
    await token.write(keyOf(r));
    if (!!old?.brief !== !!link.brief) everyLink((l) => ({ ...l, brief: link.brief }));
    show('aguardando');
    await syncNow();
    return 'pronto';
  }
  // No navegador, os dados de outra conta não se misturam com os desta.
  if (host.hosted && old && old.user !== link.user) finance().eraseAll();
  // Daqui em diante é o espaço pessoal que se decide. Os compartilhados continuam guardados se a conta é a mesma.
  swapTo(null);
  if (old && (old.user !== link.user || old.url !== link.url)) useFinance.setState({ shelf: [] });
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
      setMe(me);
      const now = finance().link;
      if (!now || now.user !== me.usuario) await enter(linkOf(host.origin, me, !!now?.brief), me);
    } catch (e) {
      if (e instanceof ServerError && e.status === 401) { if (e.code === 'removida' && finance().link) wipe(e.message); else show('entrar'); }
      // Sem resposta do servidor: quem já tinha entrado continua com a cópia deste aparelho.
    }
    useAccount.setState({ phase: 'pronto' });
  } else if (link) void refreshMe().catch(() => {});
}
export const refreshMe = async (): Promise<Me> => { const me = await authed<Me>('/v1/sessao'); setMe(me); return me; };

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

/** Guarda quem está conectado e acerta os espaços deste aparelho com os que a pessoa tem agora. */
function setMe(me: Me, extra: Partial<AccountState> = {}): void {
  useAccount.setState({ me, ...extra });
  const s = finance();
  if (!me.espacos || s.link?.user !== me.usuario) return;
  for (const link of [s.link, ...s.shelf.map((x) => x.link)]) {
    if (!link.space) continue;
    const e = me.espacos.find((x) => x.id === link.space!.id);
    if (!e) lose(link.space.id);
    else if (e.nome !== link.space.name || e.acesso !== link.space.access) everyLink((l) => (l.space?.id === e.id ? { ...l, space: { id: e.id, name: e.nome, access: e.acesso } } : l));
  }
}

/** Abre outro espaço. Na primeira vez neste aparelho, baixa os dados dele antes de trocar. */
export async function openSpace(id: SpaceId): Promise<void> {
  if (spaceOf(finance().link) === id) return;
  if (!slot(id)) {
    const e = useAccount.getState().me?.espacos?.find((x) => x.id === id);
    const base = slot(null)?.link;
    const key = await token.read();
    if (!e || !base || !key) throw new ServerError(0, 'Não foi possível abrir este espaço agora. Tente de novo com o servidor ligado.');
    const link: Link = { url: base.url, user: base.user, epoch: base.epoch, brief: base.brief, rev: 0, seen: {}, by: {}, space: { id: e.id, name: e.nome, access: e.acesso } };
    const r = await send(link, key, []);
    if (r.situacao === 'restaurado') throw new ServerError(0, 'O servidor voltou de um backup. Abra Conta e segurança para continuar.');
    const registros = r.situacao === 'juntar' ? r.registros : [];
    const data = join(new Map(registros), { ...emptyData(systemToday()), ...only(finance()) });
    if (!sameAccount(slot(null)?.link ?? null, base)) return;
    fill(id, { data, link: { ...link, rev: r.rev, seen: remember({}, registros), by: (r.situacao === 'juntar' && r.autores) || {} } });
  }
  swapTo(id);
  useSync.setState({ status: 'aguardando', message: null, lastSync: null });
  await financeStorage.flush();
  void syncNow();
}
const only = ({ profile, settings, rates }: FinanceStore) => ({ profile, settings, rates });
/** Depois de sair de um espaço por vontade própria. */
export const forgetSpace = (id: string): void => lose(id, true);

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
  // O que é de várias pessoas não fica para trás neste aparelho, e o que falta enviar vai antes.
  if (finance().shelf.length) {
    await syncNow();
    if ([finance().link, ...finance().shelf.map((x) => x.link)].some((l) => l?.space && pendingIn(slot(l.space.id)!).length)) {
      throw new ServerError(0, 'O servidor não respondeu, e há mudanças do espaço compartilhado por enviar. Tente sair quando ele voltar.');
    }
  }
  swapTo(null);
  useFinance.setState({ link: null, shelf: [] });
  useAccount.setState({ me: null });
}

/** Um pedido com a sessão deste aparelho. */
export async function authed<T>(path: string, body?: unknown, timeout?: number): Promise<T> {
  const { link } = finance();
  const key = await token.read();
  if (!link || !key) throw new ServerError(401, 'Entre novamente para continuar.');
  return call<T>(link.url, path, key, body, timeout);
}
/** Apaga a conta e os dados do servidor. No celular, o que está no aparelho fica. */
export async function removeServerAccount(senha: string): Promise<void> {
  await authed('/v1/conta/excluir', { senha });
  if (host.hosted) finance().eraseAll();
  else { swapTo(null); useFinance.setState({ link: null, shelf: [] }); }
  useAccount.setState({ me: null, notice: host.hosted ? 'Sua conta foi excluída.' : null });
}
