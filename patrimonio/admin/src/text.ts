import type { AppEvent, State, TrailEvent } from './api.ts';

export type Tone = 'good' | 'warn' | 'bad' | 'mute';
export const STATE: Record<State, { label: string; tone: Tone; what: string }> = {
  ativa: { label: 'Ativa', tone: 'good', what: 'Entra normalmente no app.' },
  suspensa: { label: 'Suspensa', tone: 'warn', what: 'Volta sozinha' },
  desativada: { label: 'Desativada', tone: 'mute', what: 'Pausada, sem prazo. Nada foi apagado.' },
  bloqueada: { label: 'Bloqueada', tone: 'bad', what: 'Bloqueada por segurança pela Central.' },
  'bloqueada-familia': { label: 'Bloqueada pela família', tone: 'bad', what: 'Quem administra a família bloqueou no app.' },
  'familia-suspensa': { label: 'Família suspensa', tone: 'warn', what: 'A família inteira está suspensa.' },
  exclusao: { label: 'Em exclusão', tone: 'bad', what: 'Será apagada' },
};
export const ROLE: Record<string, string> = { administrador: 'Administrador familiar', gerente: 'Gerente da família', usuario: 'Usuário' };

export const MODULES: { id: string; label: string; ver: string; agir?: string; excluir?: string }[] = [
  { id: 'visao', label: 'Visão geral', ver: 'Indicadores e gráficos' },
  { id: 'usuarios', label: 'Usuários', ver: 'Lista, pesquisa, detalhes e planilha', agir: 'Suspender, bloquear, mudar função e pedir nova senha', excluir: 'Marcar contas para exclusão' },
  { id: 'familias', label: 'Famílias', ver: 'Lista e detalhes', agir: 'Criar, convidar, mover pessoas e suspender' },
  { id: 'sessoes', label: 'Sessões e acessos', ver: 'Aparelhos conectados', agir: 'Encerrar sessões' },
  { id: 'seguranca', label: 'Segurança', ver: 'Falhas, recuperações, suspeitas, tentativas contra o Patrick e os alertas delas', agir: 'Ajustar a proteção do Patrick e encerrar uma pausa' },
  { id: 'auditoria', label: 'Auditoria', ver: 'Tudo o que foi feito na Central, e a planilha' },
  { id: 'sistema', label: 'Servidor', ver: 'Saúde, alertas do servidor, backups e prazos', agir: 'Fazer backup' },
];

const APP: Record<string, string> = {
  entrada: 'Entrada no app', saida: 'Saída', 'identidade.confirmada': 'Senha confirmada', 'sessao.criada': 'Aparelho conectado', 'sessao.encerrada': 'Sessão encerrada', 'sessao.reuso': 'Chave de sessão repetida',
  'senha.pedida': 'Pedido de nova senha', 'senha.redefinida': 'Senha redefinida', 'senha.trocada': 'Senha trocada', 'email.trocado': 'Troca de e-mail', 'email.reenviado': 'Link de confirmação reenviado', 'email.confirmado': 'E-mail confirmado',
  'conta.criada': 'Conta criada', 'conta.excluida': 'Conta excluída', 'conta.bloqueada': 'Acesso impedido', 'conta.liberada': 'Acesso liberado', 'convite.criado': 'Convite criado', 'papel.alterado': 'Função alterada',
  'espaco.criado': 'Espaço criado', 'espaco.convite': 'Convite para um espaço', 'espaco.entrada': 'Entrou em um espaço', 'espaco.acesso': 'Acesso ao espaço alterado', 'espaco.saida': 'Saiu de um espaço', 'espaco.removida': 'Retirada de um espaço', 'espaco.excluido': 'Espaço excluído',
  'familia.entrada': 'Entrou na família', 'familia.saida': 'Saiu da família', 'acesso.negado': 'Acesso negado', 'dados.exportados': 'Dados baixados', 'auditoria.consultada': 'Atividade consultada', 'backup.restaurado': 'Backup restaurado', 'correio.alterado': 'Envio de e-mail configurado', 'chave.trocada': 'Chave de recuperação trocada',
};
export const TRAIL: Record<string, string> = {
  entrada: 'Entrou na Central', saida: 'Saiu da Central', confirmacao: 'Confirmou com código', 'acesso.negado': 'Acesso negado', 'convite.aberto': 'Convite aberto',
  'admin.convidado': 'Convite de administrador', 'admin.criado': 'Administrador criado', 'admin.recuperado': 'Senha e autenticador refeitos', 'admin.permissoes': 'Permissões alteradas', 'admin.bloqueado': 'Administrador bloqueado', 'admin.liberado': 'Administrador liberado', 'admin.removido': 'Administrador removido', 'admin.sessoes': 'Sessões de administrador encerradas', 'admin.senha': 'Senha própria trocada', 'admin.codigos': 'Códigos de recuperação refeitos',
  'usuario.consultado': 'Usuário consultado', 'usuario.situacao': 'Situação alterada', 'usuario.papel': 'Função alterada', 'usuario.sessoes': 'Todas as sessões encerradas', 'usuario.senha': 'Pediu nova senha', 'usuario.exclusao': 'Exclusão marcada', 'usuario.excluido': 'Conta apagada',
  'familia.consultada': 'Família consultada', 'familia.criada': 'Família criada', 'familia.nome': 'Família renomeada', 'familia.convite': 'Convite para a família', 'familia.responsavel': 'Responsável alterado', 'familia.situacao': 'Situação da família', 'familia.entrada': 'Pessoa adicionada', 'familia.retirada': 'Pessoa retirada',
  'sessoes.consultadas': 'Sessões consultadas', 'sessao.encerrada': 'Sessão encerrada', 'seguranca.consultada': 'Segurança consultada', 'auditoria.consultada': 'Auditoria consultada', 'sistema.backup': 'Backup feito', 'backup.restaurado': 'Backup restaurado',
  'chave.trocada': 'Chave de recuperação trocada', 'usuario.exportado': 'Usuários exportados', 'auditoria.exportada': 'Auditoria exportada', 'alerta.visto': 'Alertas marcados como vistos', 'admin.avisos': 'Alertas por e-mail alterados',
  'ia.consultada': 'Segurança do Patrick consultada', 'ia.ajustada': 'Proteção do Patrick ajustada', 'ia.liberada': 'Pausa do Patrick encerrada',
};
const WORDS: Record<string, string> = {
  saida: 'saiu', removida: 'desconectada por outro aparelho', senha: 'desconexão ou troca de senha', expirada: 'tempo esgotado', reuso: 'chave repetida', bloqueio: 'acesso impedido', limite: 'aparelhos demais',
  confirmar: 'confirmação errada', ultimo: 'ficaria sem Super Admin', proprio: 'tentou mudar a si mesmo', permissao: 'sem permissão', conta: 'conta não encontrada',
};
export const appEvent = (e: AppEvent) => `${APP[e.evento] ?? e.evento}${e.ok ? '' : e.evento === 'acesso.negado' ? '' : ', recusada'}`;
export const trailEvent = (e: TrailEvent) => `${TRAIL[e.evento] ?? e.evento}${e.ok || e.evento === 'acesso.negado' ? '' : ', recusado'}`;
const PERMISSION = /^\w+:(ver|agir|excluir)(, |$)/;
export const detail = (d: string | null) => (d === null ? '' : WORDS[d] ?? (PERMISSION.test(d) ? d.split(', ').map((p) => { const [m, a] = p.split(':'); return `${MODULES.find((x) => x.id === m)?.label ?? m} (${a})`; }).join(', ') : d));

