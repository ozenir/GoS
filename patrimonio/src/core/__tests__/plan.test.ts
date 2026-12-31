import { describe, expect, it } from 'vitest';
import type { PlanAnswers, PlanDebt, PlanGoal } from '../types';
import { emptyData } from '../domain/empty';
import { goalProgress } from '../domain/goals';
import { sumBy } from '../domain/money';
import { startAnswers } from '../domain/plan/answers';
import { demoData } from '../domain/demo';
import { activeSpend, debtRate, emptyAnswers, estimate, fillEstimates, impliedRate, missing, planIncome, planSteps } from '../domain/plan/answers';
import { PLAN_GROUPS, planResult } from '../domain/plan/apply';
import { planState, treasuryFrom } from '../domain/plan/check';
import { cdbToMatch, investOptions } from '../domain/plan/invest';
import { answerLocally } from '../domain/assistant';
import { financeData } from '../domain/validate';
import { diagnose, type PlanProposal, proposal, proposals, recommended, spentNow, toFuture } from '../domain/plan/engine';

const T = '2026-06-15';
const D = emptyData(T);
const answers = (p: Partial<PlanAnswers> = {}): PlanAnswers => ({ ...emptyAnswers(), home: 'aluguel', moves: ['publico'], job: 'clt', income: 400_000, extraKind: 'nao', monthEnd: 'zero', pace: 'equilibrado', ...p });
const guess = (a: PlanAnswers): PlanAnswers => (['gastos_casa', 'gastos_cuidado', 'gastos_vida'] as const).reduce((x, s) => ({ ...x, ...fillEstimates(s, x) }), a);
const debt = (p: Partial<PlanDebt> = {}): PlanDebt => ({ id: 'd', kind: 'cartao', balance: 300_000, payment: 30_000, ...p });
const goal = (p: Partial<PlanGoal> = {}): PlanGoal => ({ id: 'g', kind: 'viagem', name: 'Praia', target: 400_000, saved: 0, months: 12, ...p });
const out = (p: PlanProposal) => sumBy(p.limits, (l) => l.limit) + p.debtPay + p.yearly + p.slack + toFuture(p);

const CASES: Record<string, PlanAnswers> = {
  comum: guess(answers()),
  folgado: { ...answers({ income: 1_500_000, saved: 300_000, savedAt: 'cdb' }), spend: { moradia: 250_000, mercado: 150_000, lazer: 80_000 }, goals: [goal(), goal({ id: 'h', kind: 'imovel', target: 30_000_000, months: 60 })] },
  apertado: { ...guess(answers({ income: 220_000, kids: 2, adults: 2 })), debts: [debt()] },
  deficit: { ...answers({ income: 200_000 }), spend: { moradia: 150_000, mercado: 90_000 }, goals: [goal()] },
  varias: { ...guess(answers({ income: 900_000, job: 'autonomo', yearly: 350_001 })), debts: [debt(), debt({ id: 'e', kind: 'veiculo', balance: 2_500_000, payment: 95_000, left: 36 })], goals: [goal()] },
  semRenda: { ...answers({ job: 'sem_renda', income: 0, saved: 1_000_000, savedAt: 'poupanca' }), spend: { moradia: 100_000, mercado: 80_000 } },
  tudoPronto: { ...answers({ income: 1_000_000, saved: 50_000_000, savedAt: 'tesouro' }), spend: { moradia: 200_000 } },
};

