/**
 * Física · Mecânica — Questões da aula de Hidrodinâmica.
 * ENEM 2026 (Q134), ENEM 2014 (Q55), ENEM 2013 (Q57), ENEM 2020 PPL (Q121), ITA 2022 (Q6) e ITA 2016 (Q12).
 * Gabaritos conferidos com os oficiais (INEP e ITA).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, GRAPH, lbl, pad, poly, sg, T, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const FQ_HIDRODINAMICA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: hidrodinâmica",
    statement:
      "Seis questões de provas aplicadas sobre fluidos em movimento: 1 aquecimento (ENEM 2026), 3 no nível do ENEM (2014, 2013 e 2020 PPL) e 2 no nível do ITA (2022 e 2016).",
    subject: "Física",
    topic: "Hidrodinâmica — questões de ENEM e ITA",
    subtopics: ["Polegar na mangueira", "Vazão pelo gráfico", "Garrafa furada", "Potência de uma bomba", "Bernoulli num tubo com estrangulamento", "Tubo de Pitot"],
    level: "Ensino Médio",
    learningObjective:
      "Aplicar vazão, continuidade, Bernoulli e Torricelli a situações de prova, incluindo leitura de gráficos e potência de bombeamento (BNCC EM13CNT101 e EM13CNT204).",
    prerequisites: ["Aula de Hidrodinâmica", "Hidrostática", "Trabalho e Energia"],
    finalAnswer: "1-A; 2-C (11 520 L); 3-A; 4-C (300 W); 5-C; 6-C ($\\approx 1{,}4 \\times 10^2\\,\\text{m/s}$).",
    estimatedMinutes: 50,
    commonMistakes: [
      {
        mistake: "Dizer que o polegar aumenta a vazão ou o volume de água.",
        why: "O jato mais longo parece \"mais água\".",
        correction: "A vazão é a mesma; a área de saída diminui e a velocidade aumenta (continuidade).",
        stepId: "q1b",
      },
      {
        mistake: "Achar que a pressão atmosférica \"empurra a água para fora\" da garrafa destampada.",
        why: "Associa a abertura da tampa à entrada de uma força extra.",
        correction: "Destampada, a pressão atmosférica age em cima e na saída do furo e se cancela; a velocidade de saída só depende da coluna d'água acima do furo.",
        stepId: "q3b",
      },
      {
        mistake: "Usar a densidade do líquido do manômetro como se fosse a do fluido que escoa.",
        why: "No Pitot e no Venturi aparecem dois fluidos.",
        correction: "A pressão dinâmica é $\\tfrac12\\rho_{\\text{ar}} v^2$; o desnível do manômetro é $\\rho_{\\text{líquido}}\\,g\\,h$. Cada densidade no seu lugar.",
        stepId: "q6b",
      },
    ],
    siblingProblem: {
      statement:
        "Uma bomba eleva $1\\,800$ litros de água por hora a um reservatório $20\\,\\text{m}$ acima. Qual a potência mínima? E se a vazão dobrar e a altura cair pela metade?",
      data: ["$Q = 1\\,800\\,\\text{L/h}$", "$h = 20\\,\\text{m}$", "$g = 10\\,\\text{m/s}^2$"],
      hint: "$P = \\rho\\,Q\\,g\\,h$ com $Q$ em m³/s.",
      answer: "$Q = 0{,}5\\,\\text{kg/s}$: $P = 0{,}5 \\cdot 10 \\cdot 20 = 100\\,\\text{W}$. Dobrando $Q$ e reduzindo $h$ à metade: a mesma potência, $100\\,\\text{W}$.",
    },
  },
  steps: [
    abertura("Hidrodinâmica", [
      ["tranquila", "ENEM 2026", "o polegar na mangueira"],
      ["enem", "ENEM 2014", "a vazão da ducha pelo gráfico"],
      ["enem", "ENEM 2013", "a garrafa com três furos"],
      ["enem", "ENEM 2020 (PPL)", "a bomba que enche o reservatório"],
      ["ita", "ITA 2022", "Bernoulli num tubo que afina"],
      ["ita", "ITA 2016", "o tubo de Pitot no túnel de vento"],
    ], [
      "Seis questões sobre fluidos em movimento. O ENEM cobra vazão em situações do dia a dia: mangueira, ducha, bomba d'água.",
      "O ITA cobra Bernoulli com rigor: diferenças de pressão e medidores de velocidade.",
      "Regra de ouro: vazão se conserva ($A_1v_1 = A_2v_2$) e, onde a velocidade aumenta, a pressão diminui.",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2026 · questão 134", titulo: "O polegar na mangueira",
      enunciado: [
        "Um jardineiro está irrigando as plantas de um jardim com uma mangueira. Ele estica completamente a mangueira para se aproximar de algumas flores mais afastadas, sem, no entanto, alcançá-las. Daí, ocorre-lhe que obstruir a extremidade da mangueira com o polegar faz com que o jato de água atinja uma distância maior, comparativamente com a situação sem essa ação, permitindo-lhe molhar aquelas flores mais afastadas.",
        "Essa alteração no alcance do jato de água deve-se ao aumento do(a)",
      ],
      alternativas: ["velocidade da água lançada.", "densidade da água lançada.", "volume da água lançada.", "massa da água lançada.", "vazão da água lançada."],
      leitura: [
        "Aquecimento do ENEM 2026 — a pergunta da aula, quase igual.",
        "O polegar muda o quê: a quantidade de água que passa por segundo, ou a área por onde ela sai?",
      ],
      resolucao: [
        DER("q1-d", [
          ["Q = A\\,v = \\text{constante}", "none", "a água que chega tem de sair"],
          ["A \\downarrow \\Rightarrow v \\uparrow", "implies", "continuidade"],
          ["v \\uparrow \\Rightarrow \\text{alcance maior}", "therefore", "lançamento horizontal", "intermediate"],
        ]),
      ],
      fala: [
        ["A vazão vem da rede: o polegar não cria água. Ele diminui a área de saída. Como $Q = A v$ fica igual, a velocidade aumenta — e um jato mais rápido vai mais longe. Densidade, massa, volume e vazão não mudam.", ["q1-d"]],
      ],
      resposta: { latex: "v \\uparrow", text: "alternativa A" },
      macete: ["polegar: mesma vazão, mais velocidade", "Estreitar a saída não aumenta a vazão; aumenta a velocidade. É a continuidade, $A_1v_1 = A_2v_2$."],
      fecho: [
        "Aumento da velocidade: alternativa A. Quem marca E confunde vazão com velocidade.",
        "Macete: área menor, velocidade maior, vazão igual.",
      ],
      notas: "Gabarito oficial: A.",
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2014 · questão 55", titulo: "A vazão da ducha pelo gráfico",
      enunciado: [
        "Uma pessoa, lendo o manual de uma ducha que acabou de adquirir para a sua casa, observa o gráfico, que relaciona a vazão na ducha com a pressão, medida em metros de coluna de água (mca).",
        "Nessa casa residem quatro pessoas. Cada uma delas toma um banho por dia, com duração média de 8 minutos, permanecendo o registro aberto com vazão máxima durante esse tempo. A ducha é instalada em um ponto seis metros abaixo do nível da lâmina de água, que se mantém constante dentro do reservatório. Ao final de 30 dias, esses banhos consumirão um volume de água, em litros, igual a",
      ],
      figura: GRAPH("q2-fig", {
        x: [0, 9], y: [0, 14], xLabel: "pressão estática (mca)", yLabel: "vazão (L/min)", aspect: "wide", width: "md",
        caption: "vazão × pressão da ducha (redesenhado)",
        fns: [{ expr: "5 + 1.7*(x-1) - 0.06*(x-1)^2", ink: "data", domain: [1, 8] }],
        pts: [{ x: 6, y: 12, label: "6 mca → 12 L/min", ink: "red", guides: true }],
      }),
      alternativas: ["$69\\,120$", "$17\\,280$", "$11\\,520$", "$8\\,640$", "$2\\,880$"],
      leitura: [
        "ENEM 2014. A pressão na ducha vem da coluna d'água acima dela — e o enunciado diz quanto: 6 metros, ou seja, 6 mca.",
        "Leia no gráfico a vazão para 6 mca e depois é só contar: pessoas, minutos e dias.",
      ],
      resolucao: [
        DER("q2-d", [
          ["6\\,\\text{m de coluna} \\Rightarrow 6\\,\\text{mca} \\Rightarrow Q = 12\\,\\text{L/min}", "none", "leitura do gráfico", "data"],
          ["V = 12 \\cdot 8 \\cdot 4 \\cdot 30", "none", "L/min × min × pessoas × dias"],
          ["V = 11\\,520\\,\\text{L}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O reservatório está 6 metros acima da ducha: a pressão é de 6 metros de coluna d'água — Stevin. No gráfico, 6 mca corresponde a 12 litros por minuto.", ["q2-d"]],
        ["Agora a conta: 12 litros por minuto, 8 minutos por banho, 4 pessoas, 30 dias. 12 vezes 8, 96; vezes 4, 384; vezes 30, 11 520 litros.", ["q2-d"]],
      ],
      resposta: { latex: "V = 11\\,520\\,\\text{L}", text: "alternativa C" },
      macete: ["mca = altura da coluna", "\"Metros de coluna d'água\" é a própria altura do nível acima do ponto. Volume = vazão × tempo."],
      fecho: [
        "11 520 litros: alternativa C.",
        "Macete: pressão em mca é altura; volume é vazão vezes tempo — com as unidades conferidas.",
      ],
      notas: "Gabarito oficial: C. O gráfico foi redesenhado a partir da prova (12 L/min a 6 mca).",
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2013 · questão 57", titulo: "A garrafa com três furos",
      enunciado: [
        "Para realizar um experimento com uma garrafa PET cheia d'água, perfurou-se a lateral da garrafa em três posições a diferentes alturas. Com a garrafa tampada, a água não vazou por nenhum dos orifícios, e, com a garrafa destampada, observou-se o escoamento da água conforme ilustrado na figura.",
        "Como a pressão atmosférica interfere no escoamento da água, nas situações com a garrafa tampada e destampada, respectivamente?",
      ],
      figura: DIAG("q3-fig", [-3.6, 2.4], [-0.4, 6.4], [
        poly([[0, 0], [0, 5.2], [0.4, 5.8], [1.6, 5.8], [2, 5.2], [2, 0]], "gray", "none"),
        poly([[0, 0], [0, 4.6], [2, 4.6], [2, 0]], "data", "highlight"),
        { kind: "curve", points: [[0, 3.4], [-0.5, 3.0], [-0.9, 2.2], [-1.1, 0]], ink: "data", dashed: false, arrow: "none", smooth: true, label: "" },
        { kind: "curve", points: [[0, 2.2], [-0.8, 1.8], [-1.5, 1.0], [-1.9, 0]], ink: "data", dashed: false, arrow: "none", smooth: true, label: "" },
        { kind: "curve", points: [[0, 1.0], [-1.1, 0.8], [-2.2, 0.4], [-3.0, 0]], ink: "data", dashed: false, arrow: "none", smooth: true, label: "" },
        sg([-3.4, 0], [2.2, 0], "ink", "none", "", false, "bold"),
      ], "sm", "destampada: o furo mais baixo jorra mais longe"),
      alternativas: [
        "Impede a saída de água, por ser maior que a pressão interna; não muda a velocidade de escoamento, que só depende da pressão da coluna de água.",
        "Impede a saída de água, por ser maior que a pressão interna; altera a velocidade de escoamento, que é proporcional à pressão atmosférica na altura do furo.",
        "Impede a entrada de ar, por ser menor que a pressão interna; altera a velocidade de escoamento, que é proporcional à pressão atmosférica na altura do furo.",
        "Impede a saída de água, por ser maior que a pressão interna; regula a velocidade de escoamento, que só depende da pressão atmosférica.",
        "Impede a entrada de ar, por ser menor que a pressão interna; não muda a velocidade de escoamento, que só depende da pressão da coluna de água.",
      ],
      leitura: [
        "ENEM 2013. Duas situações. Tampada: sai água por um furo só se entrar ar no lugar — por onde?",
        "Destampada: a atmosfera age em cima e do lado de fora dos furos. O que sobra para empurrar a água?",
      ],
      resolucao: [
        DER("q3-d", [
          ["\\text{tampada: sair água exigiria baixar a pressão do ar interno}", "none", ""],
          ["\\Rightarrow p_{\\text{atm}} \\text{ fora} > p_{\\text{interna}} \\text{: a água não sai}", "implies", "", "intermediate"],
          ["\\text{destampada: } p_{\\text{atm}} \\text{ em cima e no furo — se cancela}", "none", "Bernoulli"],
          ["v = \\sqrt{2 g h} \\text{ só depende da coluna sobre o furo}", "therefore", "Torricelli", "intermediate"],
        ]),
      ],
      fala: [
        ["Garrafa tampada: se um pouco de água saísse, o ar preso em cima se expandiria e sua pressão cairia. Logo a pressão interna fica menor que a atmosférica do lado de fora, e a atmosfera segura a água. Não sai.", ["q3-d"]],
        ["Destampada: a pressão atmosférica age na superfície e na saída de cada furo, dos dois lados — se cancela. Quem empurra a água é só a coluna acima do furo: Torricelli, $v = \\sqrt{2gh}$. O furo mais baixo, com mais coluna, jorra mais rápido.", ["q3-d"]],
      ],
      resposta: { latex: "\\text{impede a saída; } v \\text{ depende só da coluna}", text: "alternativa A" },
      macete: ["a atmosfera dos dois lados se cancela", "Em reservatórios abertos, $p_{\\text{atm}}$ age em cima e na saída: some da conta. A velocidade de saída é $\\sqrt{2gh}$, com $h$ = coluna acima do furo."],
      fecho: [
        "Impede a saída quando tampada e não muda a velocidade quando destampada: alternativa A.",
        "Macete: reservatório aberto → Torricelli, sem atmosfera na conta.",
      ],
      notas: "Gabarito oficial: A.",
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2020 · PPL · questão 121", titulo: "A bomba que enche o reservatório",
      enunciado: [
        "Um agricultor deseja utilizar um motor para bombear água ($\\rho_{\\text{água}} = 1\\,\\text{kg/L}$) de um rio até um reservatório onde existe um desnível de $30\\,\\text{m}$ de altura entre o rio e o reservatório. Ele necessita de uma vazão constante de $3\\,600$ litros de água por hora. Considere a aceleração da gravidade igual a $10\\,\\text{m/s}^2$.",
        "Considerando a situação apresentada e desprezando efeitos de perdas mecânicas e elétricas, qual deve ser a potência mínima do motor para realizar a operação?",
      ],
      figura: DIAG("q4-fig", [-0.4, 8.4], [-1.2, 4.2], [
        poly([[0, 3.0], [0, 3.8], [1.6, 3.8], [1.6, 3.0]], "data", "highlight", "reservatório"),
        sg([1.6, 3.3], [5.2, 0.6], "gray", "none", "", false, "bold"),
        poly([[5.0, 0.4], [5.0, 1.0], [6.2, 1.0], [6.2, 0.4]], "gray", "none", "motor"),
        sg([6.2, 0.6], [6.8, -0.6], "gray", "none", "", false, "bold"),
        poly([[5.8, -0.6], [8.2, -0.6], [8.2, -1.1], [5.8, -1.1]], "data", "highlight", "rio"),
        sg([-0.2, 3.4], [-0.2, -0.85], "intermediate", "both", "$30\\,\\text{m}$", false, "thin"),
      ], "md", "elevar 3 600 L por hora a 30 m"),
      alternativas: ["$1{,}0 \\times 10^{1}\\,\\text{W}$", "$5{,}0 \\times 10^{1}\\,\\text{W}$", "$3{,}0 \\times 10^{2}\\,\\text{W}$", "$3{,}6 \\times 10^{4}\\,\\text{W}$", "$1{,}1 \\times 10^{6}\\,\\text{W}$"],
      leitura: [
        "ENEM 2020, reaplicação. Potência é energia por tempo. Que energia a bomba entrega a cada litro? A de subir 30 m.",
        "Transforme a vazão para quilogramas por segundo: 3 600 litros por hora é quanto por segundo?",
      ],
      resolucao: [
        DER("q4-d", [
          ["\\dfrac{3\\,600\\,\\text{L}}{3\\,600\\,\\text{s}} = 1\\,\\text{L/s} = 1\\,\\text{kg/s}", "none", "vazão em massa", "data"],
          ["P = \\dfrac{m\\,g\\,h}{\\Delta t} = \\rho\\,Q\\,g\\,h = 1 \\cdot 10 \\cdot 30", "none", "energia potencial por segundo"],
          ["P = 300\\,\\text{W} = 3{,}0 \\times 10^{2}\\,\\text{W}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["3 600 litros por hora é 1 litro por segundo — 1 quilograma de água por segundo. A cada segundo, a bomba sobe 1 kg a 30 metros: energia potencial de $1 \\cdot 10 \\cdot 30$, 300 joules. Potência de 300 watts.", ["q4-d"]],
      ],
      resposta: { latex: "P = 3{,}0 \\times 10^{2}\\,\\text{W}", text: "alternativa C" },
      macete: ["$P = \\rho Q g h$", "Bombear é dar energia potencial a uma vazão: potência = (massa por segundo) × $g$ × altura. Converta a vazão para kg/s antes."],
      fecho: [
        "300 W: alternativa C. A D (3,6 × 10⁴) é quem esqueceu de passar de hora para segundo.",
        "Macete: potência de bomba = $\\rho\\,Q\\,g\\,h$, com $Q$ em m³/s (ou kg/s).",
      ],
      notas: "Gabarito oficial: C.",
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2022 · 1ª fase · questão 6", titulo: "Bernoulli num tubo que afina",
      enunciado: [
        "Um fluido de densidade $\\rho$, incompressível e homogêneo, move-se por um tubo horizontal com duas secções transversais de áreas $A_1$ e $A_2 = kA_1$, em que $k$ é uma constante real positiva menor que 1. Um elemento de volume de fluido entra no tubo com velocidade $v_1$ na região onde a secção transversal de área é $A_1$ e sai através da outra extremidade. O estreitamento do tubo acontece em um curto intervalo de comprimento, muito menor do que o seu comprimento total.",
        "Assinale a alternativa que contém a diferença de pressão do fluido entre os pontos de entrada e saída do tubo.",
      ],
      figura: DIAG("q5-fig", [-0.4, 7.8], [-1.4, 1.4], [
        poly([[0, 1], [3.4, 1], [3.9, 0.55], [7.4, 0.55], [7.4, -0.55], [3.9, -0.55], [3.4, -1], [0, -1]], "data", "highlight"),
        vc([0.5, 0], [1.7, 0], "variable", "$v_1$"),
        lbl([1.8, -0.6], "$A_1$", "data", "center", "sm"),
        lbl([6.0, -0.3], "$A_2 = kA_1$", "data", "center", "sm"),
      ], "md", "tubo horizontal; $k < 1$"),
      alternativas: [
        "$0$",
        "$\\dfrac{\\rho v_1^2}{2}$",
        "$\\dfrac{\\rho v_1^2}{2}\\left(\\dfrac{1 - k^2}{k^2}\\right)$",
        "$\\dfrac{\\rho v_1^2}{2}\\left(\\dfrac{1 - k}{k}\\right)$",
        "$\\dfrac{\\rho v_1^2}{2}\\left(\\dfrac{1 - k^2}{k}\\right)$",
      ],
      leitura: [
        "ITA 2022. Duas equações da aula, nesta ordem: a continuidade dá $v_2$; Bernoulli, com o tubo horizontal, dá a diferença de pressão.",
        "Cuidado com a potência de $k$: velocidade vai com $1/k$, energia cinética com $1/k^2$.",
      ],
      resolucao: [
        DER("q5-d", [
          ["A_1 v_1 = k A_1 v_2 \\Rightarrow v_2 = \\dfrac{v_1}{k}", "none", "continuidade"],
          ["p_1 - p_2 = \\tfrac12 \\rho (v_2^2 - v_1^2)", "none", "Bernoulli, mesma altura"],
          ["= \\tfrac12 \\rho v_1^2 \\left(\\dfrac{1}{k^2} - 1\\right) = \\dfrac{\\rho v_1^2}{2}\\cdot\\dfrac{1 - k^2}{k^2}", "therefore", "", "result"],
        ]),
      ],
      fala: [
        ["Continuidade: a área de saída é $k$ vezes a de entrada, então a velocidade de saída é $v_1/k$ — maior, porque $k < 1$.", ["q5-d"]],
        ["Bernoulli no tubo horizontal: $p_1 - p_2 = \\tfrac12\\rho(v_2^2 - v_1^2)$. Trocando $v_2$: meio $\\rho v_1^2$ vezes $1/k^2 - 1$, que é $(1 - k^2)/k^2$. A pressão na entrada é maior, como esperado.", ["q5-d"]],
      ],
      resposta: { latex: "\\Delta p = \\dfrac{\\rho v_1^2}{2}\\cdot\\dfrac{1 - k^2}{k^2}", text: "alternativa C" },
      macete: ["continuidade primeiro, Bernoulli depois", "Em tubos, quase sempre: $A_1v_1 = A_2v_2$ para achar a velocidade que falta, e Bernoulli para a pressão. Limite de conferência: $k = 1$ (sem estreitamento) dá $\\Delta p = 0$ ✓."],
      fecho: [
        "$\\Delta p = \\frac{\\rho v_1^2}{2}\\cdot\\frac{1 - k^2}{k^2}$: alternativa C. Conferindo o limite $k = 1$: zero, como deve ser.",
        "Macete: confira as alternativas com o caso sem estreitamento — C, D e E se anulam em $k = 1$, mas só a C tem $k^2$ no denominador, como pede $v_2^2 = v_1^2/k^2$.",
      ],
      notas: "Gabarito oficial: C.",
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2016 · questão 12", titulo: "O tubo de Pitot no túnel de vento",
      enunciado: [
        "Um estudante usa um tubo de Pitot esquematizado na figura para medir a velocidade do ar em um túnel de vento. A densidade do ar é igual a $1{,}2\\,\\text{kg/m}^3$ e a densidade do líquido é $1{,}2 \\times 10^4\\,\\text{kg/m}^3$, sendo $h = 10\\,\\text{cm}$.",
        "Nessas condições a velocidade do ar é aproximadamente igual a",
      ],
      figura: DIAG("q6-fig", [-0.6, 8.4], [-3.4, 1.8], [
        sg([0, 1.2], [8, 1.2], "gray", "none", "", false, "thin"),
        sg([0, -0.2], [8, -0.2], "gray", "none", "", false, "thin"),
        vc([0.3, 0.5], [1.8, 0.5], "data", "ar"),
        sg([3, 0.5], [6, 0.5], "ink", "none", "", false, "bold"),
        sg([6, 0.5], [6, -2.6], "ink", "none", "", false, "bold"),
        sg([4.6, -0.2], [4.6, -2.6], "ink", "none", "", false, "bold"),
        sg([4.6, -2.6], [6, -2.6], "ink", "none", "", false, "bold"),
        poly([[4.6, -2.6], [4.6, -1.0], [4.9, -1.0], [4.9, -2.6]], "variable", "variable"),
        poly([[5.7, -2.6], [5.7, -1.8], [6.0, -1.8], [6.0, -2.6]], "variable", "variable"),
        sg([6.4, -1.0], [6.4, -1.8], "red", "both", "$h$", false, "thin"),
        lbl([5.3, -3.05], "líquido", "variable", "center", "sm"),
      ], "md", "a boca de frente para o vento para o ar (pressão total); a lateral mede a estática"),
      alternativas: ["$1{,}4\\,\\text{m/s}$", "$14\\,\\text{m/s}$", "$1{,}4 \\times 10^{2}\\,\\text{m/s}$", "$1{,}4 \\times 10^{3}\\,\\text{m/s}$", "$1{,}4 \\times 10^{4}\\,\\text{m/s}$"],
      leitura: [
        "ITA 2016. O Pitot é o velocímetro dos aviões: uma abertura de frente para o vento (onde o ar para) e outra lateral (onde ele passa).",
        "Bernoulli entre o ar livre e o ar parado na boca do tubo dá $\\Delta p$; o manômetro mostra esse $\\Delta p$ como um desnível do LÍQUIDO.",
      ],
      resolucao: [
        DER("q6-d", [
          ["\\Delta p = \\tfrac12 \\rho_{\\text{ar}} v^2", "none", "na boca, o ar para: pressão total"],
          ["\\Delta p = \\rho_{\\text{líq}}\\,g\\,h", "none", "desnível no manômetro (Stevin)"],
          ["v = \\sqrt{\\dfrac{2\\rho_{\\text{líq}}\\,g\\,h}{\\rho_{\\text{ar}}}} = \\sqrt{\\dfrac{2 \\cdot 1{,}2 \\times 10^4 \\cdot 10 \\cdot 0{,}1}{1{,}2}} = \\sqrt{2 \\times 10^4}", "implies", "", "intermediate"],
          ["v \\approx 141\\,\\text{m/s} \\approx 1{,}4 \\times 10^{2}\\,\\text{m/s}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Na boca do tubo voltada para o vento, o ar para: ali a pressão é a estática mais $\\tfrac12\\rho_{\\text{ar}}v^2$. Na abertura lateral, o ar passa: só a estática. A diferença, $\\tfrac12\\rho_{\\text{ar}}v^2$, aparece no manômetro como um desnível do líquido: $\\rho_{\\text{líq}}gh$.", ["q6-d"]],
        ["Igualando: $v = \\sqrt{2\\rho_{\\text{líq}}gh/\\rho_{\\text{ar}}}$. As densidades estão na razão de dez mil; com $h$ de 10 cm, $v^2 = 2 \\times 10^4$, e $v \\approx 141$ m/s. Um túnel de vento rápido — uns 500 km/h.", ["q6-d"]],
      ],
      resposta: { latex: "v \\approx 1{,}4 \\times 10^{2}\\,\\text{m/s}", text: "alternativa C" },
      macete: ["Pitot: $\\tfrac12\\rho_{\\text{fluido}}v^2 = \\rho_{\\text{manômetro}}\\,g\\,h$", "Cada densidade no seu lugar: a do fluido que escoa na energia cinética, a do líquido do manômetro na coluna. A razão entre elas é o que amplifica o desnível."],
      fecho: [
        "Cerca de $1{,}4 \\times 10^2\\,\\text{m/s}$: alternativa C.",
        "Macete: é assim que o avião mede a velocidade em relação ao ar — dois furos e um manômetro.",
      ],
      notas: "Gabarito oficial: C.",
      pads: [
        pad("q6-r1", "Por que a pressão na boca é $p + \\tfrac12\\rho v^2$?", "O ponto de estagnação é o coração do Pitot.", {
          anchor: "q6-d",
          elements: [
            DER("q6-r1-d", [
              ["p_\\infty + \\tfrac12 \\rho v^2 = p_{\\text{boca}} + 0", "none", "Bernoulli: ar longe × ar parado na boca"],
              ["p_{\\text{boca}} - p_\\infty = \\tfrac12 \\rho v^2", "therefore", "pressão dinâmica", "result"],
            ]),
            T("q6-r1-c", "A abertura lateral não para o ar: mede $p_\\infty$. O manômetro liga as duas e mostra a diferença.", "note", "intermediate"),
          ],
          say: [
            ["Bernoulli ao longo da linha de corrente que vai bater na boca do tubo: longe, pressão $p_\\infty$ e velocidade $v$; na boca, o ar para. Toda a energia cinética por volume vira pressão: $p_{\\text{boca}} = p_\\infty + \\tfrac12\\rho v^2$.", ["q6-r1-d"]],
            ["A abertura lateral fica paralela ao vento e mede só $p_\\infty$. O manômetro em U, ligado às duas, mostra a diferença.", ["q6-r1-c"]],
          ],
        }),
      ],
    }),

    fechamento([
      "polegar: mesma vazão, mais velocidade",
      "mca: a pressão é a altura da coluna; volume = vazão × tempo",
      "reservatório aberto: $p_{\\text{atm}}$ some; $v = \\sqrt{2gh}$",
      "bomba: $P = \\rho\\,Q\\,g\\,h$",
      "tubo: continuidade para $v$, Bernoulli para $\\Delta p$",
      "Pitot: $\\tfrac12\\rho_{\\text{fluido}}v^2 = \\rho_{\\text{manômetro}}gh$",
    ], [
      "Fluidos em movimento: o ENEM cobrou vazão no cotidiano — mangueira, ducha, bomba; o ITA, Bernoulli com rigor.",
      "Duas ideias resolveram tudo: a vazão se conserva, e a energia por volume se conserva.",
    ]),
  ],
  simulator: {
    kind: "flow",
    title: "Continuidade e Bernoulli nas questões",
    goal: "Ver o estreitamento das questões 1 e 5 e o desnível dos manômetros.",
    params: [{ key: "Q", value: 0.5 }, { key: "d1", value: 2 }, { key: "d2", value: 1 }],
    experiments: [
      { id: "e1", title: "O polegar (questão 1)", instruction: "Mangueira de 2 cm, 0,5 L/s; aperte a saída para 1 cm.", params: [{ key: "Q", value: 0.5 }, { key: "d1", value: 2 }, { key: "d2", value: 1 }], question: "A vazão mudou? E a velocidade?", answer: "A vazão é a mesma 0,5 L/s; a velocidade quadruplica (≈ 1,6 → 6,4 m/s)." },
      { id: "e2", title: "k = 1/4 (questão 5)", instruction: "Tubo de 4 cm afinando para 2 cm: A₂ = A₁/4, k = 0,25. Vazão 2 L/s.", params: [{ key: "Q", value: 2 }, { key: "d1", value: 4 }, { key: "d2", value: 2 }], question: "Confira Δp com a fórmula ρv₁²/2 · (1 − k²)/k².", answer: "v₁ ≈ 1,59 m/s; (1 − k²)/k² = 15: Δp ≈ ½·1000·1,59²·15 ≈ 19 kPa — o valor do simulador." },
      { id: "e3", title: "Sem estreitamento", instruction: "Os dois trechos com 4 cm.", params: [{ key: "Q", value: 2 }, { key: "d1", value: 4 }, { key: "d2", value: 4 }], question: "Qual a diferença de pressão?", answer: "Zero: k = 1. É o limite que confirma a alternativa C da questão 5." },
    ],
    studentQuestions: [{ question: "O Pitot da questão 6 aparece aqui?", answer: "Não diretamente: o Pitot mede a pressão onde o ar para. Mas a ideia é a mesma do Venturi — trocar velocidade por pressão com Bernoulli." }],
  },
};
