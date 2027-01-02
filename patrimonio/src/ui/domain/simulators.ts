import type { IconName } from '../icons';

export type SimulatorId = 'cenarios' | 'juros-compostos' | 'reserva' | 'independencia' | 'viver-de-renda' | 'renda-passiva' | 'financiamento' | 'dividas' | 'inflacao';

export const SIMULATORS: { id: SimulatorId; title: string; body: string; icon: IconName }[] = [
  { id: 'cenarios', title: 'Três cenários', body: 'Seu patrimônio no futuro, do cauteloso ao otimista', icon: 'chart-line' },
  { id: 'juros-compostos', title: 'Juros compostos', body: 'Quanto um aporte mensal vira com o tempo', icon: 'juros' },
  { id: 'independencia', title: 'Independência financeira', body: 'Quando seu patrimônio paga suas contas', icon: 'sprout' },
  { id: 'viver-de-renda', title: 'Viver de renda', body: 'Quanto tempo seu dinheiro dura', icon: 'por-do-sol' },
  { id: 'reserva', title: 'Reserva de emergência', body: 'Quanto guardar e em quanto tempo', icon: 'boia' },
  { id: 'renda-passiva', title: 'Renda passiva', body: 'Patrimônio necessário para uma renda mensal', icon: 'coins' },
  { id: 'financiamento', title: 'Financiamento', body: 'Price ou SAC: parcelas e juros lado a lado', icon: 'house' },
  { id: 'dividas', title: 'Quitar dívidas', body: 'Avalanche ou bola de neve', icon: 'mountain' },
  { id: 'inflacao', title: 'Inflação', body: 'O que seu dinheiro deixa de comprar', icon: 'inflacao' },
];