describe('propostas de orçamento', () => {
  it('cada centavo da renda tem um lugar, em todos os casos e ritmos', () => {
    for (const [name, a] of Object.entries(CASES)) for (const p of proposals(a, T, D)) {
      expect(out(p) - p.gap, `${name} ${p.style}`).toBe(planIncome(a));
      for (const v of [p.slack, p.extraDebt, p.reserve, p.invest, p.gap, p.cuts, ...p.goals.map((g) => g.monthly), ...p.limits.map((l) => l.limit)]) {
        expect(Number.isInteger(v) && v >= 0, `${name} ${p.style} ${v}`).toBe(true);
      }
      if (p.gap) expect(toFuture(p) + p.slack).toBe(0);
    }
  });
  it('quanto mais firme, mais vai para o futuro e nunca corta menos', () => {
    for (const [name, a] of Object.entries(CASES)) {
      const [leve, meio, firme] = proposals(a, T, D);
      expect(toFuture(meio), name).toBeGreaterThanOrEqual(toFuture(leve));
      expect(toFuture(firme), name).toBeGreaterThanOrEqual(toFuture(meio));
      expect(firme.cuts, name).toBeGreaterThanOrEqual(leve.cuts);
      // Apertar mais nunca pode atrasar um objetivo.
      firme.goals.forEach((g, i) => { if (leve.goals[i].date) expect(g.date! <= leve.goals[i].date!, `${name} meta ${i}`).toBe(true); });
      const at = (v: number | null) => v ?? 999;
      expect(at(firme.reserveReady), name).toBeLessThanOrEqual(at(leve.reserveReady));
      expect(at(firme.debtFree), name).toBeLessThanOrEqual(at(leve.debtFree));
    }
  });
  it('não mexe no aluguel, na saúde nem na escola, e poupa o que a pessoa quer manter', () => {
    const a = { ...CASES.comum, spend: { ...CASES.comum.spend, lazer: 40_000, alimentacao: 40_000 }, keep: ['lazer'] };
    const p = proposal(a, 'firme', T, D);
    const cut = (c: string) => { const l = p.limits.find((x) => x.categoryId === c)!; return l.now - l.limit; };
    for (const c of ['moradia', 'saude', 'farmacia', 'educacao']) expect(cut(c), c).toBe(0);
    expect(cut('alimentacao')).toBeGreaterThan(cut('lazer') * 2);
  });
  it('quem já poupa bastante não recebe corte', () => {
    const p = proposal(CASES.tudoPronto, 'equilibrado', T, D);
    expect(p.cuts).toBe(0);
    expect(p.reserve).toBe(0);
    expect(p.invest).toBeGreaterThan(0);
  });
  it('com dívida cara, o dinheiro vai primeiro para ela e a meta espera', () => {
    const p = proposal({ ...CASES.varias, saved: 5_000_000, savedAt: 'cdb' }, 'firme', T, D);
    expect(p.extraDebt).toBeGreaterThan(0);
    expect(p.debtFree).toBeGreaterThan(0);
    const g = proposal(CASES.varias, 'firme', T, D).goals[0];
    expect(g.monthly).toBe(0);
    expect(g.starts).toBeGreaterThan(1);
  });
  it('sem conseguir fechar o mês, mostra quanto falta em vez de esconder', () => {
    for (const p of proposals(CASES.deficit, T, D)) {
      expect(p.gap).toBeGreaterThan(0);
      expect(p.goals[0].date).toBeNull();
    }
    expect(recommended(CASES.deficit, D).style).toBe('firme');
  });
  it('o limite mudado pela pessoa vale, e a diferença muda de destino', () => {
    const before = proposal(CASES.comum, 'equilibrado', T, D);
    const after = proposal({ ...CASES.comum, edits: { mercado: 90_000 } }, 'equilibrado', T, D);
    expect(after.limits.find((l) => l.categoryId === 'mercado')).toMatchObject({ limit: 90_000, edited: true });
    expect(out(after) - after.gap).toBe(before.income);
  });
  it('reserva maior para quem tem renda que varia', () => {
    const fixo = proposal(CASES.comum, 'leve', T, D);
    const solto = proposal({ ...CASES.comum, job: 'autonomo' }, 'leve', T, D);
    expect(solto.reserveTarget).toBeGreaterThan(fixo.reserveTarget);
  });
});

describe('dívidas', () => {
  it('descobre os juros pelas parcelas', () => {
    // 1.000 a 2% em 12 vezes: parcela de 94,56.
    expect(impliedRate(100_000, 9456, 12)).toBeCloseTo(0.02, 4);
    expect(impliedRate(100_000, 5000, 20)).toBe(0);
    expect(impliedRate(0, 5000, 20)).toBeNull();
  });
  it('usa a média do Banco Central só quando não há outro jeito, e diz de onde veio', () => {
    expect(debtRate(debt(), D.rates)).toMatchObject({ from: 'media', rate: D.rates.credit!.monthly.cartao });
    expect(debtRate(debt({ rate: 0.1 }), D.rates)).toEqual({ from: 'informada', rate: 0.1 });
    expect(debtRate(debt({ kind: 'veiculo', payment: 30_000, left: 12 }), D.rates).from).toBe('parcelas');
  });
});

