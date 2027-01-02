import { describe, expect, it } from 'vitest';
import { answerLocally, ASSISTANT_SUGGESTIONS } from '../domain/assistant';
import { parseAmount, parseRange } from '../domain/guide/parse';
import { demoData } from '../domain/demo';
import { emptyData } from '../domain/empty';
import { data, tx } from './helpers';

const T = '2026-06-15';
const d = data({
  transactions: [
    ...['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'].flatMap((m) => [
      tx({ type: 'receita', categoryId: 'salario', amount: 500_000, date: `${m}-05` }),
      tx({ description: 'Mercado Lua', categoryId: 'alimentacao', amount: 60_000, date: `${m}-08` }),
      tx({ description: 'Aluguel', categoryId: 'moradia', amount: 200_000, date: `${m}-10` }),
      tx({ description: 'Netflix', categoryId: 'assinaturas', amount: 5_000, date: `${m}-12`, recurrence: 'mensal' }),
    ]),
    tx({ description: 'Uber', categoryId: 'transporte', amount: 13_250, date: '2026-06-14' }),
  ],
});
const ask = (q: string) => answerLocally(q, d, T);

describe('assistente local', () => {
  it('entende valores por extenso', () => {
    const cases: [string, number | null][] = [
      ['alcançar R$ 100 mil', 10_000_000], ['juntar 1 milhão', 100_000_000], ['1,5 milhão', 150_000_000], ['50k', 5_000_000], ['R$ 100.000,00', 10_000_000], ['cem mil reais', 10_000_000],
      ['meio milhão', 50_000_000], ['2.500 reais', 250_000], ['20000', 2_000_000], ['em 6 meses', null], ['trinta e cinco mil', 3_500_000],
    ];
    for (const [q, v] of cases) expect([q, parseAmount(q)]).toEqual([q, v]);
  });
  it('entende períodos', () => {
    expect(parseRange('nos últimos seis meses', T)).toMatchObject({ from: '2026-01-01', to: T });
    expect(parseRange('no mês passado', T)).toMatchObject({ from: '2026-05-01', to: '2026-05-31' });
    expect(parseRange('em dezembro', T)).toMatchObject({ from: '2025-12-01', to: '2025-12-31' });
    expect(parseRange('em março de 2025', T)).toMatchObject({ from: '2025-03-01', to: '2025-03-31' });
    expect(parseRange('nos últimos 30 dias', T)).toMatchObject({ from: '2026-05-17', to: T });
    expect(parseRange('quanto gastei', T)).toMatchObject({ from: '2026-06-01', to: T });
  });
  it('soma gastos por categoria, estabelecimento e período', () => {
    const a = ask('Quanto gastei com alimentação nos últimos seis meses?');
    expect(a.text).toContain('R$ 3.600,00');
    expect(a.text).toContain('R$ 600,00 por mês');
    expect(a.series).toHaveLength(6);
    expect(ask('quanto gastei com uber esse mes').text).toContain('R$ 132,50 em Uber');
    expect(ask('Quanto gastei no mês passado?').text).toContain('R$ 2.650,00');
    expect(ask('quanto gastei com vinho?').text).toContain('Não encontrei gastos com "vinho"');
  });
  it('compara com o mesmo período do mês passado', () => {
    // Até dia 15: junho 2.782,50; maio 2.650,00.
    const a = ask('Quanto minha despesa aumentou em relação ao mês passado?');
    expect(a.text).toContain('aumentou R$ 132,50 (5%)');
    expect(a.text).toContain('Transporte');
  });
  it('aponta a categoria que mais compromete a renda', () => {
    expect(ask('Qual categoria mais compromete minha renda?').text).toContain('Moradia é a categoria que mais compromete sua renda: 40%');
  });
  it('calcula quanto guardar para chegar a um valor', () => {
    // Saldo: 1.000 + 6×5.000 − 6×2.650 − 132,50 = 14.967,50. Falta 85.032,50.
    const a = ask('Quanto preciso economizar para alcançar R$ 100 mil?');
    expect(a.facts).toContainEqual({ label: 'Você tem', value: 'R$ 14.967,50' });
    expect(a.text).toContain('R$ 85.032,50');
    expect(ask('quanto preciso guardar para ter 100 mil em 5 anos').text).toContain('guarde R$ 1.417,21 por mês');
    expect(ask('quanto preciso economizar para alcançar 5 mil reais').text).toContain('já passou');
  });
  it('responde assinaturas, folga do mês, saldo, dívidas e patrimônio', () => {
    expect(ask('Quanto estou pagando em assinaturas?').text).toContain('R$ 50,00 por mês em 1 assinatura');
    expect(ask('Quanto posso gastar neste mês sem comprometer minhas metas?').text).toContain('R$ 2.217,50');
    expect(ask('qual meu saldo?').text).toContain('R$ 14.967,50');
    expect(ask('quanto devo?').text).toContain('não tem dívidas');
    expect(ask('Qual é o meu patrimônio?').text).toContain('R$ 14.967,50');
    expect(ask('qual foi meu rendimento real descontando a inflação').text).toContain('não registrou investimentos');
  });
  it('avalia uma compra e gastos só do cartão', () => {
    expect(ask('posso comprar um celular de 2 mil?').text).toContain('sobrariam R$ 217,50');
    expect(ask('posso comprar uma moto de 10 mil?').text).toContain('passa da folga');
    expect(ask('quanto gastei no cartão este mês?').text).toContain('Não há gastos no cartão');
    expect(ask('quanto gastei com restaurante?').text).toContain('Considerei toda a categoria Alimentação');
  });
  it('admite quando não entende', () => {
    expect(ask('qual a capital da França?')).toMatchObject({ unsure: true });
    expect(ask('').text).toContain('Escreva');
  });
  it('responde às próprias sugestões com dados e sem dados', () => {
    const demo = demoData(T);
    const empty = emptyData(T);
    for (const q of ASSISTANT_SUGGESTIONS) {
      const a = answerLocally(q, demo, T);
      expect(a.text).toMatch(/\d/);
      expect(a.text).not.toMatch(/Não entendi|NaN|undefined|Infinity/);
      expect(answerLocally(q, empty, T).text).not.toMatch(/Não entendi|NaN|undefined|Infinity/);
    }
    expect(answerLocally('Qual foi meu rendimento real descontando a inflação?', demo, T).note).toContain('IPCA do IBGE até');
  });
});

