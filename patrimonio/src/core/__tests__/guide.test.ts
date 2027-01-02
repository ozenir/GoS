/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { answerLocally, ASSISTANT_SUGGESTIONS, similarQuestions } from '../domain/assistant';
import { demoData } from '../domain/demo';
import { emptyData } from '../domain/empty';
import { APP_TOPICS } from '../domain/guide/app';
import { DATA_QUESTIONS } from '../domain/guide/data';
import { parseAmounts, parseMonths, parseRate } from '../domain/guide/parse';
import { MONEY_TOPICS } from '../domain/guide/money';
import { PERGUNTAS } from './perguntas';

const T = '2026-06-15';
const demo = demoData(T);
const empty = emptyData(T);
const TOPICS = [...APP_TOPICS, ...MONEY_TOPICS];
const ask = (q: string, previous: string[] = []) => answerLocally(q, demo, T, previous);
const topicOf = (text: string) => TOPICS.find((t) => t.text === text)?.id;

describe('base de conhecimento', () => {
  it('tem ids únicos, ligações válidas e textos curtos', () => {
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
    expect(new Set([...TOPICS, ...DATA_QUESTIONS].map((t) => t.q)).size).toBe(TOPICS.length + DATA_QUESTIONS.length);
    for (const t of TOPICS) {
      for (const s of t.see ?? []) expect(TOPICS.map((x) => x.id), `${t.id} → ${s}`).toContain(s);
      expect(t.text.length, t.id).toBeLessThan(560);
      expect((t.text.match(/\*\*/g) ?? []).length % 2, t.id).toBe(0);
      expect(`${t.text}${t.steps?.join('') ?? ''}`, t.id).not.toMatch(/—|–/);
    }
  });
  it('cita nos passos só telas e botões que existem', () => {
    const files = import.meta.glob(['../../app/**/*.tsx', '../../ui/**/*.{ts,tsx}', '!../../ui/tour/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const ui = Object.values(files).join('\n');
    for (const t of APP_TOPICS) for (const s of t.steps ?? []) for (const [, label] of s.matchAll(/\*\*(.+?)\*\*/g)) {
      if (label === '+') continue;
      expect(ui.includes(`'${label}`) || ui.includes(`"${label}`) || ui.includes(`>${label}`), `${t.id}: ${label}`).toBe(true);
    }
  });
  it('aponta para telas que existem', () => {
    const routes = Object.keys(import.meta.glob('../../app/**/*.tsx')).map((f) => f.replace('../../app', '').replace('.tsx', '').replace('/(tabs)', '').replace(/\/index$/, '') || '/');
    for (const t of TOPICS) if (t.href) expect(routes.includes(t.href) || (t.href.startsWith('/simuladores/') && routes.includes('/simuladores/[id]')), `${t.id}: ${t.href}`).toBe(true);
  });
  it('responde cada dúvida pela própria pergunta e pelas variações', () => {
    const wrong: string[] = [];
    for (const t of TOPICS) if (topicOf(ask(t.q).text) !== t.id) wrong.push(`${t.q} → ${topicOf(ask(t.q).text) ?? ask(t.q).text.slice(0, 60)}`);
    expect(wrong).toEqual([]);
  });
  it('responde toda pergunta sugerida, com dados e sem dados', () => {
    const all = new Set([...ASSISTANT_SUGGESTIONS, ...DATA_QUESTIONS.map((d) => d.q)]);
    for (const q of [...all]) for (const s of [...(ask(q).suggestions ?? []), ...(answerLocally(q, empty, T).suggestions ?? [])]) all.add(s);
    for (const q of all) for (const data of [demo, empty]) {
      const a = answerLocally(q, data, T);
      expect(a.unsure, q).toBeFalsy();
      expect([a.text, a.own, ...(a.steps ?? []), ...(a.facts ?? []).map((f) => f.value)].join(' '), q).not.toMatch(/NaN|Infinity|\[object/);
      expect(a.suggestions ?? [], q).not.toContain(q);
    }
  });
});

describe('reconhecimento', () => {
  it('entende perguntas escritas do jeito das pessoas', () => {
    const wrong: string[] = [];
    for (const [q, want] of PERGUNTAS) {
      const a = ask(q);
      const id = topicOf(a.text);
      if (!(want === '?' ? a.unsure : typeof want === 'string' ? id === want : want.test(a.text))) wrong.push(`${q} → ${a.unsure ? `sugeriu ${a.suggestions?.join(' / ')}` : id ?? a.text}`);
    }
    expect(wrong).toEqual([]);
  });
  it('sem entender, oferece perguntas parecidas', () => {
    const a = ask('meu uber apareceu como lazer');
    expect(a).toMatchObject({ unsure: true });
    expect(a.suggestions?.[0]).toBe('Como mudo a categoria de um gasto?');
    expect(ask('asdfgh').suggestions?.length).toBeGreaterThan(1);
    expect(similarQuestions('cartao')).toContain('Como cadastro um cartão?');
    expect(similarQuestions('')).toEqual([]);
  });
  it('continua a conversa', () => {
    const first = 'Quanto gastei com alimentação neste mês?';
    expect(ask('e no mês passado?', [first]).text).toMatch(/com Alimentação em maio/);
    expect(ask('e com transporte?', [first, 'e no mês passado?']).text).toMatch(/com Transporte em maio/);
    expect(ask('e em abril?', [first, 'e com transporte?']).text).toMatch(/com Transporte em abril/);
    expect(ask('e no mês passado?', ['Quanto recebi neste mês?']).text).toMatch(/recebeu .* em maio/);
  });
  it('sugere o estabelecimento quando o nome foi digitado errado', () => {
    expect(ask('quanto gastei com netflixx').suggestions?.[0] ?? '').toMatch(/Netflix/);
  });
});

describe('contas na conversa', () => {
  it('lê valores, prazos e taxas', () => {
    expect(parseAmounts('10 mil mais 500 por mês').map((a) => [a.value, a.monthly])).toEqual([[1_000_000, false], [50_000, true]]);
    expect(parseAmounts('quanto terei em 2030')).toEqual([]);
    expect(parseAmounts('investir 2000').map((a) => a.value)).toEqual([200_000]);
    expect(['em 2 anos', '18 meses', 'ano e meio em um ano e meio', '2 anos e 6 meses', 'dois anos e meio', 'em 60x'].map(parseMonths)).toEqual([24, 18, 18, 30, 30, 60]);
    expect(parseRate('a 1% ao mês', 0)?.year).toBeCloseTo(0.1268, 4);
    expect(parseRate('110% do CDI', 0.1)?.year).toBeCloseTo(0.11);
    expect(parseRate('10,5% ao ano', 0)?.year).toBeCloseTo(0.105);
  });
  it('desconta o imposto certo', () => {
    // 10.000 a 10% ao ano por 2 anos: 2.100 de juros, 15% de imposto.
    const a = ask('quanto rende 10 mil a 10% ao ano em 2 anos');
    expect(a.facts).toContainEqual({ label: 'Rendimento bruto', value: 'R$ 2.100,00' });
    expect(a.facts).toContainEqual({ label: 'Total no fim', value: 'R$ 11.785,00' });
    expect(ask('quanto rende 10 mil na lci a 10% ao ano em 2 anos').text).toContain('R$ 12.100,00');
    expect(answerLocally('quanto rende 10 mil na lci a 10% ao ano em 2 anos', demo, '2027-02-01').text).toContain('R$ 11.995,00');
  });
  it('soma juros em aportes mensais', () => {
    const v = ask('100 reais por mês a 10% ao ano em 10 anos quanto rende');
    expect(v.facts?.[0]).toEqual({ label: 'Você deposita', value: 'R$ 12.000,00' });
    expect(v.series?.at(-1)?.value).toBeCloseTo(1_998_600, -4);
  });
});
