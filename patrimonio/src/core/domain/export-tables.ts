import { strToU8, zipSync } from 'fflate';
import type { DateISO, FinanceData, Period } from '../types';
import { budgetSummary } from './budget';
import { ASSET_CLASS_LABELS, categoryById, institutionById } from './categories';
import { minDate, monthOf, monthRange, toDayNumber } from './dates';
import { formatDateAt, formatMonth } from './format';
import { categoryTotals, inRange, monthlyFlow, savingsRate, totals } from './ledger';
import { formatMoney, formatPct } from './money';
import { netWorthBreakdown, netWorthHistory } from './networth';
import { portfolioSummary } from './portfolio';

export type ReportKind = 'mensal' | 'transacoes' | 'categorias' | 'patrimonio' | 'investimentos' | 'orcamento';
export type ReportFormat = 'pdf' | 'xlsx' | 'csv';
export const REPORTS: { kind: ReportKind; label: string; description: string }[] = [
  { kind: 'mensal', label: 'Resumo financeiro', description: 'Receitas, despesas, economia e patrimônio do período' },
  { kind: 'transacoes', label: 'Movimentações', description: 'Todos os lançamentos, com conta, categoria e forma de pagamento' },
  { kind: 'categorias', label: 'Gastos por categoria', description: 'Total, participação e quantidade de lançamentos' },
  { kind: 'patrimonio', label: 'Evolução patrimonial', description: 'Ativos, dívidas e patrimônio líquido mês a mês' },
  { kind: 'investimentos', label: 'Carteira de investimentos', description: 'Posição, rentabilidade e vencimento de cada ativo' },
  { kind: 'orcamento', label: 'Orçamento', description: 'Planejado, realizado e projeção por categoria' },
];

export type CellType = 'text' | 'money' | 'pct' | 'date' | 'int';
export interface Column { label: string; type: CellType }
export type Cell = string | number | null;
export interface Table { title: string; columns: Column[]; rows: Cell[][]; /** última linha é um total */ total?: boolean }
export interface Report { title: string; subtitle: string; owner: string; demo: boolean; tables: Table[]; notes: string[] }

const text = (label: string): Column => ({ label, type: 'text' });
const money = (label: string): Column => ({ label, type: 'money' });
const pct = (label: string): Column => ({ label, type: 'pct' });

const METHODS = { pix: 'Pix', debito: 'Débito', credito: 'Crédito', boleto: 'Boleto', ted: 'TED', dinheiro: 'Dinheiro', outro: 'Outro' } as const;
const TYPES = { receita: 'Receita', despesa: 'Despesa', transferencia: 'Transferência' } as const;

