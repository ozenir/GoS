import type { AlertSeverity, DateISO, FinanceData, SmartAlert } from '../types';
import { budgetSummary } from './budget';
import { lowestBalance } from './calendar';
import { cardSummary } from './cards';
import { institutionById } from './categories';
import { addDays, dayInMonth, dayOf, diffDays, monthOf, monthStart } from './dates';
import { formatDateAt } from './format';
import { goalProgress } from './goals';
import { findDuplicates, findRecurring, findSubscriptions, findUnusual, median } from './insights';
import { accountBalances, categoryTotals, fullMonthsWithData, monthlyAverages, totals } from './ledger';
import { formatMoney, formatPct } from './money';

const RANK: Record<AlertSeverity, number> = { critico: 0, atencao: 1, info: 2 };

/** Alertas do momento, do mais grave ao mais leve. Os ids são estáveis para permitir descartar. */
export function smartAlerts(data: FinanceData, today: DateISO): SmartAlert[] {
  const out: SmartAlert[] = [];
  const add = (severity: AlertSeverity, id: string, title: string, body: string, href?: string) => out.push({ id, severity, title, body, href });
  const month = monthOf(today);
  const date = (d: DateISO) => formatDateAt(d, 'curta', today).slice(0, 5);
  const avg = monthlyAverages(data.transactions, today);

  if (data.accounts.some((a) => !a.archived)) {
    const low = lowestBalance(data, today, 30);
    if (low.balance < 0) {
      add('critico', `saldo:${month}`, 'Saldo pode ficar negativo',
        low.date === today ? `Com as contas em aberto, faltam ${formatMoney(-low.balance)} hoje.`
          : `A previsão para ${date(low.date)} é de ${formatMoney(low.balance)}. Antecipe receitas ou adie gastos.`, '/calendario');
    }
  }

  for (const card of data.cards) {
    const s = cardSummary(data, card, today);
    if (s.current.status === 'vencida') {
      add('critico', `fatura:${card.id}:${s.current.month}`, `Fatura ${card.name} vencida`,
        `${formatMoney(s.current.total)} venceram em ${date(s.current.dueDate)}. Pague logo para reduzir os juros.`, `/cartoes/${card.id}`);
    } else if (s.current.status === 'fechada' && diffDays(today, s.current.dueDate) <= 7) {
      const days = diffDays(today, s.current.dueDate);
      add('atencao', `fatura:${card.id}:${s.current.month}`, `Fatura ${card.name} vence ${days === 0 ? 'hoje' : days === 1 ? 'amanhã' : `em ${days} dias`}`,
        `Valor de ${formatMoney(s.current.total)}.`, `/cartoes/${card.id}`);
    }
    if (s.usedPct >= 0.8) {
      add(s.usedPct >= 0.95 ? 'critico' : 'atencao', `limite:${card.id}:${month}`, `Limite do ${card.name} quase no fim`,
        `${formatPct(s.usedPct, 0)} usado. Restam ${formatMoney(Math.max(0, s.available))}.`, `/cartoes/${card.id}`);
    }
  }

  for (const l of budgetSummary(data, month, today).lines) {
    if (l.status === 'estourado') {
      add('atencao', `orcamento:${l.category.id}:${month}`, `${l.category.name} acima do orçamento`,
        `Você gastou ${formatMoney(l.spent)} de ${formatMoney(l.budget)}, ${formatPct(l.usedPct - 1, 0)} a mais.`, '/orcamento');
    } else if (l.projected > l.budget * 1.05) {
      add('info', `projecao:${l.category.id}:${month}`, `${l.category.name} deve passar do orçamento`,
        `No ritmo atual, o mês fecha em ${formatMoney(l.projected)}, contra ${formatMoney(l.budget)} previstos.`, '/orcamento');
    }
  }

  // Aumento anormal: mesmos dias dos três meses anteriores, com histórico suficiente.
  const past = fullMonthsWithData(data.transactions, today, 3);
  if (past.length >= 3 && dayOf(today) >= 7) {
    const spent = totals(data.transactions, monthStart(month), today).expense;
    const usual = past.map((m) => totals(data.transactions, monthStart(m), dayInMonth(m, dayOf(today))).expense);
    const mean = usual.reduce((a, b) => a + b, 0) / usual.length;
    if (mean > 0 && spent > mean * 1.25 && spent - mean > 20_000) {
      add('atencao', `despesas:${month}`, 'Despesas acima do normal',
        `Até hoje foram ${formatMoney(spent)}, ${formatPct(spent / mean - 1, 0)} acima da média do mesmo período nos últimos meses.`, '/movimentacoes');
    }
    const totalsNow = categoryTotals(data.transactions, monthStart(month), today);
    const budgeted = new Set(data.budgets.map((b) => b.categoryId));
    for (const c of totalsNow) {
      if (budgeted.has(c.category.id)) continue;
      const values = past.map((m) => categoryTotals(data.transactions, monthStart(m), dayInMonth(m, dayOf(today))).find((x) => x.category.id === c.category.id)?.total ?? 0);
      const base = values.reduce((a, b) => a + b, 0) / values.length;
      if (base > 0 && c.total > base * 1.5 && c.total - base > 15_000) {
        add('info', `categoria:${c.category.id}:${month}`, `${c.category.name} acima da média`,
          `${formatMoney(c.total)} neste mês, contra ${formatMoney(Math.round(base))} em média.`, '/movimentacoes');
      }
    }
  }

  const since = addDays(today, -30);
  for (const t of findDuplicates(data.transactions, today).filter((x) => x.date >= since).slice(0, 3)) {
    add('atencao', `duplicada:${t.id}`, 'Possível cobrança duplicada',
      `${t.merchant || t.description}: ${formatMoney(t.amount)} em ${date(t.date)} aparece mais de uma vez.`, `/transacao/${t.id}`);
  }
  for (const t of findUnusual(data.transactions, today).filter((x) => x.date >= since).slice(0, 3)) {
    add('info', `incomum:${t.id}`, 'Gasto fora do padrão', `${t.merchant || t.description}: ${formatMoney(t.amount)} em ${date(t.date)}.`, `/transacao/${t.id}`);
  }

  const first = data.transactions.reduce((m, t) => (t.date < m ? t.date : m), today);
  for (const s of findSubscriptions(data.transactions, today)) {
    const list = data.transactions.filter((t) => s.transactionIds.includes(t.id)).sort((a, b) => (a.date < b.date ? -1 : 1));
    // Só é novidade se já havia histórico bem anterior à primeira cobrança.
    if (list[0].date >= addDays(today, -45) && first < addDays(today, -120)) {
      add('info', `assinatura:${list[0].id}`, 'Nova cobrança recorrente', `${s.merchant} começou a cobrar ${formatMoney(s.monthly)} por mês.`, `/transacao/${list[0].id}`);
    }
  }
  for (const r of findRecurring(data.transactions, today)) {
    const last = r.list[r.list.length - 1];
    if (r.list.length < 4 || last.date < since || last.categoryId !== 'assinaturas') continue;
    const base = median(r.list.slice(-7, -1).map((t) => t.amount));
    if (last.amount > base * 1.08 && last.amount - base >= 200) {
      add('info', `reajuste:${last.id}`, `${last.merchant || last.description} ficou mais caro`,
        `De ${formatMoney(base)} para ${formatMoney(last.amount)}.`, `/transacao/${last.id}`);
    }
  }

  for (const g of data.goals.map((x) => goalProgress(x, today, data))) {
    if (g.onTrack) continue;
    add('atencao', `meta:${g.goal.id}:${month}`, `Meta "${g.goal.name}" abaixo do ritmo`,
      g.goal.deadline < today ? `O prazo terminou com ${formatPct(g.pct, 0)} concluído. Defina uma nova data.`
        : `Para cumprir o prazo, o aporte precisa ser de ${formatMoney(g.requiredMonthly)} por mês.`, `/metas/${g.goal.id}`);
  }

  if (avg.expense > 0) {
    const balances = accountBalances(data, today);
    const idle = data.accounts.filter((a) => !a.archived && (a.kind === 'corrente' || a.kind === 'pagamento')).reduce((s, a) => s + balances[a.id], 0);
    if (idle > avg.expense * 2) {
      add('info', `parado:${month}`, 'Dinheiro parado em conta',
        `Há ${formatMoney(idle)} em contas sem rendimento, mais que o dobro das suas despesas mensais.`, '/investimentos');
    }
  }

  const overdue = data.scheduled.filter((s) => s.type === 'pagar' && s.recurrence === 'nenhuma' && s.date < today && !s.doneDates.includes(s.date));
  for (const s of overdue.slice(0, 3)) {
    add('atencao', `atrasado:${s.id}`, `${s.title} em atraso`, `Venceu em ${date(s.date)}: ${formatMoney(s.amount)}.`, '/calendario');
  }
  for (const c of data.connections) {
    const name = institutionById(c.institutionId).name;
    if (c.status === 'expirada' || c.status === 'erro' || (c.consentExpires && c.consentExpires < today)) {
      add('atencao', `conexao:${c.id}`, `Conexão com ${name} interrompida`, 'Renove o consentimento para voltar a sincronizar.', '/contas');
    } else if (c.consentExpires && diffDays(today, c.consentExpires) <= 15) {
      add('info', `consentimento:${c.id}`, `Consentimento do ${name} perto do fim`, `Expira em ${date(c.consentExpires)}.`, '/contas');
    }
  }
  return out.sort((a, b) => RANK[a.severity] - RANK[b.severity]);
}
