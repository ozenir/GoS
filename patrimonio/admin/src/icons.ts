// A Central usa a mesma família de ícones do app. Aqui, só o nome que cada um tem nela.
import { ART, type Art, type ArtName } from '../../src/ui/icons/art.ts';

const NAMES = {
  visao: 'painel',
  usuarios: 'users',
  familias: 'casa-nossa',
  admins: 'admin',
  permissoes: 'key-round',
  sessoes: 'aparelhos',
  seguranca: 'shield-check',
  auditoria: 'registro',
  sistema: 'settings',
  alertas: 'bell',
  saude: 'medidor',
  menu: 'menu',
  fechar: 'x',
  sair: 'log-out',
  busca: 'search',
  volta: 'chevron-left',
  vai: 'chevron-right',
  ok: 'circle-check',
  alerta: 'triangle-alert',
  info: 'info',
  proibido: 'ban',
  relogio: 'clock',
  lixo: 'trash-2',
  copiar: 'copy',
  atualizar: 'refresh-cw',
  mais: 'plus',
  escudo: 'shield-check',
  baixar: 'download',
  pausa: 'pausa',
  conta: 'pessoa',
  aberto: 'lock-open',
} as const satisfies Record<string, ArtName>;

export type IconName = keyof typeof NAMES;
export const artOf = (name: IconName): Art => ART[NAMES[name]];
