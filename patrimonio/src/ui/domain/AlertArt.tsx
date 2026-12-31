import { useFinance, type SmartAlert } from '@/core';

import { Gauge } from '../charts/Gauge';
import { CategoryTile, ColorIcon, Tile } from '../components/Icon';
import { useTheme } from '../theme';
import { BankBadge } from './Bank';
import { GOAL_KIND } from './format';

const SIZE = 46;

/** Do que o aviso trata: a meta, a categoria, o banco. O id é `assunto:referência` e, às vezes, `:mês`. */
export function AlertArt({ alert }: { alert: SmartAlert }) {
  const { c, cat } = useTheme();
  const [kind, ...rest] = alert.id.split(':');
  const ref = /^\d{4}-\d{2}$/.test(rest[rest.length - 1]) ? rest.slice(0, -1).join(':') : rest.join(':');
  const goal = useFinance((s) => (kind === 'meta' ? s.goals.find((x) => x.id === ref) : undefined));
  const entry = useFinance((s) => (['duplicada', 'incomum', 'assinatura', 'reajuste'].includes(kind) ? s.transactions.find((x) => x.id === ref) : undefined));
  const due = useFinance((s) => (kind === 'atrasado' ? s.scheduled.find((x) => x.id === ref) : undefined));
  const bank = useFinance((s) => (kind === 'fatura' || kind === 'limite' ? s.cards.find((x) => x.id === ref) : kind === 'conexao' || kind === 'consentimento' ? s.connections.find((x) => x.id === ref) : undefined)?.institutionId);

  if (goal) {
    const k = GOAL_KIND[goal.kind];
    return <Gauge full value={goal.target > 0 ? goal.saved / goal.target : 0} size={SIZE} thickness={5} label="" color={cat(k.slot)}><ColorIcon name={k.icon} size={22} color={cat(k.slot)} /></Gauge>;
  }
  if (bank) return <BankBadge institutionId={bank} size={SIZE} />;
  if (entry) return <CategoryTile categoryId={entry.categoryId} transaction={entry} size={SIZE} />;
  if (due?.categoryId) return <CategoryTile categoryId={due.categoryId} size={SIZE} />;
  if (kind === 'orcamento' || kind === 'projecao' || kind === 'categoria') return <CategoryTile categoryId={ref} size={SIZE} />;
  if (kind === 'saldo') return <Tile icon="wallet" color={c.negative} size={SIZE} />;
  if (kind === 'despesas') return <Tile icon="subiu" color={cat(5)} size={SIZE} />;
  if (kind === 'parado') return <Tile icon="pote" color={cat(4)} size={SIZE} />;
  return <Tile icon="bell" color={cat(5)} size={SIZE} />;
}
