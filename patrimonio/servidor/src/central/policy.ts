import { fail } from '../errors.ts';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const CENTRAL = {
  /** Sem uso, a sessão acaba. A tela não faz pedidos sozinha, então deixá-la aberta não conta como uso. */
  idle: 15 * MIN, absolute: 8 * HOUR,
  /** Depois disso, agir pede outro código do autenticador. */
  fresh: 10 * MIN,
  /** Convite feito no painel do PC, e convite feito por um Super Admin. */
  firstInvite: HOUR, invite: DAY,
  /** Prazo para desistir de excluir uma conta. */
  regret: 7 * DAY,
  maxSuspension: 366 * DAY,
  recoveryCodes: 10,
} as const;

/** Mais curto que o do app: aqui são poucas pessoas, e o que se protege é a administração inteira. */
export const CENTRAL_LOCK = {
  pair: { free: 5, max: 60 * MIN, forget: DAY },
  account: { free: 15, max: 30 * MIN, forget: DAY },
  ip: { free: 15, max: 60 * MIN, forget: DAY },
} as const;

/** Módulo e o que se pode fazer nele. Nenhuma permissão dá acesso a finanças: a conexão da Central nem consegue lê-las. */
export const CENTRAL_PERMISSIONS = [
  'visao:ver', 'usuarios:ver', 'usuarios:agir', 'usuarios:excluir', 'familias:ver', 'familias:agir',
  'sessoes:ver', 'sessoes:agir', 'seguranca:ver', 'seguranca:agir', 'auditoria:ver', 'sistema:ver', 'sistema:agir',
] as const;
export type CentralPermission = (typeof CENTRAL_PERMISSIONS)[number];

/** Quem age em um módulo também o vê. */
export function permissionList(v: unknown): CentralPermission[] {
  if (!Array.isArray(v) || v.some((p) => !CENTRAL_PERMISSIONS.includes(p as CentralPermission))) return fail(400, 'permissoes', 'Confira as permissões escolhidas.');
  const all = new Set([...v, ...v.map((p) => `${String(p).split(':')[0]}:ver`)]);
  return CENTRAL_PERMISSIONS.filter((p) => all.has(p));
}
