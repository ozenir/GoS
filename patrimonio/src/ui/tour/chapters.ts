import type { FinanceData } from '@/core';

import type { IconName } from '../icons';

export type Pose = 'aceno' | 'feliz' | 'legal' | 'moeda' | 'risada' | 'surpresa';

/** Os dados, mais o vínculo com o servidor quando houver. */
type Data = FinanceData & { link?: object | null };

export interface Step {
  /** Tela onde a explicação acontece. */
  path: string | ((s: Data) => string);
  /** `id` do <Spot> iluminado; sem ele, o balão fica no centro. */
  target?: string;
  pose: Pose;
  title: string;
  /** **negrito** marca os nomes que a pessoa vai encontrar na tela. */
  body: string;
  tip?: string;
  /** Convite para mexer no próprio elemento, que fica tocável. */
  play?: string;
  /** O passo só entra quando a tela tem o que mostrar. */
  when?: (s: Data) => boolean;
  /** Se não couber inteiro, mostra o fim: é onde está o gráfico do cartão. */
  end?: boolean;
}

export interface Chapter {
  id: string;
  title: string;
  sub: string;
  icon: IconName;
  steps: Step[];
  done: { title: string; body: string };
}

const contas = (s: FinanceData) => s.accounts.length > 0 || s.transactions.length > 0;
const mov = (s: FinanceData) => s.transactions.length > 0;
const cartao = (s: FinanceData) => s.cards.length > 0;
const orcamento = (s: FinanceData) => s.budgets.length > 0;
const invest = (s: FinanceData) => s.investments.length > 0;
const bens = (s: FinanceData) => contas(s) || cartao(s) || invest(s) || s.assets.length > 0 || s.debts.length > 0;
const meta = (s: FinanceData) => s.goals.length > 0;
/** A primeira meta em andamento: é a que tem projeção para explicar. */
const metaAberta = (s: FinanceData) => s.goals.find((g) => g.saved < g.target && g.deadline.slice(0, 7) > new Date().toISOString().slice(0, 7));
const naMeta = (s: FinanceData) => { const g = metaAberta(s); return g ? `/metas/${g.id}` : '/planejamento'; };
const comProjecao = (s: FinanceData) => !!metaAberta(s);
const comSalario = (s: FinanceData) => s.transactions.some((t) => t.type === 'receita' && t.categoryId === 'salario');
const sem = (f: (s: Data) => boolean) => (s: Data) => !f(s);
const noServidor = (s: Data) => !!s.link;
const lancamento = (s: FinanceData) => { const t = s.transactions.find((x) => x.type === 'despesa') ?? s.transactions[0]; return t ? `/transacao/${t.id}` : '/movimentacoes'; };
/** O investimento com taxa contratada é o que tem comparação para explicar. */
const comTaxa = (s: FinanceData) => s.investments.find((x) => x.rateLabel);
const noInvestimento = (s: FinanceData) => { const x = comTaxa(s); return x ? `/investimentos/${x.id}` : '/investimentos'; };
/** Celular com o app ainda aberto pelo navegador. */
const noNavegador = () => typeof document !== 'undefined' && /iPhone|iPad|Android/.test(navigator.userAgent) && !globalThis.matchMedia?.('(display-mode: standalone)').matches;

