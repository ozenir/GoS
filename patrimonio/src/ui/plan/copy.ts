import { type PlanAnswers, type PlanStep, varies } from '@/core';

import type { Pose } from '../tour/chapters';

export interface Copy { chapter: string; pose: Pose; title: string; body: string; why?: string }

/** As perguntas do Patrick. Título curto, para caber ao lado dele; `why` diz para que a resposta serve. */
export function copyOf(step: PlanStep, a: PlanAnswers): Copy {
  switch (step) {
    case 'casa': return { chapter: 'Sua vida', pose: 'feliz', title: 'Quem vive com esse dinheiro?', body: 'Conte todo mundo que depende deste orçamento, **incluindo você**.', why: 'cada pessoa a mais muda o mercado, as contas e o tamanho da reserva.' };
    case 'moradia': return { chapter: 'Sua vida', pose: 'legal', title: 'Como é a sua casa?', body: 'Morar costuma ser o **maior gasto** do mês, e o mais difícil de mudar depressa. Por isso ele não entra nos cortes.' };
    case 'locomocao': return { chapter: 'Sua vida', pose: 'surpresa', title: 'Como você se locomove?', body: 'Marque **tudo o que usa** em um mês comum.' };
    case 'trabalho': return { chapter: 'Sua renda', pose: 'legal', title: 'De onde vem sua renda?', body: 'Pense na fonte que **paga a maior parte** das contas.', why: 'renda que varia pede um orçamento mais cauteloso e uma reserva maior.' };
    case 'renda': return varies(a.job)
      ? { chapter: 'Sua renda', pose: 'moeda', title: 'Quanto entra em um mês fraco?', body: 'Lembre dos últimos seis meses e use **o pior deles**, já sem impostos e custos do trabalho.', why: 'se o plano couber no mês ruim, ele cabe em todos. O que passar disso vira reserva.' }
      : { chapter: 'Sua renda', pose: 'moeda', title: 'Quanto cai na sua conta?', body: 'Use o valor **líquido**, o que sobra depois dos descontos. Não conte 13º, férias nem horas extras.' };
    case 'extra': return { chapter: 'Sua renda', pose: 'feliz', title: 'Entra mais algum dinheiro?', body: 'Freela, aluguel recebido, pensão, vendas ou a renda de **quem divide as contas** com você.' };
    case 'conta': return { chapter: 'Seu dinheiro hoje', pose: 'legal', title: 'Qual conta você mais usa?', body: 'Diga o banco e o **saldo de agora**. É o ponto de partida do app. Nunca pedimos senha nem número da conta.' };
    case 'guardado': return { chapter: 'Seu dinheiro hoje', pose: 'moeda', title: 'Já tem algum guardado?', body: 'Some o que você **não pretende gastar** este mês. Se não tiver nada, deixe em zero: é daqui que a gente começa.' };
    case 'gastos_casa': return { chapter: 'Seus gastos', pose: 'surpresa', title: 'Quanto custa a sua casa?', body: a.home === 'financiada' ? 'Em um mês comum. Em **Moradia**, só condomínio e manutenção: a parcela do imóvel vem daqui a pouco.' : 'Em um mês comum. Em **Moradia**, some aluguel, condomínio e manutenção. Em **Contas**, luz, água, gás e internet.' };
    case 'gastos_cuidado': return { chapter: 'Seus gastos', pose: 'feliz', title: 'E para ir e vir e se cuidar?', body: 'Combustível, passagens, plano de saúde, remédios, cursos. **Não inclua** parcela de carro nem de empréstimo.' };
    case 'gastos_vida': return { chapter: 'Seus gastos', pose: 'risada', title: 'E a parte boa da vida?', body: 'Restaurante, passeio, compras, streaming. **Sem julgamento**: um plano sem lazer não dura três meses.' };
    case 'ano': return { chapter: 'Seus gastos', pose: 'surpresa', title: 'E as contas de uma vez por ano?', body: 'IPVA, IPTU, matrícula, material escolar, seguro à vista. Some **o ano inteiro**.', why: 'são as contas que mais quebram um orçamento, porque todo mundo esquece delas.' };
    case 'dividas': return { chapter: 'Dívidas e objetivos', pose: 'legal', title: 'Tem alguma dívida hoje?', body: 'Marque as que existem e conte o básico de cada uma. **Compra normal no cartão**, paga em dia, não é dívida.' };
    case 'metas': return { chapter: 'Dívidas e objetivos', pose: 'moeda', title: 'O que você quer conquistar?', body: 'Escolha até **três objetivos**. A reserva de emergência já está no plano: dela eu cuido.' };
    case 'fim_do_mes': return { chapter: 'Seu jeito', pose: 'surpresa', title: 'Como termina o seu mês?', body: 'A sensação conta tanto quanto os números. Se as duas não baterem, eu **aviso você**.' };
    case 'escapa': return { chapter: 'Seu jeito', pose: 'feliz', title: 'Onde o dinheiro escapa?', body: 'Marque onde você **gasta mais do que gostaria**. É por aí que os ajustes começam.' };
    case 'fica': return { chapter: 'Seu jeito', pose: 'legal', title: 'Do que você não abre mão?', body: 'Escolha até **três**. Eu quase não mexo nelas, e busco o ajuste em outro lugar.' };
    case 'ritmo': return { chapter: 'Seu jeito', pose: 'moeda', title: 'Qual ritmo combina com você?', body: 'Vou montar **os três planos** de qualquer forma. A sua resposta só diz por qual começar.' };
    case 'diagnostico': return { chapter: 'Seu retrato', pose: 'legal', title: 'Este é o seu mês hoje', body: '' };
    case 'propostas': return { chapter: 'Seu plano', pose: 'moeda', title: 'Três caminhos para você', body: '' };
    case 'confirmar': return { chapter: 'Seu plano', pose: 'feliz', title: 'Posso montar assim?', body: 'Marque o que devo criar no app. **Nada é apagado**, e dá para mudar tudo depois.' };
  }
}