describe('perguntas', () => {
  it('só pergunta o que faz sentido', () => {
    expect(planSteps(answers({ job: 'sem_renda' }))).not.toContain('renda');
    expect(planSteps(answers())).not.toContain('escapa');
    expect(planSteps(guess(answers()))).toContain('escapa');
  });
  it('não deixa seguir sem o que a conta precisa', () => {
    expect(missing('renda', answers({ income: 0 }))).toBeTruthy();
    expect(missing('conta', answers({ balance: 100 }))).toBeTruthy();
    expect(missing('dividas', answers({ debts: [debt({ kind: 'veiculo' })] }))).toBeTruthy();
    expect(missing('dividas', answers({ debts: [debt()] }))).toBeNull();
  });
  it('gasto de filhos some quando a pessoa corrige que não tem', () => {
    const a = guess(answers({ kids: 1 }));
    expect(activeSpend(a).filhos).toBeGreaterThan(0);
    expect(activeSpend({ ...a, kids: 0 }).filhos).toBeUndefined();
  });
  it('as estimativas cabem na renda de quem ganha de 2 a 30 mil', () => {
    for (const income of [250_000, 400_000, 1_000_000, 3_000_000]) {
      const a = guess(answers({ income }));
      expect(spentNow(a) / income, String(income)).toBeLessThan(1.02);
      expect(spentNow(a) / income, String(income)).toBeGreaterThan(0.4);
    }
    expect(estimate('pet', answers())).toBe(0);
  });
});

describe('diagnóstico', () => {
  it('textos com negrito fechado, sem número quebrado e na língua do app', () => {
    for (const [name, a] of Object.entries(CASES)) for (const n of diagnose(a, D).notes) {
      expect(n.text.split('**').length % 2, `${name} ${n.id}`).toBe(1);
      expect(`${n.title} ${n.text}`, `${name} ${n.id}`).not.toMatch(/NaN|Infinity|undefined|[—–]/);
    }
  });
  it('percebe quando a sensação não bate com os números', () => {
    const a = { ...answers({ monthEnd: 'falta' as const }), spend: { moradia: 100_000, mercado: 80_000 } };
    expect(diagnose(a, D).notes.map((n) => n.id)).toContain('escondido');
  });
});

describe('aplicar o plano', () => {
  let n = 0;
  const id = () => `novo-${++n}`;
  const all = new Set(PLAN_GROUPS);
  const full: PlanAnswers = { ...CASES.varias, bank: 'nubank', balance: 120_000, saved: 200_000, savedAt: 'cdb', extraKind: 'certa', extra: 50_000 };

  it('cria contas, dívidas, metas, agenda e limites que passam na validação do app', () => {
    const { patch, changes, refs } = planResult(D, full, 'equilibrado', all, {}, T, id);
    expect(() => financeData({ ...D, ...patch })).not.toThrow();
    expect(patch.accounts).toHaveLength(1);
    expect(patch.investments[0]).toMatchObject({ invested: 200_000, currentValue: 200_000 });
    expect(patch.debts).toHaveLength(2);
    expect(patch.scheduled.map((x) => x.accountId)).toEqual([refs.conta, refs.conta]);
    expect(patch.goals.find((g) => g.kind === 'reserva')?.investmentId).toBe(refs.guardado);
    expect(changes.every((c) => c.status === 'novo')).toBe(true);
  });
  it('os limites somados às metas não passam da renda', () => {
    const p = proposal(full, 'equilibrado', T, D);
    const { patch } = planResult(D, full, 'equilibrado', all, {}, T, id);
    expect(sumBy(patch.budgets, (b) => b.amount) + sumBy(patch.goals, (g) => g.monthlyContribution) + p.slack - p.gap).toBe(planIncome(full));
  });
  it('refazer o plano atualiza o que ele criou, sem duplicar nem mexer no que a pessoa guardou', () => {
    const first = planResult(D, full, 'equilibrado', all, {}, T, id);
    const data = { ...D, ...first.patch, goals: first.patch.goals.map((g) => (g.kind === 'viagem' ? { ...g, saved: 77_700 } : g)) };
    const again = planResult(data, full, 'firme', all, first.refs, T, id);
    for (const k of ['accounts', 'investments', 'debts', 'goals', 'scheduled', 'budgets'] as const) expect(again.patch[k], k).toHaveLength(first.patch[k].length);
    expect(again.patch.goals.find((g) => g.kind === 'viagem')?.saved).toBe(77_700);
  });
  it('só mexe nos grupos escolhidos e nunca cria conta para quem já tem', () => {
    const own = { ...D, accounts: [{ id: 'a', name: 'Minha', institutionId: 'itau', kind: 'corrente' as const, openingBalance: 5, source: 'manual' as const }] };
    const { patch, changes } = planResult(own, full, 'leve', new Set(['limites']), {}, T, id);
    expect(patch.accounts).toBe(own.accounts);
    expect(patch.goals).toHaveLength(0);
    expect(patch.budgets.length).toBeGreaterThan(5);
    expect(changes.some((c) => c.group === 'contas')).toBe(false);
  });
  it('a meta criada nasce no prazo segundo a própria tela de metas', () => {
    const { patch } = planResult(D, { ...CASES.comum, goals: [goal({ target: 3_000_000, months: 6 })] }, 'leve', all, {}, T, id);
    for (const g of patch.goals.filter((x) => x.monthlyContribution > 0)) expect(goalProgress(g, T, { investments: patch.investments, rates: D.rates }).onTrack, g.name).toBe(true);
  });
});