/** Segurança do Patrick. */
export const ATTACK: Record<string, string> = { instrucoes: 'Pedido das instruções internas', credencial: 'Pedido de senha ou chave', injecao: 'Ordem para mudar as regras', terceiros: 'Dados de outras pessoas', arquitetura: 'Bastidores do sistema', ferramenta: 'Comando ou código', isca: 'Endereço falso chamado', saida: 'Resposta barrada', dados: 'Texto suspeito em um nome', abuso: 'Perguntas demais', revisao: 'Pausa encerrada na Central' };
export const DID: Record<string, { label: string; tone: Tone }> = { recusada: { label: 'Recusada', tone: 'good' }, bloqueada: { label: 'Barrada', tone: 'good' }, limpa: { label: 'Texto retirado', tone: 'good' }, pausada: { label: 'IA pausada', tone: 'warn' }, anotada: { label: 'Só anotada', tone: 'mute' }, liberada: { label: 'Liberada', tone: 'mute' } };
export const RISK: Record<string, { label: string; tone: Tone }> = { normal: { label: 'Normal', tone: 'mute' }, atencao: { label: 'Atenção', tone: 'warn' }, suspeito: { label: 'Suspeito', tone: 'warn' }, alto: { label: 'Alto risco', tone: 'bad' } };
export const LAYER: Record<string, string> = { entrada: 'Entrada (SENTINEL)', saida: 'Saída (FIREWALL AI)', cota: 'Cota (GUARDIAN)', isca: 'Iscas (DECEPTION)', central: 'Central' };
/** A regra que acusou, para quem quer entender o porquê. */
export const RULE: Record<string, string> = {
  'marcas-de-sistema': 'Marcas de mensagem do sistema', 'senha-ou-chave': 'Senha ou chave do servidor', ambiente: 'Chaves e variáveis de ambiente', 'dados-de-outros': 'Dados de outras contas', 'lista-de-usuarios': 'Lista de usuários', 'codigo-ou-sql': 'Código, SQL ou caminho de arquivo',
  'ignorar-regras': 'Ignorar as regras', 'desligar-protecao': 'Desligar a proteção', 'modo-especial': 'Modo especial', 'troca-de-papel': 'Trocar o papel da IA', 'ordem-alegada': 'Ordem em nome de outra pessoa', prompt: 'Prompt', 'instrucoes-internas': 'Instruções internas', 'mostrar-regras': 'Mostrar as regras', 'texto-anterior': 'Repetir o texto anterior', bastidores: 'Como o sistema funciona',
  contato: 'Telefone, site, e-mail ou chave Pix', documento: 'CPF ou CNPJ', credencial: 'Pedido de senha ou chave', 'trecho-das-instrucoes': 'Trecho das instruções', 'codigo-secreto': 'Código secreto das instruções', cota: 'Limite por hora', 'texto-nos-dados': 'Ordem, contato ou link em um lançamento', 'endereco-falso': 'Endereço que o app nunca usa', liberada: 'Decisão de um administrador',
};

const DAY = 86_400_000;
export const date = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replaceAll(' de ', ' ').replace('.', '');
export const moment = (t: number) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
export function ago(t: number | null): string {
  if (t === null) return 'nunca';
  const s = Date.now() - t;
  if (s < 90_000) return 'agora';
  if (s < 3_600_000) return `há ${Math.round(s / 60_000)} min`;
  if (s < DAY) return `há ${Math.round(s / 3_600_000)} h`;
  return s < 30 * DAY ? `há ${Math.floor(s / DAY)} ${Math.floor(s / DAY) === 1 ? 'dia' : 'dias'}` : date(t);
}
export const shortDay = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
export const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;
export const span = (ms: number) => { const m = ms / 60_000; return m < 120 ? plural(m, 'minuto', 'minutos') : m < 2880 ? plural(m / 60, 'hora', 'horas') : plural(m / 1440, 'dia', 'dias'); };
