/** Prazos, limites e permissões em um lugar só. As razões de cada número estão em SEGURANCA.md. */
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const SESSION = {
  /** Com "Manter conectado" (e no app do celular, onde a chave fica no cofre do sistema). */
  long: { idle: 30 * DAY, absolute: 90 * DAY, rotate: DAY },
  short: { idle: 2 * HOUR, absolute: 12 * HOUR, rotate: HOUR },
  /** Pedidos que já estavam a caminho quando a chave trocou. */
  grace: MIN,
  /** Ações sensíveis pedem a senha de novo depois disso. */
  fresh: 10 * MIN,
  max: 30,
} as const;

export const TICKET = { convite: DAY, senha: 30 * MIN, codigo: DAY, email: DAY } as const;

/** Erros livres; depois a espera dobra a cada erro, até o teto. Sem erros por `forget`, a conta zera. */
export const LOCK = {
  /** Mesma conta e mesmo endereço de rede. */
  pair: { free: 5, max: 60 * MIN, forget: DAY },
  /** Mesma conta, de qualquer lugar. Folga maior para que um estranho não tranque a pessoa do lado de fora. */
  account: { free: 20, max: 15 * MIN, forget: DAY },
  /** Mesmo endereço contra várias contas. */
  ip: { free: 30, max: 60 * MIN, forget: DAY },
} as const;
export interface Lock { readonly free: number; readonly max: number; readonly forget: number }

/** Pedidos por endereço de rede em um minuto. */
export const FLOOD = 300;

export const KEEP = { audit: 184 * DAY, history: 90 * DAY, closedSession: 90 * DAY } as const;

// ───────────── Funções e permissões ─────────────

export type Role = 'administrador' | 'gerente' | 'usuario';
export type Permission =
  | 'dados:proprios' | 'conta:propria'
  | 'usuarios:ver' | 'usuarios:convidar' | 'usuarios:bloquear' | 'usuarios:desconectar'
  | 'usuarios:excluir' | 'papeis:alterar' | 'auditoria:ver';

const OWN: Permission[] = ['dados:proprios', 'conta:propria'];
const MANAGE: Permission[] = [...OWN, 'usuarios:ver', 'usuarios:convidar', 'usuarios:bloquear', 'usuarios:desconectar'];
/** Nenhuma função dá acesso às finanças de outra pessoa nem a um espaço compartilhado: neles só entra quem foi convidado (spaces.ts). */
export const PERMISSIONS: Record<Role, readonly Permission[]> = {
  usuario: OWN,
  gerente: MANAGE,
  administrador: [...MANAGE, 'usuarios:excluir', 'papeis:alterar', 'auditoria:ver'],
};
const LEVEL: Record<Role, number> = { usuario: 0, gerente: 1, administrador: 2 };

export const isRole = (v: unknown): v is Role => typeof v === 'string' && Object.hasOwn(LEVEL, v);
export const can = (role: Role, p: Permission): boolean => PERMISSIONS[role].includes(p);
/** Só se age sobre quem está abaixo; administradores também entre si. */
export const outranks = (actor: Role, target: Role): boolean => LEVEL[actor] > LEVEL[target] || actor === 'administrador';
