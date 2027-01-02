export class ApiError extends Error {
  code: string; status: number; request: string;
  constructor(status: number, code: string, message: string, request: string) { super(message); this.status = status; this.code = code; this.request = request; }
}

const agent = navigator.userAgent;
const DEVICE = encodeURIComponent(`${/iPhone|iPad/.exec(agent)?.[0] ?? (/Android/.test(agent) ? 'Android' : /Mac/.test(agent) ? 'Mac' : /Windows/.test(agent) ? 'Windows' : 'Computador')}, ${/Edg\//.test(agent) ? 'Edge' : /Firefox\//.test(agent) ? 'Firefox' : /Chrome\/|CriOS\//.test(agent) ? 'Chrome' : 'Safari'}`);

/** O que a tela precisa saber fora do pedido: a sessão acabou, ou falta um código. */
export const hooks = { ended: (_: string) => {}, confirm: async (): Promise<boolean> => false, used: () => {} };

export async function call<T>(path: string, body?: object): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/admin/api/${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-central': '1', 'x-aparelho': DEVICE, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body), cache: 'no-store', credentials: 'same-origin' });
  } catch { throw new ApiError(0, 'rede', 'O servidor não respondeu. Confira se o PC está ligado e se o Tailscale está conectado.', ''); }
  const request = r.headers.get('x-pedido') ?? '';
  const json = await r.json().catch(() => ({})) as T & { erro?: string; mensagem?: string };
  if (r.ok) { hooks.used(); return json; }
  const e = new ApiError(r.status, json.erro ?? 'interno', json.mensagem ?? 'Algo deu errado.', request);
  if (e.code === 'sessao') hooks.ended(e.message);
  throw e;
}
/** Uma ação. Se o servidor pedir confirmação, pergunta o código e tenta de novo. */
export async function act<T = object>(path: string, body: object = {}): Promise<T | null> {
  try { return await call<T>(path, body); } catch (e) {
    if (!(e instanceof ApiError) || e.code !== 'confirmar') throw e;
    return await hooks.confirm() ? call<T>(path, body) : null;
  }
}

// ───────────── O que o servidor devolve ─────────────

export interface Me { id: string; usuario: string; total: boolean; permissoes: string[]; codigos: number; versao: string; inatividade: number; ate: number; endereco: string; alertas: { abertos: number; graves: number }; avisos: boolean }
export type State = 'ativa' | 'suspensa' | 'desativada' | 'bloqueada' | 'bloqueada-familia' | 'familia-suspensa' | 'exclusao';
export interface User { id: string; usuario: string; email: string | null; emailConfirmado: boolean; papel: string; criada: number; vista: number | null; situacao: State; ate: number | null; motivo: string | null; familia: { id: string; nome: string } }
export interface Session { id: string; aparelho: string; tipo: string; ip: string; criada: number; vista: number; conta?: { id: string; usuario: string } }
interface Ref { id: string | null; usuario: string }
export interface AppEvent { id: number; quando: number; evento: string; ok: boolean; quem: Ref | null; alvo: Ref | null; ip: string | null; aparelho: string | null; detalhe: string | null }
export interface TrailEvent { id: number; quando: number; evento: string; ok: boolean; quem: string | null; tipo: string | null; alvo: string | null; nome: string | null; ip: string | null; aparelho: string | null; pedido: string | null; detalhe: string | null }
export interface UserDetail extends User { sessoes: Session[]; espacos: number; responsavel: boolean; atividade: AppEvent[]; historico: TrailEvent[] }
export interface Family { id: string; nome: string; criada: number; pessoas: number; suspensa: number | null; motivo: string | null; responsavel: { id: string; usuario: string } | null }
export interface FamilyDetail extends Family { membros: User[]; atividade: AppEvent[]; historico: TrailEvent[] }
export interface Paged { total: number; pagina: number; porPagina: number }
export interface Point { dia: string; contas: number; novas: number; ativos: number | null }
export interface Overview {
  dias: number; total: number; ativos: number; inativos: number; conectados: number; sessoes: number; impedidos: number; situacoes: Record<State, number>; novos: { hoje: number; semana: number; mes: number };
  familias: number; familiasSuspensas: number; administradores: number; medidoDesde: string | null; serie: Point[];
}
export interface Security {
  dias: number; tipo: string; contagem: Record<string, number>; alvos: { id: string; usuario: string; falhas: number; redes: number; ultima: number }[]; origens: { ip: string; falhas: number; contas: number; ultima: number }[];
  bloqueadas: User[]; eventos: AppEvent[]; mais: boolean;
}
export interface GuardSettings { deteccao: boolean; contencao: boolean; iscas: boolean; perguntas: number; reduzida: number; suspeito: number; alto: number; pausa: number; alertas: 'graves' | 'todos'; guarda: number }
export interface GuardEvent { id: number; quando: number; conta: { id: string; usuario: string | null } | null; sessao: string | null; ip: string | null; aparelho: string | null; categoria: string; regra: string; camada: string; pontos: number; risco: number; nivel: string; acao: string; ferramenta: string | null }
export interface Guard {
  dias: number; tipo: string; ia: { estado: string; modelo: string }; integra: boolean; perguntas: number; respostas: number; corrigidas: number;
  ataques: number; recusadas: number; barradas: number; pausas: number; iscas: number; dados: number; tipos: Record<string, number>; serie: { dia: string; tentativas: number }[];
  contas: { id: string; usuario: string; risco: number; nivel: string; pausa: number | null }[]; ajustes: GuardSettings; limites: Record<string, readonly [number, number]>; eventos: GuardEvent[]; mais: boolean;
}
export interface Alert { id: number; modulo: string; nivel: 'grave' | 'aviso'; pontual: boolean; titulo: string; texto: string; conta: { id: string; usuario: string } | null; admin: string | null; aberto: number; resolvido: number | null; por: string | null }
export interface Subscription { email: string | null; pendente: string | null; graves: boolean; correio: boolean }
export interface Health {
  dias: number; agora: number; no_ar_desde: number; medido_desde: number | null; disponivel: number | null; quedas: { de: number; ate: number }[];
  ultima: { quando: number; cpu: number | null; memoria: number; memoriaTotal: number; processo: number; disco: number; discoTotal: number; banco: number } | null; pedidos: number; erros: number; demora: number | null;
  serie: { quando: number; cpu: number | null; memoria: number | null; disco: number | null; pedidos: number | null; erros: number | null; demora: number | null }[]; verificacoes: { nome: string; estado: 'good' | 'warn' | 'bad' | 'mute'; texto: string }[];
}
export interface Admin { id: string; usuario: string; total: boolean; permissoes: string[]; criada: number; bloqueada: boolean; ultima: number | null; sessoes: Session[] }
export interface Admins { admins: Admin[]; convites: { total: boolean; expira: number; para: string | null }[] }
export interface System {
  versao: string; banco: number; endereco: string; central: string; correio: boolean; problema: string | null; segundaPasta: boolean; chaveDesde: number; backups: { nome: string; dia: string; bytes: number; quando: number }[]; totalBackups: number;
  prazos: { app: { long: { idle: number; absolute: number }; short: { idle: number; absolute: number } }; central: { idle: number; absolute: number; fresh: number; regret: number }; guarda: { audit: number; history: number; closedSession: number } };
}
