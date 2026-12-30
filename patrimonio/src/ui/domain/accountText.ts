import type { AuditItem, Role } from '@/core';

import type { IconName } from '../icons';

export const ROLE: Record<Role, { label: string; can: string }> = {
  usuario: { label: 'Usuário', can: 'Cuida só das próprias finanças e da própria conta.' },
  gerente: { label: 'Gerente', can: 'Também convida, bloqueia e desconecta usuários.' },
  administrador: { label: 'Administrador', can: 'Também muda funções, exclui contas e vê a auditoria.' },
};
const EVENTS: Record<string, [IconName, string, string?]> = {
  entrada: ['lock-open', 'Entrou', 'Tentativa de entrar recusada'],
  saida: ['log-out', 'Saiu'],
  'identidade.confirmada': ['shield-check', 'Confirmou a senha'],
  'sessao.criada': ['smartphone', 'Aparelho conectado'],
  'sessao.encerrada': ['unlink', 'Sessão encerrada'],
  'sessao.reuso': ['triangle-alert', 'Chave repetida', 'Sessão encerrada por suspeita de cópia'],
  'senha.pedida': ['mail', 'Pediu para recuperar a senha', 'Pedido de recuperação sem envio'],
  'senha.redefinida': ['key-round', 'Senha redefinida'],
  'senha.trocada': ['key-round', 'Senha trocada'],
  'email.trocado': ['mail', 'E-mail alterado'],
  'email.reenviado': ['mail', 'Link de confirmação reenviado'],
  'email.confirmado': ['mail', 'E-mail confirmado'],
  'conta.criada': ['users', 'Conta criada'],
  'conta.excluida': ['trash-2', 'Conta excluída'],
  'conta.bloqueada': ['ban', 'Conta bloqueada'],
  'conta.liberada': ['lock-open', 'Conta liberada'],
  'convite.criado': ['send', 'Convite criado'],
  'papel.alterado': ['sliders-horizontal', 'Função alterada'],
  'acesso.negado': ['ban', 'Acesso negado', 'Acesso negado'],
  'dados.exportados': ['download', 'Dados baixados'],
  'auditoria.consultada': ['search', 'Auditoria consultada'],
  'backup.restaurado': ['history', 'Backup restaurado'],
  'espaco.criado': ['house', 'Espaço compartilhado criado'],
  'espaco.convite': ['send', 'Convite para um espaço'],
  'espaco.entrada': ['house', 'Entrou em um espaço'],
  'espaco.acesso': ['sliders-horizontal', 'Acesso ao espaço alterado'],
  'espaco.saida': ['log-out', 'Saiu de um espaço'],
  'espaco.removida': ['unlink', 'Pessoa retirada de um espaço'],
  'espaco.excluido': ['trash-2', 'Espaço excluído'],
  'familia.entrada': ['users', 'Entrou na família'],
  'familia.saida': ['log-out', 'Saiu da família'],
  'correio.alterado': ['settings', 'Envio de e-mail configurado'],
};
const PERMISSION: Record<string, string> = {
  'usuarios:ver': 'ver usuários', 'usuarios:convidar': 'convidar', 'usuarios:bloquear': 'bloquear conta', 'usuarios:desconectar': 'encerrar sessões', 'usuarios:excluir': 'excluir conta', 'papeis:alterar': 'mudar função', 'auditoria:ver': 'ver auditoria',
};
const MOTIVE: Record<string, string> = {
  saida: 'saiu', removida: 'desconectado por outro aparelho', senha: 'senha trocada ou desconexão', expirada: 'tempo esgotado', reuso: 'chave repetida', bloqueio: 'conta bloqueada', limite: 'aparelhos demais',
};
/** Detalhes vêm em código do servidor; aqui viram português. */
const ACCESS: Record<string, string> = { dono: 'responsável', editar: 'vê e lança', ver: 'só vê' };
export const detailText = (d: string | null): string | null => (d ? PERMISSION[d] ?? MOTIVE[d] ?? d.replace(/^(dono|editar|ver)\b|\b(dono|editar|ver)$/g, (a) => ACCESS[a]).replace(/\b(usuario|gerente|administrador)\b/g, (r) => ROLE[r as Role].label.toLowerCase()) : null);
export function eventText(e: AuditItem): { icon: IconName; title: string } {
  const [icon, ok, failed] = EVENTS[e.evento] ?? (['info', e.evento] as [IconName, string]);
  return { icon, title: e.ok ? ok : failed ?? `${ok}, sem sucesso` };
}
