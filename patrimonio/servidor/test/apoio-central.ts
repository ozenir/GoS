import type { AddressInfo } from 'node:net';
import { codeAt, stepOf } from '../src/central/totp.ts';
import { createCentral } from '../src/central/server.ts';
import { ambiente, type Reply, SENHA } from './apoio.ts';

export const REDE = 'https://pc.exemplo.ts.net:8443';
/** O navegador de um administrador, chegando pela rede privada. */
export class Navegador {
  cookie = ''; segredo = ''; codigos: string[] = []; eu: any;
  passo = 0;
  readonly url: string; readonly ip: string;
  constructor(url: string, ip: string) { this.url = url; this.ip = ip; }
  async pedir(caminho: string, corpo?: unknown, cab: Record<string, string | undefined> = {}): Promise<Reply> {
    const todos: Record<string, string | undefined> = {
      'x-central': '1', 'x-aparelho': 'Mac', 'x-forwarded-for': this.ip, 'x-forwarded-host': 'pc.exemplo.ts.net:8443', 'x-forwarded-proto': 'https', 'tailscale-user-login': 'alguem@exemplo.com',
      origin: REDE, ...(this.cookie ? { cookie: `__Host-central=${this.cookie}` } : {}), ...cab,
    };
    const r = await fetch(`${this.url}/admin/api/${caminho}`, { method: corpo === undefined ? 'GET' : 'POST', body: corpo === undefined ? undefined : JSON.stringify(corpo), headers: Object.fromEntries(Object.entries(todos).filter((h): h is [string, string] => h[1] !== undefined)) });
    const cookie = /__Host-central=([^;]*)/.exec(r.headers.get('set-cookie') ?? '')?.[1];
    if (cookie !== undefined) this.cookie = cookie;
    const texto = await r.text();
    return { status: r.status, body: texto && r.headers.get('content-type')?.includes('json') ? JSON.parse(texto) : texto, headers: r.headers };
  }
  /** O próximo código que o autenticador mostraria e que ainda não foi usado. O servidor aceita até um passo adiante. */
  codigo(): string { this.passo = Math.max(stepOf(Date.now()), this.passo + 1); return codeAt(this.segredo, this.passo); }
  async aceitar(caminho: string, usuario = 'chefe', senha = SENHA): Promise<Reply> {
    const codigo = caminho.split('convite=')[1];
    const aberto = await this.pedir('convite', { codigo });
    if (aberto.status !== 200) return aberto;
    this.segredo = aberto.body.segredo;
    this.passo = 0;
    const r = await this.pedir('convite/aceitar', { codigo, usuario, senha, totp: this.codigo() });
    if (r.status === 200) { this.codigos = r.body.codigos; this.eu = r.body.eu; }
    return r;
  }
  entrar(usuario = 'chefe', senha: unknown = SENHA, codigo = this.codigo()): Promise<Reply> { return this.pedir('entrar', { usuario, senha, codigo }); }
}

export async function comCentral() {
  const a = await ambiente();
  const { writeFileSync } = await import('node:fs');
  writeFileSync(`${a.dir}/endereco-central.txt`, REDE);
  const servidor = createCentral(a.st, null);
  const url = await new Promise<string>((ok) => { servidor.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(servidor.address() as AddressInfo).port}`)); });
  let n = 0;
  const navegador = () => new Navegador(url, `100.64.0.${++n}`);
  return {
    ...a, central: url, navegador,
    /** O primeiro Super Admin, pelo painel do PC. */
    async chefe() {
      const c = navegador();
      const r = await c.aceitar((await a.acao('/central', {})).body.caminho);
      if (r.status !== 200) throw new Error(JSON.stringify(r.body));
      return c;
    },
    async administrador(chefe: Navegador, permissoes: string[], usuario = 'auxiliar') {
      const c = navegador();
      const r = await c.aceitar((await chefe.pedir('admin/convidar', { permissoes })).body.caminho, usuario);
      if (r.status !== 200) throw new Error(JSON.stringify(r.body));
      return c;
    },
    trilha: () => a.st.central.all('SELECT evento, resultado, detalhe FROM central_auditoria ORDER BY id').map((r) => `${r.evento}:${r.resultado}${r.detalhe ? `:${r.detalhe}` : ''}`),
    fechar() { servidor.close(); servidor.closeAllConnections(); a.fechar(); },
  };
}
export type ComCentral = Awaited<ReturnType<typeof comCentral>>;
