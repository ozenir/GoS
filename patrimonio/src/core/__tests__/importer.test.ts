import { describe, expect, it } from 'vitest';
import type { FinanceData, ImportPreview } from '../types';
import { applyImport, parseCsvRows, parseStatement } from '../domain/importer';
import { cardInvoices } from '../domain/cards';
import { accountBalances, totals } from '../domain/ledger';
import { card, data, tx } from './helpers';

let k = 0;
const newId = () => `n${++k}`;
const commit = (d: FinanceData, p: ImportPreview) => {
  const { count, ...rest } = applyImport(d, p, newId);
  return { count, data: { ...d, ...rest } };
};

const SGML = `OFXHEADER:100
DATA:OFXSGML
<OFX><SIGNONMSGSRSV1><SONRS><FI><ORG>Banco Itau<FID>341</FI></SONRS></SIGNONMSGSRSV1>
<BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>0341<ACCTID>12345-6</BANKACCTFROM>
<BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20260105100000[-3:BRT]
<TRNAMT>-1234,56
<FITID>F1
<MEMO>POSTO SHELL &amp; CIA
</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20260106<TRNAMT>5000.00<FITID>F2<MEMO>SALARIO</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20269999<TRNAMT>-1.00<FITID>F3<MEMO>RUIM</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260107<TRNAMT>abc<FITID>F4<MEMO>RUIM</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

describe('OFX', () => {
  it('lê SGML sem fechamento de tags, com vírgula ou ponto decimal', () => {
    const p = parseStatement(SGML, 'extrato.ofx', data());
    expect(p.format).toBe('ofx');
    expect(p.accountId).toBe('a'); // pelo código 341
    expect(p.rows.map((r) => r.transaction)).toMatchObject([
      { type: 'despesa', amount: 123_456, date: '2026-01-05', description: 'POSTO SHELL & CIA', categoryId: 'transporte', externalId: 'F1', accountId: 'a', source: 'arquivo' },
      { type: 'receita', amount: 500_000, date: '2026-01-06', categoryId: 'salario' },
    ]);
    expect(p.errors).toEqual(['Lançamento 3: data ausente ou inválida.', 'Lançamento 4: valor ausente ou inválido.']);
  });
  it('lê XML e fatura de cartão', () => {
    const xml = `<?xml version="1.0"?><OFX><CREDITCARDMSGSRSV1><CCSTMTTRNRS><CCSTMTRS><CCACCTFROM><ACCTID>XXXX1234</ACCTID></CCACCTFROM><BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20260104</DTPOSTED><TRNAMT>-59.90</TRNAMT><FITID>1</FITID><NAME>NETFLIX</NAME></STMTTRN>
      <STMTTRN><TRNTYPE>CREDIT</TRNTYPE><DTPOSTED>20260110</DTPOSTED><TRNAMT>100.00</TRNAMT><FITID>2</FITID><MEMO>PAGAMENTO RECEBIDO</MEMO></STMTTRN>
    </BANKTRANLIST></CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1></OFX>`;
    const p = parseStatement(xml, 'fatura.ofx', data({ cards: [card()] }));
    expect(p.cardId).toBe('c');
    expect(p.rows[0].transaction).toMatchObject({ type: 'despesa', amount: 5_990, cardId: 'c', method: 'credito', categoryId: 'assinaturas' });
    expect(p.rows[0].transaction.accountId).toBeUndefined();
    expect(p.rows[1].transaction).toMatchObject({ type: 'transferencia', cardId: 'c' });
  });
  it('não importa o mesmo FITID duas vezes', () => {
    const first = commit(data(), parseStatement(SGML, 'e.ofx', data()));
    expect(first.count).toBe(2);
    const again = parseStatement(SGML, 'e.ofx', first.data);
    expect(again.rows.map((r) => r.duplicate)).toEqual([true, true]);
    expect(commit(first.data, again).count).toBe(0);
  });
  it('arquivo quebrado vira erro, não exceção', () => {
    for (const t of ['', '<OFX>', '<OFX><STMTTRN>', '\u0000\u0001', '{"a":1}', 'a;b;c\n1;2;3', '"aberta', ';;;;\n;;;']) {
      const p = parseStatement(t, 'x', data());
      expect(p.rows).toEqual([]);
      expect(p.errors.length).toBeGreaterThan(0);
    }
  });
});

describe('CSV', () => {
  it('conta Nubank', () => {
    const p = parseStatement('Data,Valor,Identificador,Descrição\n02/01/2026,-45.90,id-1,Compra no débito - PADARIA REAL\n03/01/2026,1500.00,id-2,Transferência recebida pelo Pix - MARIA\n', 'NU_1.csv', data());
    expect(p.accountId).toBe('b');
    expect(p.rows.map((r) => r.transaction)).toMatchObject([
      { type: 'despesa', amount: 4_590, date: '2026-01-02', categoryId: 'alimentacao', externalId: 'id-1', method: 'debito' }, { type: 'receita', amount: 150_000, method: 'pix' },
    ]);
  });
  it('cartão Nubank: compra positiva, estorno e pagamento negativos, parcelas', () => {
    const csv = 'date,title,amount\n2026-01-05,Uber,25.90\n2026-01-06,Loja Azul - Parcela 2/4,100.00\n2026-01-07,Pagamento recebido,-300.00\n2026-01-08,"Estorno de ""Uber""",-25.90\n';
    const d = data({ cards: [card()] });
    const p = parseStatement(csv, 'nubank-2026-01.csv', d);
    expect(p.cardId).toBe('c');
    expect(p.rows.map((r) => [r.transaction.type, r.transaction.amount, r.transaction.categoryId])).toEqual([
      ['despesa', 2_590, 'transporte'], ['despesa', 10_000, 'compras'], ['transferencia', 30_000, 'transferencia'], ['receita', 2_590, 'transporte'],
    ]);
    const done = commit(d, p);
    expect(done.count).toBe(4);
    // Parcelas 3 e 4 já são compromisso.
    const parts = done.data.transactions.filter((t) => t.installment).map((t) => [t.installment!.number, t.date]);
    expect(parts).toEqual([[2, '2026-01-06'], [3, '2026-02-06'], [4, '2026-03-06']]);
    expect(cardInvoices(done.data, 'c', '2026-01-15').map((i) => [i.month, i.total])).toEqual([['2026-02', 10_000], ['2026-03', 10_000], ['2026-04', 10_000]]);
    // A fatura seguinte traz a parcela 3: não pode entrar de novo.
    const next = parseStatement('date,title,amount\n2026-02-06,Loja Azul - Parcela 3/4,100.00\n', 'nubank-2026-02.csv', done.data);
    expect(next.rows[0].duplicate).toBe(true);
  });
  it('genérico com ponto e vírgula, preâmbulo, aspas e linhas ruins', () => {
    const csv = '\ufeffExtrato conta corrente\nPeríodo;01/01/2026 a 31/01/2026\n\nData;Histórico;Valor;Saldo\n05/01/2026;"MERCADO; SILVA";-1.234,56;10,00\n06/01/2026;SALDO DO DIA;;10,00\n32/01/2026;X;1,00;\n07/01/26;TED;R$ 2.000,00;\n08/01/2026;Y;zz;\n';
    const p = parseStatement(csv, 'extrato.csv', data());
    expect(p.rows.map((r) => [r.transaction.date, r.transaction.amount, r.transaction.type, r.transaction.description])).toEqual([
      ['2026-01-05', 123_456, 'despesa', 'MERCADO; SILVA'], ['2026-01-07', 200_000, 'receita', 'TED'],
    ]);
    expect(p.errors).toEqual(['Linha 7: data ausente ou inválida.', 'Linha 9: valor ausente ou inválido.']);
  });
  it('colunas de crédito e débito, sufixo C/D e arquivo sem cabeçalho', () => {
    const a = parseStatement('Data;Lançamento;Crédito;Débito\n05/01/2026;A;100,00;\n06/01/2026;B;;30,00\n', 'x.csv', data());
    expect(a.rows.map((r) => [r.transaction.type, r.transaction.amount])).toEqual([['receita', 10_000], ['despesa', 3_000]]);
    const b = parseStatement('Data;Descrição;Valor\n05/01/2026;A;100,00 D\n06/01/2026;B;40,00 C\n', 'x.csv', data());
    expect(b.rows.map((r) => [r.transaction.type, r.transaction.amount])).toEqual([['despesa', 10_000], ['receita', 4_000]]);
    const c = parseStatement('05/01/2026;Farmácia Popular;-12,34\n06/01/2026;Pix;5,00\n', 'x.csv', data());
    expect(c.rows.map((r) => [r.transaction.type, r.transaction.amount, r.transaction.description])).toEqual([['despesa', 1_234, 'Farmácia Popular'], ['receita', 500, 'Pix']]);
  });
  it('respeita aspas, aspas duplicadas e quebra de linha no campo', () => {
    expect(parseCsvRows('a,"b ""c"", d","e\nf"\r\n1,2,3', ',')).toEqual([['a', 'b "c", d', 'e\nf'], ['1', '2', '3']]);
  });
});

describe('duplicatas, transferências e destino', () => {
  const two = 'Data;Descrição;Valor\n05/01/2026;Metrô;-5,20\n05/01/2026;Metrô;-5,20\n';
  const pick = (p: ImportPreview, accountId: string): ImportPreview => ({ ...p, accountId });

  it('exige conta quando não dá para adivinhar e aplica a escolhida', () => {
    const p = parseStatement(two, 'x.csv', data());
    expect(p.accountId).toBeUndefined();
    expect(() => commit(data(), p)).toThrow('Escolha a conta');
    const first = commit(data(), pick(p, 'a'));
    expect(first.count).toBe(2); // idênticas dentro do arquivo não são duplicatas
    expect(accountBalances(first.data, '2026-01-31').a).toBe(98_960);
    const again = commit(first.data, pick(parseStatement(two, 'x.csv', first.data), 'a'));
    expect(again.count).toBe(0);
    const three = commit(first.data, pick(parseStatement(`${two}05/01/2026;Metrô;-5,20\n`, 'x.csv', first.data), 'a'));
    expect(three.count).toBe(1);
  });
  it('reconhece lançamento digitado à mão no mesmo dia e valor', () => {
    const d = data({ transactions: [tx({ description: 'mercado da esquina', amount: 8_000, date: '2026-01-05' })] });
    expect(commit(d, pick(parseStatement('Data;Descrição;Valor\n05/01/2026;MERC 88;-80,00\n', 'x.csv', d), 'a')).count).toBe(0);
  });
  it('junta as duas pontas de uma transferência entre contas próprias', () => {
    const csv = (v: string) => `Data;Descrição;Valor\n05/01/2026;PIX TRANSF;${v}\n`;
    const out = commit(data(), pick(parseStatement(csv('-300,00'), 'x.csv', data()), 'a'));
    expect(totals(out.data.transactions, '2026-01-01', '2026-01-31').expense).toBe(30_000); // ainda não dá para saber
    const p = parseStatement(csv('300,00'), 'nubank.csv', out.data);
    expect(p.rows[0].transaction).toMatchObject({ type: 'transferencia', accountId: 'a', toAccountId: 'b' });
    const both = commit(out.data, p);
    expect(both.data.transactions).toHaveLength(1);
    expect(totals(both.data.transactions, '2026-01-01', '2026-01-31')).toEqual({ income: 0, expense: 0 });
    expect(accountBalances(both.data, '2026-01-31')).toEqual({ a: 70_000, b: 30_000 });
    // Reimportar qualquer um dos lados não acrescenta nada.
    expect(commit(both.data, parseStatement(csv('300,00'), 'nubank.csv', both.data)).count).toBe(0);
    expect(commit(both.data, pick(parseStatement(csv('-300,00'), 'itau.csv', both.data), 'a')).count).toBe(0);
  });
  it('duas transferências iguais no mesmo dia continuam sendo duas', () => {
    const ofx = (ids: string[]) => `<OFX><BANKID>0341</BANKID>${ids.map((i) => `<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260105<TRNAMT>-50.00<FITID>${i}<MEMO>TED ENTRE CONTAS</STMTTRN>`).join('')}</OFX>`;
    const one = commit(data(), parseStatement(ofx(['A']), 'x.ofx', data()));
    expect(one.count).toBe(1);
    expect(commit(one.data, parseStatement(ofx(['B', 'A']), 'x.ofx', one.data)).count).toBe(1);
  });
  it('trocar a conta na prévia muda só a ponta do arquivo', () => {
    const d = data({ transactions: [tx({ type: 'receita', categoryId: 'extras', amount: 5_000, accountId: 'b', date: '2026-01-05', description: 'PIX RECEBIDO', source: 'arquivo' })] });
    d.accounts.push({ ...d.accounts[0], id: 'z', institutionId: 'caixa' });
    const p = parseStatement('Data;Descrição;Valor\n05/01/2026;PIX ENVIADO;-50,00\n', 'itau.csv', d);
    expect(p.rows[0].transaction).toMatchObject({ accountId: 'a', toAccountId: 'b' });
    const r = commit(d, pick(p, 'z'));
    expect(r.data.transactions).toHaveLength(1);
    expect(r.data.transactions[0]).toMatchObject({ type: 'transferencia', accountId: 'z', toAccountId: 'b' });
  });
  it('reconhece o extrato do Sofisa pelo código do banco e pelo nome do arquivo', () => {
    const d = data();
    d.accounts.push({ ...d.accounts[0], id: 's', institutionId: 'sofisa' });
    const ofx = '<OFX><BANKID>0637</BANKID><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20260105<TRNAMT>-50.00<FITID>S1<MEMO>PADARIA</STMTTRN></OFX>';
    expect(parseStatement(ofx, 'extrato.ofx', d).rows[0].transaction.accountId).toBe('s');
    expect(parseStatement('Data;Descrição;Valor\n05/01/2026;PADARIA;-50,00\n', 'extrato-sofisa.csv', d).rows[0].transaction.accountId).toBe('s');
  });
  it('pagamento de fatura no extrato quita a fatura e não é despesa', () => {
    const d = data({ cards: [card()], transactions: [tx({ cardId: 'c', date: '2025-12-20', amount: 45_000 })] });
    const r = commit(d, pick(parseStatement('Data;Descrição;Valor\n10/01/2026;PAGAMENTO FATURA CARTAO;-450,00\n', 'itau.csv', d), 'a'));
    expect(r.data.paidInvoices).toEqual(['c:2026-01']);
    expect(totals(r.data.transactions, '2026-01-01', '2026-01-31').expense).toBe(0);
    expect(accountBalances(r.data, '2026-01-31').a).toBe(55_000);
  });
  it('reconhece transferência pelo nome completo do titular', () => {
    const d = data();
    d.profile = { name: 'Ana Souza Lima', onboarded: true };
    const p = parseStatement('Data;Descrição;Valor\n05/01/2026;TED ANA SOUZA LIMA;-100,00\n', 'itau.csv', d);
    expect(p.rows[0].transaction).toMatchObject({ type: 'transferencia', accountId: 'a' });
  });
  it('fatura sem cartão cadastrado explica o que falta', () => {
    const p = parseStatement('date,title,amount\n2026-01-05,Uber,25.90\n', 'nubank.csv', data());
    expect(() => commit(data(), p)).toThrow('Cadastre ou escolha o cartão');
  });
});