function transactionsTable(data: FinanceData, p: Period): Table {
  const account = new Map(data.accounts.map((a) => [a.id, a.name]));
  const card = new Map(data.cards.map((c) => [c.id, `Cartão ${c.name}`]));
  const rows = data.transactions.filter((t) => inRange(t, p.from, p.to)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map((t): Cell[] => [
    t.date, t.installment ? `${t.description} (${t.installment.number}/${t.installment.total})` : t.description, TYPES[t.type], categoryById(t.categoryId).name,
    t.type === 'transferencia'
      ? `${account.get(t.accountId ?? '') ?? 'Externa'} → ${t.cardId ? card.get(t.cardId) ?? 'Cartão' : account.get(t.toAccountId ?? '') ?? 'Externa'}`
      : t.cardId ? card.get(t.cardId) ?? 'Cartão removido' : account.get(t.accountId ?? '') ?? '',
    METHODS[t.method],
    // Transferência aparece sem sinal: não é ganho nem perda.
    t.type === 'despesa' ? -t.amount : t.amount,
  ]);
  return { title: 'Movimentações', columns: [{ label: 'Data', type: 'date' }, text('Descrição'), text('Tipo'), text('Categoria'), text('Conta ou cartão'), text('Forma'), money('Valor')], rows };
}

function categoriesTable(data: FinanceData, p: Period): Table {
  const list = categoryTotals(data.transactions, p.from, p.to);
  return {
    title: 'Gastos por categoria', columns: [text('Categoria'), money('Total'), pct('Participação'), { label: 'Lançamentos', type: 'int' }], total: list.length > 0,
    rows: [...list.map((c): Cell[] => [c.category.name, c.total, c.share, c.count]), ...(list.length ? [['Total', list.reduce((s, c) => s + c.total, 0), 1, list.reduce((s, c) => s + c.count, 0)]] : [])],
  };
}

function investmentsTables(data: FinanceData, today: DateISO): Table[] {
  const p = portfolioSummary(data.investments, data.rates, today);
  return [
    {
      title: 'Posição', columns: [text('Ativo'), text('Classe'), text('Instituição'), money('Aplicado'), money('Valor atual'), money('Resultado'), pct('Rentabilidade'), text('Taxa'), { label: 'Vencimento', type: 'date' }], total: data.investments.length > 0,
      rows: [
        ...data.investments.map((i): Cell[] => [i.name, ASSET_CLASS_LABELS[i.assetClass], institutionById(i.institutionId).name, i.invested, i.currentValue, i.currentValue - i.invested, i.invested > 0 ? (i.currentValue - i.invested) / i.invested : null, i.rateLabel ?? null, i.maturity ?? null]),
        ...(data.investments.length ? [['Total', null, null, p.invested, p.current, p.gain, p.returnTotal, null, null] as Cell[]] : []),
      ],
    },
    {
      title: 'Crescimento em 12 meses', columns: [text('Origem'), money('Valor')],
      rows: [['Aportes realizados', p.growth.contributions], ['Rendimentos obtidos', p.growth.income], ['Variação de preços', p.growth.priceChange]],
    },
  ];
}

export function buildReport(kind: ReportKind, data: FinanceData, period: Period, today: DateISO): Report {
  const label = REPORTS.find((r) => r.kind === kind)!.label;
  const notes: string[] = [];
  let tables: Table[] = [];
  const months = monthRange(monthOf(period.from), monthOf(minDate(period.to, today))).slice(-120);
  if (kind === 'transacoes') tables = [transactionsTable(data, period)];
  if (kind === 'categorias') tables = [categoriesTable(data, period)];
  if (kind === 'investimentos') {
    tables = investmentsTables(data, today);
    if (data.rates.illustrative) notes.push('CDI e IPCA usados no app são ilustrativos, não dados oficiais.');
  }
  if (kind === 'patrimonio' || kind === 'mensal') {
    const history = new Map(netWorthHistory(data, 121, today).map((s) => [s.month, s]));
    const evolution: Table = {
      title: 'Evolução patrimonial', columns: [text('Mês'), money('Ativos'), money('Dívidas'), money('Patrimônio líquido'), money('Investido')],
      rows: months.flatMap((m): Cell[][] => { const s = history.get(m); return s ? [[formatMonth(m), s.assets, s.liabilities, s.net, s.invested]] : []; }),
    };
    if (kind === 'patrimonio') {
      const b = netWorthBreakdown(data, today);
      tables = [evolution, {
        title: 'Composição atual', columns: [text('Item'), money('Valor')], total: true,
        rows: [...b.assets.map((a): Cell[] => [a.label, a.value]), ...b.liabilities.map((l): Cell[] => [l.label, -l.value]), ['Patrimônio líquido', b.net]],
      }];
    } else {
      const { income, expense } = totals(data.transactions, period.from, period.to);
      tables = [
        { title: 'Resumo', columns: [text('Indicador'), money('Valor')], rows: [['Receitas', income], ['Despesas', expense], ['Economia', income - expense]] },
        { title: 'Mês a mês', columns: [text('Mês'), money('Receitas'), money('Despesas'), money('Economia'), pct('Taxa de poupança')], rows: monthlyFlow(data.transactions, months, today).map((f) => [formatMonth(f.month), f.income, f.expense, f.net, f.savingsRate]) },
        categoriesTable(data, period), evolution,
      ];
      const rate = savingsRate(income, expense);
      if (rate !== null) notes.push(`Taxa de poupança do período: ${formatPct(rate)}. Aportes em investimentos não contam como despesa.`);
    }
  }
  if (kind === 'orcamento') {
    const b = budgetSummary(data, monthOf(period.to), today);
    tables = [{
      title: `Orçamento de ${formatMonth(b.month, 'longo')}`, columns: [text('Categoria'), money('Orçamento'), money('Realizado'), money('Restante'), pct('Usado'), money('Projeção')], total: b.lines.length > 0,
      rows: [
        ...b.lines.map((l): Cell[] => [l.category.name, l.budget, l.spent, l.remaining, l.usedPct, l.projected]),
        ...(b.lines.length ? [['Total', b.budget, b.spent, b.budget - b.spent, b.budget > 0 ? b.spent / b.budget : null, b.projected] as Cell[]] : []),
      ],
    }];
  }
  return {
    title: label, owner: data.profile.name, demo: data.demo, tables, notes,
    subtitle: kind === 'investimentos' ? `Posição em ${formatDateAt(today, 'curta', today)}` : `${formatDateAt(period.from, 'curta', today)} a ${formatDateAt(period.to, 'curta', today)}`,
  };
}

const DEMO_NOTE = 'Dados de demonstração. Não representam uma pessoa real.';
const display = (v: Cell, type: CellType): string => {
  if (v === null) return '–';
  if (typeof v === 'string') return type === 'date' ? formatDateAt(v, 'curta', v) : v;
  return type === 'money' ? formatMoney(v) : type === 'pct' ? formatPct(v) : String(v);
};

// ───────────── CSV ─────────────

/** Texto iniciado por = + - @ vira fórmula ao abrir a planilha; o apóstrofo neutraliza. */
function csvText(s: string): string {
  const safe = /^[\s]*[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
const decimal = (n: number, digits: number) => n.toFixed(digits).replace('.', ',');

export function toCsv(report: Report): string {
  const cell = (v: Cell, type: CellType): string => {
    if (v === null) return '';
    if (typeof v === 'string') return csvText(type === 'date' ? formatDateAt(v, 'curta', v) : v);
    return type === 'money' ? decimal(v / 100, 2) : type === 'pct' ? `${decimal(v * 100, 2)}%` : String(v);
  };
  const lines: string[] = report.demo ? [csvText(DEMO_NOTE), ''] : [];
  report.tables.forEach((t, i) => {
    if (report.tables.length > 1) lines.push(...(i ? [''] : []), csvText(t.title));
    lines.push(t.columns.map((c) => csvText(c.label)).join(';'), ...t.rows.map((r) => r.map((v, k) => cell(v, t.columns[k].type)).join(';')));
  });
  return `\ufeff${lines.join('\r\n')}\r\n`;
}

// ───────────── HTML (PDF) ─────────────

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function toHtml(report: Report): string {
  const e = escapeHtml;
  const table = (t: Table) => `<section><h2>${e(t.title)}</h2>${t.rows.length ? `<table><thead><tr>${t.columns.map((c) => `<th class="${c.type}">${e(c.label)}</th>`).join('')}</tr></thead><tbody>${
    t.rows.map((r, i) => `<tr${t.total && i === t.rows.length - 1 ? ' class="total"' : ''}>${r.map((v, k) => {
      const type = t.columns[k].type;
      return `<td class="${type}${typeof v === 'number' && v < 0 ? ' neg' : ''}">${e(display(v, type))}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table>` : '<p class="empty">Não há registros neste período.</p>'}</section>`;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${e(report.title)}</title><style>
@page{margin:18mm 14mm}*{box-sizing:border-box}
body{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1b1f24;font-size:11px;line-height:1.45;margin:0;padding:24px}
header{border-bottom:2px solid #1b1f24;padding-bottom:12px;margin-bottom:20px}h1{font-size:24px;margin:0 0 4px;letter-spacing:-.02em}header p{margin:0;color:#5b6470;font-size:12px}
.demo{display:inline-block;margin-top:10px;padding:4px 10px;border:1px solid #b7791f;color:#8a5a12;border-radius:4px}
section{margin-bottom:24px}h2{font-size:14px;margin:0 0 8px;page-break-after:avoid}table{width:100%;border-collapse:collapse}thead{display:table-header-group}tr{page-break-inside:avoid}
th{text-align:left;font-weight:600;color:#5b6470;border-bottom:1px solid #c9ced6;padding:6px 8px 6px 0}td{padding:6px 8px 6px 0;border-bottom:1px solid #eceef1;vertical-align:top}
.money,.pct,.int{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.date{white-space:nowrap}.neg{color:#a3271f}.total td{font-weight:700;border-top:1px solid #1b1f24;border-bottom:0}
.empty,footer{color:#5b6470}footer{font-size:10px;margin-top:28px}</style></head><body><header><h1>${e(report.title)}</h1><p>${report.owner ? `${e(report.owner)} · ` : ''}${e(report.subtitle)}</p>${
    report.demo ? `<div class="demo">${DEMO_NOTE}</div>` : ''}</header>${report.tables.map(table).join('')}<footer>${report.notes.map((n) => `<p>${e(n)}</p>`).join('')}</footer></body></html>`;
}

// ───────────── XLSX ─────────────

// Caracteres de controle são ilegais em XML 1.0 e corrompem o arquivo inteiro.
// eslint-disable-next-line no-control-regex
const escapeXml = (s: string) => escapeHtml(s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, ''));
const columnName = (i: number): string => (i >= 26 ? columnName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
const STYLE: Record<CellType, number> = { text: 0, money: 1, pct: 2, date: 3, int: 4 };
const HEADER = 5;
const TITLE = 6;
const BOLD = 7; // + STYLE: mesma formatação em negrito, para totais
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function sheetXml(t: Table, note: string | null): string {
  const str = (ref: string, v: string, s: number) => `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(v)}</t></is></c>`;
  const rows: string[] = [];
  if (note) rows.push(`<row r="1">${str('A1', note, TITLE)}</row>`);
  const head = rows.length + 1;
  rows.push(`<row r="${head}">${t.columns.map((c, k) => str(`${columnName(k)}${head}`, c.label, HEADER)).join('')}</row>`);
  t.rows.forEach((r, i) => {
    const n = head + 1 + i;
    const bold = t.total && i === t.rows.length - 1 ? BOLD : 0;
    rows.push(`<row r="${n}">${r.map((v, k) => {
      if (v === null) return '';
      const type = t.columns[k].type;
      const ref = `${columnName(k)}${n}`;
      if (typeof v === 'string' && type !== 'date') return str(ref, v, STYLE.text + bold);
      // Datas são dias desde 30/12/1899; dinheiro vai em reais.
      const value = typeof v === 'string' ? toDayNumber(v) + 25569 : type === 'money' ? v / 100 : v;
      return `<c r="${ref}" s="${STYLE[type] + bold}"><v>${value}</v></c>`;
    }).join('')}</row>`);
  });
  const width = (k: number) => Math.min(48, Math.max(12, t.columns[k].label.length + 4, ...t.rows.slice(0, 300).map((r) => display(r[k], t.columns[k].type).length + 3)));
  return `${XML}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${head}" topLeftCell="A${head + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${
    t.columns.map((_, k) => `<col min="${k + 1}" max="${k + 1}" width="${width(k)}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData></worksheet>`;
}

export function toXlsx(report: Report): Uint8Array {
  const used = new Set<string>();
  const names = report.tables.map((t, i) => {
    let name = t.title.replace(/[[\]:*?/\\']/g, ' ').slice(0, 31).trim() || `Planilha ${i + 1}`;
    if (used.has(name.toLowerCase())) name = `${name.slice(0, 27)} ${i + 1}`;
    used.add(name.toLowerCase());
    return name;
  });
  const formats = [0, 164, 165, 14, 1];
  const xf = (fmt: number, font: number, fill = 0) => `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"${fill ? ' applyFill="1"' : ''}/>`;
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(`${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${
      names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': strToU8(`${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    'xl/workbook.xml': strToU8(`${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${names.map((n, i) => `<sheet name="${escapeXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': strToU8(`${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${
      names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`),
    'xl/styles.xml': strToU8(`${XML}<styleSheet xmlns="${NS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00;[Red]\\-&quot;R$&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EBEF"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12">${
      formats.map((f) => xf(f, 0)).join('')}${xf(0, 1, 2)}${xf(0, 1)}${formats.map((f) => xf(f, 1)).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`),
  };
  report.tables.forEach((t, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(t, report.demo ? DEMO_NOTE : null)); });
  return zipSync(files, { level: 6, mtime: new Date(2020, 0, 1) });
}

export const reportFileName = (kind: ReportKind, format: ReportFormat, period: Period): string => `patrimonio-${kind}-${period.from}-a-${period.to}.${format}`;