it('gasto sem descrição não faz o nome da categoria virar estabelecimento', () => {
  const extra = { ...d, transactions: [...d.transactions, tx({ description: 'Alimentação', categoryId: 'alimentacao', amount: 4_590, date: '2026-06-14' })] };
  // 6 × 600,00 + 45,90
  expect(answerLocally('Quanto gastei com alimentação nos últimos seis meses?', extra, T).text).toContain('3.645,90');
});

it('viver de renda avisa quando a conta depende de juros altos por décadas', () => {
  const d = demoData('2026-12-30');
  const ask = (q: string) => answerLocally(q, d, '2026-12-30');
  expect(ask('quanto tempo dura 800 mil tirando 5 mil por mês').note).not.toMatch(/Cuidado/);
  expect(ask('quanto tempo dura 800 mil tirando 5 mil por mês a 100% do CDI').note).toMatch(/Cuidado/);
  expect(ask('viver de renda com 5 mil por mês com IPCA + 6').note).toMatch(/6,0% ao ano acima da inflação/);
  // "em 20 anos" é quando parar; "por 20 anos" é quanto precisa durar.
  expect(ask('quero me aposentar em 20 anos com 8 mil por mês').text).toMatch(/por 30 anos/);
  expect(ask('viver de renda com 5 mil por 20 anos').text).toMatch(/por 20 anos/);
});
