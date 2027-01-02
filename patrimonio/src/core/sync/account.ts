import { host } from '../platform/host';
import { deliverJson, type Exported } from '../platform/exporter';
import type { SpaceAccess } from '../store/finance';
import { type AuditItem, call, type Device, type Person, type Role, serverUrl, type SharedSpace, type SpaceMember } from './api';
import { authed, forgetSpace, openSpace, refreshMe, syncNow } from './client';

const base = (url: string) => (host.hosted ? host.origin : serverUrl(url));

// Sem sessão: esqueci a senha e links do e-mail
export const requestReset = (url: string, usuario: string): Promise<unknown> => call(base(url), '/v1/senha/esqueci', null, { usuario });
export const resetPassword = (url: string, codigo: string, nova: string): Promise<{ usuario: string }> => call(base(url), '/v1/senha/redefinir', null, { codigo, nova });
export const confirmEmail = (codigo: string): Promise<unknown> => call(host.origin, '/v1/email/confirmar', null, { codigo });

/** Se o servidor envia e-mails. Um servidor antigo não diz: vale como não. */
export const serverSendsMail = async (url: string): Promise<boolean> => (await call<{ correio?: boolean }>(base(url), '/v1/saude', null)).correio ?? false;

// Minha conta
export const confirmIdentity = (senha: string): Promise<unknown> => authed('/v1/confirmar', { senha });
export const changePassword = (atual: string, nova: string): Promise<unknown> => authed('/v1/senha', { atual, nova }).then(refreshMe);
export const changeEmail = (email: string, senha: string): Promise<unknown> => authed('/v1/email', { email, senha }).then(refreshMe);
export const resendEmail = (): Promise<unknown> => authed('/v1/email/reenviar', {}).then(refreshMe);
export const listDevices = async (): Promise<Device[]> => (await authed<{ sessoes: Device[] }>('/v1/sessoes')).sessoes;
export const removeDevice = (id: string): Promise<unknown> => authed('/v1/sessoes/encerrar', { id });
export const removeOtherDevices = (): Promise<unknown> => authed('/v1/sessoes/encerrar-outras', {});
export const exportServerData = async (): Promise<Exported> => deliverJson('patrimonio-meus-dados', await authed('/v1/meus-dados', {}));

export interface AuditPage { eventos: AuditItem[]; mais: boolean }
export const activity = (whole: boolean, before?: number): Promise<AuditPage> => authed(`/v1/${whole ? 'auditoria' : 'atividade'}${before ? `?antes=${before}` : ''}`);

// Pessoas da organização
export const listPeople = async (): Promise<Person[]> => (await authed<{ usuarios: Person[] }>('/v1/usuarios')).usuarios;
export const invitePerson = async (papel: Role): Promise<string> => (await authed<{ codigo: string }>('/v1/usuarios/convidar', { papel })).codigo;
export const setPersonRole = (id: string, papel: Role): Promise<unknown> => authed('/v1/usuarios/papel', { id, papel });
export const blockPerson = (id: string, bloqueada: boolean): Promise<unknown> => authed('/v1/usuarios/bloquear', { id, bloqueada });
export const disconnectPerson = (id: string): Promise<unknown> => authed('/v1/usuarios/desconectar', { id });
export const removePerson = (id: string): Promise<unknown> => authed('/v1/usuarios/excluir', { id });

// Espaços compartilhados
export type SpaceWithPeople = SharedSpace & { pessoas: SpaceMember[] };
export const listSpaces = async (): Promise<SpaceWithPeople[]> => (await authed<{ espacos: SpaceWithPeople[] }>('/v1/espacos')).espacos;
/** Cria, ou entra com um código, e já abre. */
const enterSpace = async (path: string, body: object): Promise<SharedSpace> => {
  const e = await authed<SharedSpace>(path, body);
  await refreshMe();
  await openSpace(e.id);
  return e;
};
export const createSpace = (nome: string): Promise<SharedSpace> => enterSpace('/v1/espacos/criar', { nome });
export const joinSpace = (codigo: string): Promise<SharedSpace> => enterSpace('/v1/espacos/entrar', { codigo });
export const renameSpace = (id: string, nome: string): Promise<unknown> => authed('/v1/espacos/renomear', { id, nome }).then(refreshMe);
export const inviteToSpace = (id: string, acesso: SpaceAccess): Promise<{ codigo: string; contaNova: boolean }> => authed('/v1/espacos/convidar', { id, acesso });
export const setSpaceAccess = (id: string, pessoa: string, acesso: SpaceAccess): Promise<unknown> => authed('/v1/espacos/acesso', { id, pessoa, acesso }).then(refreshMe);
export const removeFromSpace = (id: string, pessoa: string): Promise<unknown> => authed('/v1/espacos/remover', { id, pessoa });
/** O que falta enviar vai antes: depois de sair, este aparelho não pode mais gravar lá. */
export const leaveSpace = async (id: string): Promise<void> => { await syncNow(); await authed('/v1/espacos/sair', { id }); forgetSpace(id); await refreshMe(); };
export const deleteSpace = async (id: string): Promise<void> => { await authed('/v1/espacos/excluir', { id }); forgetSpace(id); await refreshMe(); };
