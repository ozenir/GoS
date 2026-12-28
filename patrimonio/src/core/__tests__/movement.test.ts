import { describe, expect, it } from 'vitest';

import { movementKind } from '../domain/movement';

const kind = (merchant: string, categoryId: string, type: 'despesa' | 'receita' | 'transferencia' = 'despesa') =>
  movementKind({ type, categoryId, merchant, description: merchant });

describe('tipo da movimentação', () => {
  it('detalha a categoria pelo estabelecimento', () => {
    expect(kind('Assaí Atacadista', 'alimentacao')).toBe('mercado');
    expect(kind('Padaria Real', 'alimentacao')).toBe('padaria');
    expect(kind('iFood', 'alimentacao')).toBe('delivery');
    expect(kind('Uber', 'transporte')).toBe('corrida');
    expect(kind('Posto Ipiranga', 'transporte')).toBe('combustivel');
    expect(kind('Farmácia Pague Menos', 'saude')).toBe('farmacia');
    expect(kind('LATAM Airlines', 'lazer')).toBe('viagem');
    expect(kind('Tok&Stok', 'moradia')).toBe('casa');
  });
  it('sem pista no texto, fica o ícone da categoria', () => {
    expect(kind('Cantina Bela Vista', 'alimentacao')).toBe('alimentacao');
    expect(kind('Netflix', 'assinaturas')).toBe('assinaturas');
    expect(kind('Qualquer', 'categoria-que-nao-existe')).toBe('outros');
  });
  it('a categoria escolhida manda no texto', () => {
    expect(kind('Uber', 'lazer')).toBe('lazer');
    expect(kind('Posto Ipiranga', 'investimentos', 'receita')).toBe('investimentos');
    expect(kind('Uber', 'transferencia', 'transferencia')).toBe('transferencia');
  });
});
