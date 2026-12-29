import { host } from '../platform/host';
import { deliverJson, type Exported } from '../platform/exporter';
import { type AuditItem, call, type Device, type Person, type Role, serverUrl } from './api';
import { authed, refreshMe } from './client';

const base = (url: string) => (host.hosted ? host.origin : serverUrl(url));

// Sem sessão: esqueci a senha e links do e-mail
export const requestReset = (url: string, usuario: string): Promise<unknown> => call(base(url), '/v1/senha/esqueci', null, { usuario });
export const resetPassword = (url: string, codigo: string, nova: string): Promise<{ usuario: string }> => call(base(url), '/v1/senha/redefinir', null, { codigo, nova });
export const confirmEmail = (codigo: string): Promise<unknown> => call(host.origin, '/v1/email/confirmar', null, { codigo });

// Minha conta
export const confirmIdentity = (senha: string): Promise<unknown> => authed('/v1/confirmar', { senha });
export const changePassword = (atual: string, nova: string): Promise<unknown> => authed('/v1/senha', { atual, nova }).then(refreshMe);
export const changeEmail = (email: string): Promise<unknown> => authed('/v1/email', { email }).then(refreshMe);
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
