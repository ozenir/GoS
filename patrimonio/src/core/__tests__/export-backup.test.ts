import { strFromU8, unzipSync, unzlibSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { Period } from '../types';
import { parseBackup, serializeBackup } from '../domain/backup';
import { demoData } from '../domain/demo';
import { buildReport, REPORTS, toCsv, toXlsx } from '../domain/export-tables';
import { toPdf, winAnsi } from '../domain/export-pdf';
import { data, tx } from './helpers';

const T = '2026-01-15';
const P: Period = { key: 'mes', from: '2026-01-01', to: T };
const evil = data({ transactions: [
  tx({ description: '=HYPERLINK("http://x";"y")', amount: 123_456, categoryId: 'lazer' }), tx({ description: '<script>alert(1)</script> & "Zé"\u0001', amount: 5 }),
] });

/** Conteúdo das páginas, já descomprimido. */
const pdfText = (d: Parameters<typeof buildReport>[1], kind: Parameters<typeof buildReport>[0]) => {
  const bytes = toPdf(buildReport(kind, d, P, T));
  return [...strFromU8(bytes, true).matchAll(/\/Length (\d+) \/Filter \/FlateDecode >>\nstream\n/g)].map((m) => {
    const at = m.index + m[0].length;
    return strFromU8(unzlibSync(bytes.slice(at, at + Number(m[1]))), true);
  }).join('\n');
};

describe('exportação', () => {
  it('CSV: BOM, ponto e vírgula, decimal com vírgula e sem fórmulas', () => {
    const csv = toCsv(buildReport('transacoes', evil, P, T));
    expect(csv.startsWith('\ufeffData;Descrição;Tipo;')).toBe(true);
    expect(csv).toContain(`10/01/2026;"'=HYPERLINK(""http://x"";""y"")";Despesa;Lazer;Conta A;Pix;-1234,56\r\n`);
  });
  it('PDF: arquivo válido, com acentos, sem deixar texto virar comando', () => {
    const raw = strFromU8(toPdf(buildReport('transacoes', evil, P, T)), true);
    expect(raw.startsWith('%PDF-1.4')).toBe(true);
    expect(raw.endsWith('%%EOF\n')).toBe(true);
    // A tabela de posições precisa bater com cada objeto, senão o leitor recusa o arquivo.
    const start = Number(/startxref\n(\d+)/.exec(raw)![1]);
    expect(raw.slice(start, start + 4)).toBe('xref');
    [...raw.slice(start).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => expect(raw.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)).toBe(true));
    const text = pdfText(evil, 'transacoes');
    expect(text).toContain('Descri\u00e7\u00e3o');
    expect(text).toContain('=HYPERLINK\\("http://x";"y"\\)');
    expect(text).not.toContain('demonstra');
    expect(pdfText(demoData(T), 'mensal')).toContain('Dados de demonstra\u00e7\u00e3o');
    expect(winAnsi('Açaí 🍇 → “Ștefan” € 日')).toBe('A\u00e7a\u00ed  > \u0093Stefan\u0094 \u0080 ?');
  });
  it('XLSX: pacote completo, células numéricas e XML limpo', () => {
    const files = unzipSync(toXlsx(buildReport('transacoes', evil, P, T)));
    expect(Object.keys(files).sort()).toEqual(['[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml'].sort());
    const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
    expect(sheet).toContain('<c r="G2" s="1"><v>-1234.56</v></c>');
    expect(sheet).toContain('<c r="A2" s="3"><v>46032</v></c>'); // 10/01/2026
    expect(sheet).toContain('&lt;script&gt;');
    // eslint-disable-next-line no-control-regex
    expect(sheet).not.toMatch(/[\u0000-\u0008]/);
  });
  it('gera todos os relatórios, inclusive sem dados', () => {
    for (const { kind } of REPORTS) for (const d of [demoData(T), data({ accounts: [] })]) {
      const r = buildReport(kind, d, P, T);
      expect(r.tables.length).toBeGreaterThan(0);
      for (const t of r.tables) for (const row of t.rows) expect(row).toHaveLength(t.columns.length);
      expect(pdfText(d, kind) + toCsv(r)).not.toMatch(/NaN|undefined|Infinity/);
      expect(toXlsx(r).length).toBeGreaterThan(500);
    }
  });
});

describe('backup', () => {
  const d = demoData(T);
  const good = serializeBackup(d, '2026-01-15T12:00:00Z');
  it('ida e volta preserva tudo', () => { expect(parseBackup(good)).toEqual(d); });
  it('recusa arquivos malformados com mensagem em português', () => {
    const broken = (f: (x: any) => void) => { const o = JSON.parse(good); f(o); return JSON.stringify(o); };
    const cases = [
      '', 'null', '[]', '{}', good.slice(0, 500), broken((o) => { o.app = 'outro'; }), broken((o) => { delete o.data.accounts; }), broken((o) => { o.data.transactions[0].amount = 10.5; }),
      broken((o) => { o.data.transactions[0].amount = '10'; }), broken((o) => { o.data.transactions[0].date = '2026-02-30'; }), broken((o) => { o.data.transactions[0].type = 'x'; }),
      broken((o) => { o.data.transactions.push(o.data.transactions[0]); }), broken((o) => { o.data.accounts = []; }), broken((o) => { o.data.netWorthHistory[0].net += 1; }),
      broken((o) => { o.schemaVersion = 99; }), broken((o) => { o.data.budgets[0].categoryId = 'nada'; }),
    ];
    for (const c of cases) expect(() => parseBackup(c)).toThrow(/backup/i);
  });
  it('descarta campos desconhecidos', () => {
    const o = JSON.parse(good);
    o.data.accounts[0].hack = 1;
    o.data.extra = 1;
    expect(parseBackup(JSON.stringify(o))).toEqual(d);
  });
});
