import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInvite } from '../src/accounts.ts';
import { createApi } from '../src/api.ts';
import type { Message } from '../src/mail.ts';
import { createPanel } from '../src/panel.ts';
import type { Role } from '../src/policy.ts';
import { openState, type State } from '../src/state.ts';

export const SENHA = 'cavalo-bateria-9';
export const ENDERECO = 'https://pc.exemplo.ts.net';
export interface Reply { status: number; body: any; headers: Headers }
const listen = (s: Server, port = 0) => new Promise<number>((ok) => { s.listen(port, '127.0.0.1', () => ok((s.address() as AddressInfo).port)); });

/** Um navegador (guarda o cookie) ou um celular (guarda a chave), em um endereço de rede próprio. */
export class Aparelho {
  segredo = '';
  readonly url: string; readonly tipo: 'web' | 'app'; readonly ip: string;
  constructor(url: string, tipo: 'web' | 'app', ip: string) { this.url = url; this.tipo = tipo; this.ip = ip; }
  async pedir(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Reply> {
    const auth: Record<string, string> = !this.segredo ? {} : this.tipo === 'web' ? { cookie: `outro=1; __Host-sessao=${this.segredo}` } : { authorization: `Bearer ${this.segredo}` };
    const r = await fetch(this.url + path, {
      method: body === undefined ? 'GET' : 'POST', ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      headers: { 'x-patrimonio': this.tipo, 'x-aparelho': encodeURIComponent(this.tipo === 'web' ? 'Mac, Safari' : 'iPhone'), 'x-forwarded-for': this.ip, ...auth, ...headers },
    });
    const cookie = /__Host-sessao=([^;]*)/.exec(r.headers.get('set-cookie') ?? '')?.[1];
    if (cookie !== undefined) this.segredo = cookie;
    const texto = await r.text();
    const json = texto && r.headers.get('content-type')?.includes('json') ? JSON.parse(texto) : texto;
    if (this.tipo === 'app') this.segredo = r.headers.get('x-nova-chave') ?? json.chave ?? this.segredo;
    return { status: r.status, body: json, headers: r.headers };
  }
  entrar(usuario = 'ana', senha: unknown = SENHA, extra = {}): Promise<Reply> { return this.pedir('/v1/entrar', { usuario, senha, ...extra }); }
}

export async function ambiente(site = '') {
  const dir = mkdtempSync(join(tmpdir(), 'patrimonio-'));
  writeFileSync(join(dir, 'endereco.txt'), ENDERECO);
  const st: State = openState(dir, 'teste', site, join(dir, 'ia.json'));
  const correio: Message[] = [];
  st.mail.transport = async (_, m) => { correio.push(m); };
  // Nenhum teste sai para a internet.
  st.market.read = async () => { throw new Error('sem internet'); };
  const api = createApi(st);
  const url = `http://127.0.0.1:${await listen(api)}`;
  // O painel confere o endereço pela porta: reserva uma livre antes de criar.
  const probe = createApi(st);
  const port = await listen(probe);
  await new Promise((ok) => probe.close(ok));
  const panel = createPanel(st, port);
  const painel = `http://127.0.0.1:${await listen(panel, port)}`;
  let n = 0;
  const aparelho = (tipo: 'web' | 'app' = 'web', ip = `203.0.113.${++n}`) => new Aparelho(url, tipo, ip);
  const org = () => Number(st.db.get('SELECT MIN(id) AS id FROM organizacoes')?.id ?? 0);
  const acao = async (path: string, body?: unknown, chave = st.panelKey) => {
    const r = await fetch(painel + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'x-painel': chave }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: r.status, body: await r.json() as any };
  };
  return {
    dir, st, url, painel, correio, aparelho, acao, org,
    ligarCorreio: () => st.mail.configure({ host: 'smtp.exemplo.com', porta: 465, usuario: 'servidor@exemplo.com', senha: 'senha de app' }).then(() => { correio.length = 0; }),
    /** Cria a conta por convite e devolve o aparelho já conectado. A primeira é a administradora, pelo painel. */
    async conta(usuario = 'ana', papel?: Role, tipo: 'web' | 'app' = 'web', extra = {}, naOrg = 0) {
      const codigo = papel || naOrg ? createInvite(st.db, naOrg || org(), papel ?? 'usuario', Date.now()) : (await acao('/convite', {})).body.codigo;
      const a = aparelho(tipo);
      const r = await a.pedir('/v1/conta', { usuario, senha: SENHA, codigo, ...extra });
      if (r.status !== 200) throw new Error(JSON.stringify(r.body));
      return Object.assign(a, { eu: r.body as { id: string; epoca: string; papel: Role } });
    },
    id: (usuario: string) => String(st.db.get('SELECT uid FROM contas WHERE usuario = ?', usuario)?.uid),
    eventos: () => st.db.all('SELECT evento, resultado FROM auditoria ORDER BY id').map((r) => `${r.evento}:${r.resultado}`),
    fechar() { for (const s of [api, panel]) { s.close(); s.closeAllConnections(); } st.close(); rmSync(dir, { recursive: true, force: true }); },
  };
}
export type Ambiente = Awaited<ReturnType<typeof ambiente>>;
export const enviar = (a: Aparelho & { eu: { epoca: string } }, desde: number, registros: unknown[], extra = {}) => a.pedir('/v1/sincronizar', { epoca: a.eu.epoca, desde, esquema: 1, registros, ...extra });
/** O link vai depois do "#". */
export const doLink = (m: Message | undefined) => m?.button?.url.split('#')[1] ?? '';
export const espere = async <T>(f: () => T | undefined | false): Promise<T> => {
  for (let i = 0; i < 200; i++) { const v = f(); if (v) return v; await new Promise((ok) => setTimeout(ok, 10)); }
  throw new Error('não aconteceu');
};
