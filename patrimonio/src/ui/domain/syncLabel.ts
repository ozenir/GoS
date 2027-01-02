import type { SyncStatus } from '@/core';

import type { IconName } from '../icons';

type Tone = 'positive' | 'negative' | 'warning' | 'secondary';
export const SYNC: Record<SyncStatus, { short: string; label: string; icon: IconName; tone: Tone }> = {
  aguardando: { short: 'Conectando', label: 'Conectando ao servidor', icon: 'refresh-cw', tone: 'secondary' },
  sincronizando: { short: 'Enviando', label: 'Enviando suas mudanças', icon: 'refresh-cw', tone: 'secondary' },
  'em-dia': { short: 'Em dia', label: 'Tudo em dia', icon: 'circle-check', tone: 'positive' },
  'sem-conexao': { short: 'Sem conexão', label: 'Servidor sem resposta', icon: 'circle-alert', tone: 'warning' },
  entrar: { short: 'Entrar de novo', label: 'Entre de novo para continuar', icon: 'lock', tone: 'warning' },
  escolher: { short: 'Precisa de você', label: 'O servidor voltou de um backup', icon: 'circle-alert', tone: 'warning' },
  erro: { short: 'Com problema', label: 'A sincronização parou', icon: 'circle-alert', tone: 'negative' },
};