describe('respostas guardadas', () => {
  it('voltam iguais, e as estragadas não impedem o app de abrir', () => {
    const plan = { status: 'andamento' as const, step: 'metas', answers: { ...CASES.varias, bank: 'nubank' }, refs: { conta: 'x' } };
    expect(planState(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
    for (const bad of [null, 5, {}, { status: 'x' }]) expect(planState(bad)).toBeUndefined();
    const odd = planState({ status: 'pronto', step: 'nada', answers: { adults: -3, income: 1.5, spend: { a: 'x', b: 10 }, debts: [null, { id: 'z', kind: 'agiota' }], goals: 'x' }, refs: 7 })!;
    expect(odd).toMatchObject({ step: 'casa', answers: { adults: 1, income: 0, spend: { b: 10 }, debts: [], goals: [] }, refs: {} });
  });
});

describe('quem já usa o app', () => {
  it('recebe renda, gastos, dívidas e metas já preenchidos', () => {
    const demo = demoData(T);
    const a = startAnswers(demo, undefined, T);
    expect(a.income).toBeGreaterThan(0);
    expect(Object.keys(a.spend).length).toBeGreaterThan(4);
    expect(a.spend.investimentos ?? a.spend.financiamentos ?? a.spend.emprestimos).toBeUndefined();
    expect(a.debts.map((d) => d.id)).toEqual(demo.debts.filter((d) => d.balance > 0).map((d) => d.id));
    expect(a.goals.every((g) => g.kind !== 'reserva')).toBe(true);
  });
  it('ao refazer, a dívida que a pessoa quitou ou apagou não volta', () => {
    const first = planResult(D, CASES.varias, 'leve', new Set(PLAN_GROUPS), {}, T, () => `n${Math.random()}`);
    const plan = { status: 'pronto' as const, step: 'casa', answers: CASES.varias, refs: first.refs };
    const again = startAnswers({ ...D, ...first.patch, debts: first.patch.debts.slice(1) }, plan, T);
    expect(again.debts).toHaveLength(1);
    expect(again.goals.map((g) => g.name)).toEqual(['Praia']);
  });
  it('a conversa interrompida continua com as mesmas respostas', () => {
    const plan = { status: 'andamento' as const, step: 'metas', answers: CASES.varias, refs: {} };
    expect(startAnswers(D, plan, T)).toBe(CASES.varias);
  });
});

describe('metas que nascem do plano', () => {
  it('nenhuma já nasce atrasada, e a data prometida é a que a tela da meta mostra', () => {
    for (const [name, a] of Object.entries(CASES)) for (const p of proposals(a, T, D)) {
      if (p.gap) continue;
      let n = 0;
      const { patch } = planResult(D, a, p.style, new Set(PLAN_GROUPS), {}, T, () => `n${++n}`);
      for (const g of patch.goals) {
        if (!g.monthlyContribution && !g.later) continue;
        const x = goalProgress(g, T, { investments: patch.investments, rates: D.rates });
        // O aporte pode ser pequeno demais para alcançar o preço: aí o plano também não promete data.
        if (!x.projectedDate) { expect(g.kind === 'reserva' && p.reserveReady === null, name).toBe(true); continue; }
        expect(x.onTrack, `${name} ${p.style} ${g.name}`).toBe(true);
        const line = p.goals.find((l) => l.goal.name === g.name && l.goal.kind === g.kind);
        if (line) expect(x.projectedDate, `${name} ${p.style} ${g.name}`).toBe(line.date);
      }
    }
  });
  it('a meta que espera a dívida começa depois, e o aporte passa a valer na data', () => {
    const a = { ...answers({ saved: 0 }), spend: { moradia: 120_000, mercado: 90_000, lazer: 60_000 }, debts: [debt({ balance: 500_000, payment: 60_000 })], goals: [goal()] };
    const [line] = proposal(a, 'equilibrado', T, D).goals;
    expect(line.later!.from > T).toBe(true);
    const g = { id: 'g', name: 'Praia', kind: 'viagem' as const, target: 400_000, saved: 0, deadline: '2028-06-15', monthlyContribution: 0, createdAt: T, later: line.later };
    expect(goalProgress(g, T, D).goal.monthlyContribution).toBe(0);
    expect(goalProgress(g, line.later!.from, D).goal).toMatchObject({ monthlyContribution: line.later!.monthly, later: undefined });
    expect(financeData({ ...D, goals: [g] }).goals[0].later).toEqual(line.later);
  });
  it('estimativas não estouram a renda sozinhas', () => {
    const a = guess(answers({ income: 650_000, adults: 2, kids: 1, pets: 1, moves: ['carro', 'app'], spend: { moradia: 150_000 } }));
    expect(spentNow(a)).toBeLessThanOrEqual(planIncome(a) * 0.93);
    expect(a.spend.moradia).toBe(150_000);
  });
});

describe('onde investir', () => {
  const rates = { ...D.rates, treasury: { asOf: T, titles: [{ kind: 'selic' as const, due: '2031-03-01', rate: 0.0005 }, { kind: 'ipca' as const, due: '2029-05-15', rate: 0.075 }, { kind: 'ipca' as const, due: '2045-05-15', rate: 0.07 }, { kind: 'prefixado' as const, due: '2029-01-01', rate: 0.13 }] } };
  const M = { investments: [], rates };
  it('para a reserva, só o que pode ser resgatado a qualquer dia', () => {
    const o = investOptions({ kind: 'reserva', saved: 0, monthly: 50_000, months: 12 }, T, M);
    expect(o.every((x) => x.daily)).toBe(true);
    expect(o[o.length - 1].place.assetClass).toBe('poupanca');
  });
  it('título travado só quando vence antes do prazo', () => {
    const at = (months: number) => investOptions({ kind: 'viagem', saved: 100_000, monthly: 50_000, months }, T, M).map((x) => x.due).filter((d) => d && d !== '2031-03-01');
    expect(at(12)).toEqual([]);
    expect(at(48).sort()).toEqual(['2029-01-01', '2029-05-15']);
  });
  it('sem o Tesouro consultado, não inventa taxa de título', () => {
    expect(investOptions({ kind: 'viagem', saved: 0, monthly: 50_000, months: 60 }, T, D).some((x) => x.basis === 'oferta')).toBe(false);
  });
  it('taxa consultada há muito tempo deixa de valer', () => {
    const old = { investments: [], rates: { ...rates, treasury: { ...rates.treasury, asOf: '2026-05-01' } } };
    expect(investOptions({ kind: 'viagem', saved: 0, monthly: 50_000, months: 60 }, T, old).some((x) => x.basis === 'oferta')).toBe(false);
  });
  it('do servidor só entram taxas no formato combinado', () => {
    const ok = { kind: 'ipca', due: '2029-05-15', rate: 0.07 };
    expect(treasuryFrom({ tesouro: { asOf: T, titles: [{ ...ok, extra: 'x' }, { ...ok, rate: 9 }, { ...ok, kind: 'acao' }, null] } })).toEqual({ asOf: T, titles: [ok] });
    for (const v of [null, {}, { tesouro: null }, { tesouro: { asOf: 'hoje', titles: [ok] } }, { tesouro: { asOf: T, titles: 'x' } }]) expect(treasuryFrom(v)).toBeNull();
  });
  it('perguntado sobre o melhor investimento, o Patrick mostra as taxas e de quando são', () => {
    const r = answerLocally('qual o melhor investimento?', { ...D, rates }, T);
    expect(r.facts!.map((f) => f.label).join()).toContain('IPCA + 7,50%');
    expect(r.note).toContain('Tesouro Direto de 15/06/2026');
  });
  it('diz quanto um CDB precisa pagar para empatar', () => {
    const aim = { kind: 'viagem' as const, saved: 100_000, monthly: 50_000, months: 48 };
    const best = investOptions(aim, T, M)[0];
    const n = cdbToMatch(best, aim, T, M)!;
    expect(n).toBeGreaterThan(90);
    expect(n).toBeLessThan(160);
  });
});
