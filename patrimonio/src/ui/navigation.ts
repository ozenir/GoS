import type { Href } from 'expo-router';

import type { ClassicName } from './icons';

export interface NavItem { key: string; label: string; href: Href; icon: ClassicName; match: string[] }

export const TABS: NavItem[] = [
  { key: 'index', label: 'Início', href: '/', icon: 'house', match: ['/'] },
  { key: 'movimentacoes', label: 'Extrato', href: '/movimentacoes', icon: 'arrow-left-right', match: ['/movimentacoes', '/transacao', '/importar'] },
  { key: 'planejamento', label: 'Planejar', href: '/planejamento', icon: 'target', match: ['/planejamento', '/orcamento', '/metas', '/calendario', '/simuladores', '/saude'] },
  { key: 'patrimonio', label: 'Patrimônio', href: '/patrimonio', icon: 'landmark', match: ['/patrimonio', '/contas', '/cartoes', '/investimentos'] },
  { key: 'mais', label: 'Mais', href: '/mais', icon: 'ellipsis', match: ['/mais', '/assistente', '/plano', '/relatorios', '/relatorio-mensal', '/configuracoes', '/alertas', '/tutorial'] },
];