export const CHAPTERS: Chapter[] = [
  {
    id: 'inicio',
    title: 'Conheça o Início',
    sub: 'Patrimônio, saldos, resumo e gráficos',
    icon: 'house',
    steps: [
      {
        path: '/', pose: 'aceno',
        title: 'Olá, {nome}!',
        body: 'Eu sou o **Patrick** e vou ser seu guia por aqui. Em cada parada eu ilumino uma parte do app e explico **o que é**, **para que serve** e **como usar**.',
        tip: 'Avance e volte no seu ritmo. Toque no X para parar quando quiser: o tutorial fica guardado comigo, em Mais.',
      },
      {
        path: '/', target: 'inicio.primeiros', when: sem(contas), pose: 'moeda',
        title: 'Por onde começar',
        body: 'Seu app está limpo, esperando seus dados. Comece pela **conta que você mais usa** e informe o saldo de hoje. Cartões, investimentos e metas podem vir depois.',
        tip: 'Com a primeira conta cadastrada, esta tela vira seu painel, com saldo, resumo e gráficos.',
      },
      {
        path: '/', target: 'inicio.patrimonio', when: contas, pose: 'moeda',
        title: 'Seu patrimônio líquido',
        body: 'É tudo o que você **tem** menos tudo o que você **deve**. Contas, investimentos e bens somam; faturas e dívidas subtraem.',
        tip: 'Olhe menos para o valor e mais para a direção: a linha de baixo mostra quanto ele mudou neste mês.',
      },
      {
        path: '/', target: 'inicio.saldos', when: contas, pose: 'feliz',
        title: 'O que forma esse número',
        body: '**Disponível** é o dinheiro nas contas, pronto para usar. **Investido** é o que está aplicado. **Dívidas** é o que falta pagar, incluindo os cartões.',
        tip: 'Toque em qualquer um dos três para ver de onde ele vem.',
      },
      {
        path: '/', target: 'inicio.olho', pose: 'surpresa',
        title: 'Alguém olhando sua tela?',
        body: 'Este olho esconde todos os valores do app de uma vez. Os gráficos continuam aparecendo, sem os números.',
        play: 'Toque no olho e veja os valores sumirem. Toque de novo para trazê-los de volta.',
      },
      {
        path: '/', target: 'inicio.sino', pose: 'surpresa',
        title: 'O sino avisa antes',
        body: 'Fatura perto de vencer, gasto fora do comum, meta atrasada: tudo isso aparece aqui. O número no sino mostra **quantos avisos pedem atenção**.',
        tip: 'Toque em um aviso para ir direto ao lugar de resolver.',
      },
      {
        path: '/', target: 'inicio.atalhos', when: contas, pose: 'legal',
        title: 'Atalhos do dia a dia',
        body: '**Importar** traz o extrato do banco. **Conexões** reúne suas contas. **Calendário** mostra o que vence. **Simular** faz contas de juros e parcelas. **Assistente** responde perguntas.',
      },
      {
        path: '/', target: 'inicio.cartoes', when: (s) => mov(s) && cartao(s), pose: 'legal',
        title: 'Seus cartões em uma pilha',
        body: 'Cada cartão tem as cores do banco dele e mostra a fatura atual. Toque em um cartão para ver limite, faturas e compras.',
      },
      {
        path: '/', target: 'inicio.resumo', when: mov, pose: 'moeda',
        title: 'O resumo do período',
        body: 'Escolha o **período** nos botões e os quadros se ajustam: quanto entrou, quanto saiu e quanto rendeu. A **taxa de poupança** é a parte da sua renda que sobrou.',
        tip: 'Se você recebeu R$ 1.000 e gastou R$ 800, sua taxa de poupança é de 20%.',
      },
      {
        path: '/', target: 'inicio.grafico', end: true, when: mov, pose: 'feliz',
        title: 'Leia qualquer ponto do gráfico',
        body: 'A linha mostra quanto você gastou ao longo do período. Os picos são os momentos em que mais dinheiro saiu.',
        play: 'Toque na linha ou deslize o dedo para os lados. O ponto escolhido continua marcado quando você solta.',
      },
      {
        path: '/', target: 'inicio.categorias', when: mov, pose: 'feliz',
        title: 'Para onde o dinheiro foi',
        body: 'Cada fatia é uma categoria, e quanto maior a fatia, maior o gasto. É o jeito mais rápido de descobrir onde vale economizar.',
        play: 'Toque em uma fatia ou em um nome da lista para ver o valor.',
      },
      {
        path: '/', target: 'nav.abas', pose: 'legal',
        title: 'Tudo fica em cinco lugares',
        body: '**Início** resume. **Extrato** lista o que entrou e saiu. **Planejar** cuida do orçamento e das metas. **Patrimônio** mostra o que você tem. **Mais** guarda o resto.',
      },
    ],
    done: { title: 'Você já conhece o Início!', body: 'Agora vamos ao que faz o app funcionar: registrar o que entra e o que sai.' },
  },
  {
    id: 'extrato',
    title: 'Registre e encontre',
    sub: 'Lançamentos, busca, importação e contas',
    icon: 'arrow-left-right',
    steps: [
      {
        path: '/movimentacoes', target: 'nav.adicionar', pose: 'moeda',
        title: 'O botão mais importante',
        body: 'Gastou ou recebeu? Toque no **+**, digite o valor, diga de onde o dinheiro saiu e escolha a categoria. Pronto: saldo, gráficos e orçamento se atualizam sozinhos.',
        tip: 'Nas compras no cartão dá para informar o número de parcelas, e o app distribui cada uma na fatura certa.',
      },
      {
        path: '/movimentacoes', target: 'extrato.dia', when: mov, pose: 'feliz',
        title: 'Tudo separado por dia',
        body: 'Ao lado da data está o total do dia. O desenho de cada linha mostra o tipo de gasto ou receita. **Toque** em uma linha para ver os detalhes e corrigir.',
        tip: 'Arraste a linha para a esquerda para trocar a categoria ou excluir.',
      },
      {
        path: lancamento, target: 'transacao.detalhes', when: mov, pose: 'moeda',
        title: 'Por dentro de um lançamento',
        body: 'Conta, forma de pagamento, parcela: está tudo aqui. Toque em **Categoria** para corrigir só ela, ou no lápis, no alto da tela, para mudar o resto.',
        tip: 'Se você pedir, o app aprende a categoria e faz igual nas próximas compras do mesmo lugar.',
      },
      {
        path: '/categorias', target: 'categorias.suas', pose: 'feliz',
        title: 'Categorias do seu jeito',
        body: 'O app já vem com mais de 30. Faltou alguma? Crie a sua com nome, desenho e cor, e ela passa a aparecer na hora de registrar.',
        tip: 'Você volta a esta tela por Mais, em Configurações.',
      },
      {
        path: '/movimentacoes', target: 'extrato.busca', pose: 'legal',
        title: 'Ache qualquer gasto',
        body: 'Escreva o nome da loja, uma categoria ou o valor. A lista vai diminuindo enquanto você digita.',
      },
      {
        path: '/movimentacoes', target: 'extrato.filtros', pose: 'legal',
        title: 'Filtre para responder perguntas',
        body: 'Aqui você combina **tipo**, **período**, **categoria**, **conta** e **cartão**. Por exemplo: só despesas de mercado, no mês passado, no cartão.',
        tip: 'Os filtros ligados aparecem abaixo da busca. Toque no x de cada um para tirar.',
      },
      {
        path: '/importar', target: 'importar.arquivo', when: contas, pose: 'surpresa',
        title: 'Não precisa digitar tudo',
        body: 'Baixe o extrato no app ou site do seu banco e escolha o arquivo aqui. O formato **OFX** é o melhor; **CSV** também funciona.',
        tip: 'Você confere a lista antes de salvar, e o que já estava registrado não entra de novo.',
      },
      {
        path: '/contas', target: 'contas.lista', pose: 'moeda',
        title: 'Suas contas',
        body: 'Conta corrente, poupança, carteira: cada uma tem o próprio saldo. Use **Adicionar** para incluir outra e toque em uma conta para corrigir os dados.',
      },
      {
        path: '/contas', target: 'contas.conexoes', pose: 'surpresa',
        title: 'Conexões com bancos',
        body: 'Aqui você vê como seria receber tudo pelo **Open Finance**. Nesta versão a conexão é uma **simulação**: nenhum banco de verdade é acessado.',
        tip: 'O app nunca pede a senha do seu banco. Se alguém pedir em nome dele, desconfie.',
      },
    ],
    done: { title: 'Registrar ficou fácil!', body: 'O próximo passo é cuidar dos cartões, onde o dinheiro costuma escapar sem a gente notar.' },
  },
  {
    id: 'cartoes',
    title: 'Cartões sem susto',
    sub: 'Limite, fatura e parcelas futuras',
    icon: 'credit-card',
    steps: [
      {
        path: '/cartoes', target: 'cartoes.vazio', when: sem(cartao), pose: 'feliz',
        title: 'Cadastre seu cartão',
        body: 'Você informa o limite, o dia em que a fatura **fecha** e o dia em que ela **vence**. O app nunca pede o número do cartão nem a senha.',
        tip: 'Com um cartão cadastrado, esta tela mostra limite, faturas e parcelas. Volte ao capítulo para ver.',
      },
      {
        path: '/cartoes', target: 'cartoes.limites', when: cartao, pose: 'legal',
        title: 'Quanto do limite já foi',
        body: 'A barra enche conforme você usa o cartão e fica vermelha perto do fim. **Livres** é o que ainda dá para gastar.',
        tip: 'Compras parceladas ocupam o limite inteiro no começo e vão liberando a cada fatura.',
      },
      {
        path: (s) => (s.cards[0] ? `/cartoes/${s.cards[0].id}` : '/cartoes'), target: 'cartao.fatura', when: cartao, pose: 'moeda',
        title: 'A fatura, mês a mês',
        body: '**Aberta** ainda recebe compras. **Fechada** já tem o valor final e espera o pagamento. Os botões trocam o mês, inclusive para os próximos.',
        tip: 'Comprar logo depois do fechamento dá mais tempo: a compra só entra na fatura seguinte.',
      },
      {
        path: '/cartoes', target: 'cartoes.parcelas', when: cartao, pose: 'surpresa',
        title: 'O futuro já comprometido',
        body: 'Aqui estão as parcelas que você já assumiu nos próximos meses e quanto da sua renda elas levam.',
        tip: 'Barra vermelha quer dizer mais de 30% da renda comprometida. Vale segurar novas parcelas.',
      },
    ],
    done: { title: 'Cartão sob controle!', body: 'Agora que você sabe quanto gasta, vamos decidir quanto quer gastar.' },
  },
  {
    id: 'planejar',
    title: 'Planeje o mês',
    sub: 'Orçamento, contas a vencer e calendário',
    icon: 'target',
    steps: [
      {
        path: '/planejamento', target: 'planejar.orcamento', pose: 'moeda',
        title: 'Um limite para o mês',
        body: 'O orçamento diz quanto você **ainda pode gastar**. Você escolhe um valor para cada categoria, e o app desconta sozinho o que for registrado.',
        tip: 'Comece com uma ou duas categorias, as que mais escapam do controle.',
      },
      {
        path: '/orcamento', target: 'orcamento.categorias', when: orcamento, pose: 'surpresa',
        title: 'Aviso antes de estourar',
        body: 'Cada categoria mostra quanto resta e uma **previsão** de como o mês termina no ritmo atual. Previsão maior que o limite é sinal para desacelerar.',
        tip: 'Toque em uma categoria para mudar o limite dela.',
      },
      {
        path: '/planejamento', target: 'planejar.proximos', pose: 'feliz',
        title: 'O que vem por aí',
        body: 'As próximas contas a pagar, faturas e valores a receber, em ordem de data. Nada de vencimento esquecido.',
        tip: 'Deslize uma linha para a esquerda: aparecem **Categoria** e **Excluir**. Em uma conta que se repete, dá para tirar só aquela data.',
      },
      {
        path: '/calendario', target: 'calendario.mes', pose: 'feliz',
        title: 'Seu mês em um calendário',
        body: 'Ponto **verde** é dinheiro entrando e traço **vermelho** é conta a pagar. O **+** no alto cria um compromisso, como aluguel ou salário, que pode se repetir todo mês.',
        play: 'Toque em um dia para escolhê-lo. Os compromissos e o saldo previsto dele ficam logo abaixo do calendário.',
      },
      {
        path: '/calendario', target: 'calendario.saldo', when: contas, pose: 'legal',
        title: 'Seu saldo nos próximos dias',
        body: 'A linha soma o que vai entrar e desconta o que vai sair até o fim do mês. Se ela chegar abaixo de zero, você descobre **antes** de faltar dinheiro.',
        tip: 'Gastos do dia a dia não entram nessa conta. Deixe uma folga para eles.',
      },
    ],
    done: { title: 'Mês planejado!', body: 'Hora de pensar grande: vamos às metas e a quanto elas vão custar de verdade.' },
  },
  {
    id: 'metas',
    title: 'Metas e inflação',
    sub: 'Quanto guardar e quanto vai custar',
    icon: 'flag',
    steps: [
      {
        path: '/planejamento', target: 'planejar.metas', pose: 'moeda',
        title: 'Dê um nome ao seu dinheiro',
        body: 'Carro, viagem, reserva: diga **quanto custa**, **para quando** e **quanto você guarda por mês**. O app acompanha e avisa se o ritmo não for suficiente.',
      },
      {
        path: naMeta, target: 'meta.projecao', end: true, when: comProjecao, pose: 'surpresa',
        title: 'O preço também anda',
        body: 'Um carro de hoje não vai custar o mesmo daqui a alguns anos. A linha cheia é **seu dinheiro** crescendo; a tracejada é o **preço da meta** mudando até o prazo.',
        play: 'Deslize o dedo no gráfico e compare as duas linhas mês a mês.',
      },
      {
        path: naMeta, target: 'meta.lugar', when: comProjecao, pose: 'legal',
        title: 'Onde guardar o dinheiro',
        body: 'Toque aqui para comparar CDB, Tesouro, LCI e poupança no **prazo da sua meta**, já sem imposto. Escolha a **taxa** e o **banco**, ou ligue a meta a um investimento que você já tem.',
        tip: 'Acima da inflação é o ganho de verdade: o que sobra depois que os preços sobem.',
      },
      {
        path: naMeta, target: 'meta.custo', when: comProjecao, pose: 'moeda',
        title: 'Como o preço futuro é feito',
        body: 'Partimos do **preço de hoje** e somamos a **inflação**. Se for algo que perde valor com o uso, como um carro, também descontamos a **desvalorização**.',
        tip: 'A inflação é a previsão do mercado reunida pelo Banco Central. Prefere outro número? Toque em Ajustar.',
      },
      {
        path: naMeta, target: 'meta.dinheiro', when: comProjecao, pose: 'feliz',
        title: 'Quanto você vai ter',
        body: 'É o que já guardou, mais os aportes e os rendimentos, menos o imposto. A última linha, **em dinheiro de hoje**, mostra o que esse total compraria agora.',
      },
      {
        path: naMeta, target: 'meta.salario', when: (s) => comProjecao(s) && comSalario(s), pose: 'legal',
        title: 'E o seu salário?',
        body: 'Aqui você vê se o reajuste do salário vence a inflação até o prazo e que parte dele vai para a meta. Quando o salário sobe, o aporte sobe junto.',
      },
      {
        path: '/simuladores', target: 'simuladores.lista', pose: 'legal',
        title: 'Teste antes de decidir',
        body: 'Quanto rende guardar todo mês? Qual dívida quitar primeiro? Em quanto tempo junto uma reserva? Os simuladores respondem com os números que você colocar, sem mexer nos seus dados.',
      },
    ],
    done: { title: 'Suas metas têm um plano!', body: 'Agora vamos ver o conjunto: tudo o que você tem e como está rendendo.' },
  },
  {
    id: 'patrimonio',
    title: 'Patrimônio e investimentos',
    sub: 'O que você tem, deve e quanto rende',
    icon: 'landmark',
    steps: [
      {
        path: '/patrimonio', target: 'patrimonio.vazio', when: sem(bens), pose: 'moeda',
        title: 'Aqui mora o conjunto',
        body: 'Cadastre contas, investimentos, bens e dívidas. O app soma o que você tem, desconta o que deve e acompanha mês a mês.',
      },
      {
        path: '/patrimonio', target: 'patrimonio.evolucao', end: true, when: bens, pose: 'feliz',
        title: 'Sua história mês a mês',
        body: 'A linha mostra o patrimônio líquido no fim de cada mês. Ela sobe quando você guarda, quando os investimentos rendem ou quando quita dívidas.',
        play: 'Toque em um mês do gráfico para ver o valor daquele momento.',
      },
      {
        path: '/patrimonio', target: 'patrimonio.composicao', when: bens, pose: 'moeda',
        title: 'Ativos e passivos',
        body: '**Ativos** são o que você tem: contas, investimentos, imóvel, carro. **Passivos** são o que você deve: faturas, empréstimos, financiamentos. A diferença é o seu patrimônio.',
      },
      {
        path: '/patrimonio', target: 'patrimonio.bens', when: bens, pose: 'legal',
        title: 'Bens e dívidas também contam',
        body: 'Use **Adicionar** para incluir um imóvel, um carro ou um empréstimo. Nas dívidas, toque para registrar pagamentos e ver o saldo cair.',
        tip: 'Atualize o valor dos bens de vez em quando. Um carro, por exemplo, vale menos a cada ano.',
      },
      {
        path: '/investimentos', target: 'investimentos.vazio', when: sem(invest), pose: 'feliz',
        title: 'Seus investimentos em um lugar só',
        body: 'Cadastre CDBs, Tesouro, ações e fundos, mesmo em bancos diferentes. O app junta tudo e mostra se está rendendo bem.',
        tip: 'Com o primeiro investimento, aparecem aqui os gráficos de rendimento e distribuição.',
      },
      {
        path: '/investimentos', target: 'investimentos.retorno', when: invest, pose: 'moeda',
        title: 'Quanto rendeu de verdade',
        body: 'O primeiro número é o rendimento do mês; o segundo, o acumulado do período. **Acima da inflação** é o ganho real: o que sobra depois de descontar a alta dos preços.',
        tip: 'Rendeu 10% com inflação de 4%? Seu dinheiro cresceu perto de 6% em poder de compra.',
      },
      {
        path: '/investimentos', target: 'investimentos.cdi', end: true, when: invest, pose: 'surpresa',
        title: 'Seu dinheiro contra o CDI',
        body: 'O **CDI** é a referência da renda fixa: ficar perto ou acima dele é um bom sinal. O **IPCA** é a inflação: abaixo dele, você perde poder de compra.',
        play: 'Deslize o dedo no gráfico para comparar as três linhas em cada mês.',
      },
      {
        path: '/investimentos', target: 'investimentos.taxas', when: invest, pose: 'legal',
        title: 'Direto do Banco Central',
        body: '**Selic**, **CDI** e **IPCA** oficiais, conferidos ao abrir o app e a cada 5 horas de uso. É com eles que um CDB de 105% do CDI rende aqui sozinho, sem você digitar nada.',
        tip: 'Ações, fundos imobiliários e cripto não têm cotação automática. Atualize o valor deles de vez em quando.',
      },
      {
        path: '/investimentos', target: 'investimentos.crescimento', when: invest, pose: 'moeda',
        title: 'De onde veio o crescimento',
        body: '**Aportes** são o que você colocou. **Rendimentos** são juros e proventos. **Variação de preço** é a valorização dos ativos. No começo, quem mais ajuda é o aporte.',
      },
      {
        path: '/investimentos', target: 'investimentos.distribuicao', when: invest, pose: 'legal',
        title: 'Não ponha tudo na mesma cesta',
        body: 'Veja como seu dinheiro se divide por tipo de investimento ou por instituição. Uma fatia grande demais significa depender muito de um lugar só.',
        play: 'Troque entre Por classe e Por instituição e toque nas fatias.',
      },
      {
        path: noInvestimento, target: 'investimento.comparacao', when: (s) => !!comTaxa(s), pose: 'surpresa',
        title: 'Um investimento por dentro',
        body: 'Aqui você compara o que ele rendeu com o **CDI** e a **inflação** nos mesmos dias. Logo abaixo ficam o imposto estimado e o **valor líquido**, o que sobraria se resgatasse hoje.',
      },
      {
        path: noInvestimento, target: 'investimento.acoes', when: (s) => !!comTaxa(s), pose: 'moeda',
        title: 'Colocou mais ou tirou?',
        body: 'Use **Aportar** quando investir mais e **Resgatar** quando tirar dinheiro. O saldo da conta muda junto, e o resgate não é confundido com prejuízo.',
      },
    ],
    done: { title: 'Você enxerga o todo!', body: 'Faltam as ferramentas que transformam esses números em decisões.' },
  },
  {
    id: 'analise',
    title: 'Entenda e decida',
    sub: 'Assistente, saúde financeira e relatórios',
    icon: 'sparkles',
    steps: [
      {
        path: '/assistente', target: 'assistente.sugestoes', pose: 'feliz',
        title: 'Pergunte para mim',
        body: 'Eu respondo sobre os **seus números**, sobre **como usar o app** e sobre **economizar e investir**. Toque em uma sugestão ou escreva do seu jeito no campo de baixo.',
        tip: 'As contas são feitas no seu aparelho. Se o seu servidor tiver a IA, a conversa vai só até ele.',
      },
      {
        path: '/saude', target: 'saude.nota', when: (s) => mov(s) || invest(s), pose: 'legal',
        title: 'Sua nota de 0 a 100',
        body: 'O índice mede **organização**, não riqueza. Quem ganha pouco e se planeja pode ter uma nota maior do que quem ganha muito e não controla.',
      },
      {
        path: '/saude', target: 'saude.criterios', when: (s) => mov(s) || invest(s), pose: 'moeda',
        title: 'O que puxa a nota',
        body: 'Cada item tem um peso e uma explicação de como você está. Comece pelo de **menor nota e maior peso**: é onde o esforço rende mais.',
      },
      {
        path: '/relatorio-mensal', target: 'relatorio.resumo', when: mov, pose: 'feliz',
        title: 'O mês em uma página',
        body: 'Quanto sobrou, o que mudou em relação ao mês anterior, onde você mais gastou e **o que fazer agora**. As setas no alto trocam o mês.',
        tip: 'Reserve cinco minutos no início de cada mês para ler este relatório.',
      },
      {
        path: '/relatorios', target: 'relatorios.tipos', pose: 'legal',
        title: 'Leve seus dados com você',
        body: 'Escolha o período, o relatório e o formato: **PDF** para ler e guardar, **Excel** ou **CSV** para abrir em uma planilha.',
      },
      {
        path: '/alertas', target: 'alertas.lista', pose: 'surpresa',
        title: 'O que merece atenção hoje',
        body: 'São os avisos do sino. Cada um tem uma etiqueta que diz se é urgente ou só informação, e um toque leva ao lugar certo.',
      },
    ],
    done: { title: 'Decisões com base em fatos!', body: 'Agora, como usar o app em mais de um aparelho e dividir as contas com quem mora com você.' },
  },
  {
    id: 'familia',
    title: 'Família e sua conta',
    sub: 'Modo da conta, convites e segurança',
    icon: 'users',
    steps: [
      {
        path: '/configuracoes', target: 'config.servidor', when: sem(noServidor), pose: 'surpresa',
        title: 'Um app para a casa toda',
        body: 'Com um **servidor** no seu computador, os mesmos dados aparecem em todos os seus aparelhos, e cada pessoa da família entra com a própria conta.',
        tip: 'Dá para dividir as contas da casa e manter o que é só seu separado.',
      },
      {
        path: '/', target: 'inicio.foto', when: noServidor, pose: 'aceno',
        title: 'Pessoal ou da família?',
        body: 'O desenho no canto da sua foto mostra o **modo da conta**. O cadeado é o **Pessoal**, que só você vê. A casa é um espaço **compartilhado** com outras pessoas.',
        tip: 'O desenho aparece quando você participa de algum espaço. Antes de lançar um gasto, dê uma olhada nele.',
      },
      {
        path: '/configuracoes', target: 'config.modo', when: noServidor, pose: 'legal',
        title: 'Troque de modo aqui',
        body: 'O app inteiro passa a mostrar só o que está no modo escolhido, e é nele que fica o que você registrar. Um modo não mistura os números do outro.',
      },
      {
        path: '/espacos', target: 'espacos.como', when: noServidor, pose: 'feliz',
        title: 'Convide quem mora com você',
        body: 'Crie um espaço, como a **Casa**, e envie um código para cada pessoa. Você decide se ela pode registrar ou só ver, e cada movimentação mostra quem a fez.',
        tip: 'O código vale por 24 horas e serve para uma pessoa só.',
      },
      {
        path: '/servidor', target: 'conta.dados', when: noServidor, pose: 'moeda',
        title: 'Sua conta, sua senha',
        body: 'Aqui você troca a **senha** e cadastra um **e-mail**. Se esquecer a senha, é nele que chega o link para criar outra. Ninguém consegue ver a sua, nem quem administra.',
      },
      {
        path: '/servidor', target: 'conta.aparelhos', when: noServidor, pose: 'surpresa',
        title: 'Onde sua conta está aberta',
        body: 'Cada celular ou computador conectado aparece nesta lista. Viu algum que não é seu? Toque em **Desconectar** e troque a senha.',
        tip: 'Em Atividade da conta você vê os últimos acessos.',
      },
    ],
    done: { title: 'Cada um no seu espaço!', body: 'Só falta um capítulo, curtinho e importante: cuidar dos seus dados.' },
  },
  {
    id: 'dados',
    title: 'Seu app, seus dados',
    sub: 'Aparência, privacidade e backup',
    icon: 'shield-check',
    steps: [
      {
        path: '/configuracoes', target: 'config.perfil', pose: 'feliz',
        title: 'Deixe com a sua cara',
        body: 'Toque na foto para escolher uma imagem sua e, logo abaixo, mude o nome que o app usa para falar com você.',
      },
      {
        path: '/configuracoes', target: 'config.aparencia', pose: 'legal',
        title: 'Claro ou escuro?',
        body: 'No **Automático**, o app acompanha o ajuste do seu aparelho. Se preferir, deixe sempre **Claro** ou sempre **Escuro**.',
        play: 'Toque em Escuro e veja o app mudar. Depois, volte para o que preferir.',
      },
      {
        path: '/configuracoes', target: 'config.instalar', when: noNavegador, pose: 'feliz',
        title: 'Um ícone na tela inicial',
        body: 'Instalado, o app abre pelo próprio ícone, em **tela cheia**, e se atualiza sozinho. O passo a passo para o seu aparelho está aqui.',
      },
      {
        path: '/configuracoes', target: 'config.privacidade', pose: 'surpresa',
        title: 'Sua privacidade',
        body: '**Ocultar valores** faz o mesmo que o olho do Início. **Bloquear o app** pede a biometria ou a senha do aparelho toda vez que você voltar.',
        tip: 'O bloqueio funciona no app instalado no celular, não na versão aberta pelo navegador.',
      },
      {
        path: '/configuracoes', target: 'config.backup', when: noServidor, pose: 'moeda',
        title: 'Seus dados têm cópia',
        body: 'Tudo fica nos seus aparelhos e no **seu servidor**, que faz um backup por dia. **Exportar backup** gera um arquivo com tudo, para você ter uma cópia a mais.',
        tip: 'O arquivo não tem senha. Guarde em um lugar só seu.',
      },
      {
        path: '/configuracoes', target: 'config.backup', when: sem(noServidor), pose: 'moeda',
        title: 'Faça backup de vez em quando',
        body: 'Seus dados ficam **neste aparelho**. Se ele se perder, eles vão junto. **Exportar backup** gera um arquivo com tudo. Com um **servidor** seu, o backup é automático e os aparelhos conversam entre si.',
        tip: 'O arquivo não tem senha. Guarde em um lugar só seu.',
      },
      {
        path: '/mais', target: 'mais.patrick', pose: 'aceno',
        title: 'Me chame quando precisar',
        body: 'Estou sempre aqui. Toque em mim para tirar **dúvidas**, montar ou rever o seu **plano** e repetir qualquer parte do **tutorial**.',
      },
    ],
    done: { title: 'Você chegou ao fim!', body: 'Agora é com você. Registre um gasto por dia e, em um mês, seu dinheiro já vai ter uma história para contar.' },
  },
];

export const stepsFor = (chapter: Chapter, s: Data) => chapter.steps.filter((x) => !x.when || x.when(s));
export const pathOf = (step: Step, s: Data) => (typeof step.path === 'string' ? step.path : step.path(s));
