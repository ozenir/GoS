/**
 * Física · 1º ano EM — Questões da aula de hidrostática (pressão, Stevin, Pascal).
 * ENEM 2010 (Q58), ENEM 2025 (Q118), ENEM 2013 (Q61), ENEM 2015 (Q63),
 * ITA 2026 (Q18) e ITA 2015 (Q10).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, pad, rect, sg, vc } from "../../kit.ts";
import { abertura, fechamento, questao } from "./kit.ts";

export const F1Q_HIDROSTATICA: LessonContentInput = {
  plan: {
    title: "Questões resolvidas: hidrostática (pressão, Stevin e Pascal)",
    statement:
      "Seis questões de provas reais sobre pressão, teorema de Stevin e princípio de Pascal: 1 aquecimento (ENEM 2010), 3 no nível do ENEM (2025, 2013 e 2015) e 2 no nível do ITA (2026 e 2015).",
    subject: "Física",
    topic: "Hidrostática — questões de ENEM e ITA",
    subtopics: ["Pressão e ponto de ebulição", "Pressão de uma coluna", "Prensa hidráulica", "Diferença de pressão", "Vasos comunicantes", "Líquido em referencial acelerado"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Calcular pressões com $p = F/A$ e $p = p_0 + \\rho g h$, aplicar o princípio de Pascal e combinar equilíbrio de pressões com conservação do volume (BNCC EM13CNT204).",
    prerequisites: ["Aula de hidrostática", "Aula 8: leis de Newton"],
    finalAnswer: "1-D; 2-C (0,80 m); 3-C (200 N); 4-D; 5-E (0,60 cm); 6-E ($a = gz/L$).",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Usar a área da laje para calcular a altura máxima da pilha.",
        why: "Acha que mais área muda a pressão de uma coluna uniforme.",
        correction: "Pilha uniforme: $p = \\rho g h$, independe da área. Os $50\\,\\text{m}^2$ são distração.",
        stepId: "q2b",
      },
      {
        mistake: "Achar que a prensa hidráulica \"cria\" energia.",
        why: "Vê a força multiplicada e esquece o deslocamento.",
        correction: "A força multiplica pela razão de áreas, mas o deslocamento divide pela mesma razão: o trabalho é igual.",
        stepId: "q3b",
      },
      {
        mistake: "Igualar as alturas de água nos vasos comunicantes com êmbolos de pesos diferentes.",
        why: "Esquece a pressão que cada êmbolo faz sobre a água.",
        correction: "Iguale as pressões no mesmo nível: $\\frac{m_1 g}{A_1} + \\rho g h_1 = \\frac{m_2 g}{A_2} + \\rho g h_2$.",
        stepId: "q5b",
      },
    ],
    siblingProblem: {
      statement:
        "No elevador hidráulico do ENEM 2013 (área do êmbolo 5 vezes a do cano, carga total de 100 kg), quanto o fluido do cano precisa se deslocar para a plataforma subir 1,0 m? E se a razão de áreas fosse 20?",
      data: ["$A_{\\text{êmbolo}} = 5\\,A_{\\text{cano}}$", "subida de $1{,}0\\,\\text{m}$"],
      hint: "O volume que sai de um lado entra no outro: $A_1 d_1 = A_2 d_2$.",
      answer: "$d = 5 \\times 1{,}0 = 5{,}0\\,\\text{m}$ com razão 5; com razão 20, a força cai para 50 N e o deslocamento sobe para 20 m.",
    },
  },
  steps: [
    abertura("Hidrostática", [
      ["tranquila", "ENEM 2010", "a água que ferve na seringa"],
      ["enem", "ENEM 2025", "a pilha sobre a laje"],
      ["enem", "ENEM 2013", "o elevador hidráulico"],
      ["enem", "ENEM 2015", "a geladeira que não abre"],
      ["ita", "ITA 2026", "vasos comunicantes com êmbolos"],
      ["ita", "ITA 2015", "o tubo em U no carro que acelera"],
    ], [
      "Seis questões sobre pressão em fluidos parados — e um que acelera.",
      "As do ENEM são aplicações diretas: pressão de uma coluna, Pascal e diferença de pressão. As do ITA combinam pressões com volume e com a 2ª lei.",
      "Três ferramentas: $p = F/A$, $p = p_0 + \\rho g h$ e \"mesmo nível, mesmo líquido, mesma pressão\".",
    ]),

    ...questao({
      n: 1, nivel: "tranquila", fonte: "ENEM 2010 · questão 58", titulo: "A água que ferve na seringa",
      enunciado: [
        "Ao nível do mar, a água ferve a $100\\,^\\circ\\text{C}$. Um garoto aquece água numa caneca até ferver, puxa um pouco dela para uma seringa sem agulha, veda a ponta e espera a fervura parar. Então puxa o êmbolo: após um pequeno deslocamento, a água volta a ferver.",
        "A água volta a ferver porque o movimento do êmbolo:",
      ],
      alternativas: [
        "permite a entrada de calor do ambiente externo para o interior da seringa",
        "provoca, por atrito, um aquecimento da água contida na seringa",
        "produz um aumento de volume que aumenta o ponto de ebulição da água",
        "proporciona uma queda de pressão no interior da seringa que diminui o ponto de ebulição da água",
        "possibilita uma diminuição da densidade da água que facilita sua ebulição",
      ],
      leitura: [
        "Aquecimento do ENEM 2010. Nada foi aquecido depois de vedar: a mudança está em outra grandeza.",
        "Puxar o êmbolo com a seringa vedada aumenta o volume disponível para o ar e o vapor. O que acontece com a pressão?",
      ],
      resolucao: [
        DER("q1-d", [
          ["\\text{êmbolo puxado, seringa vedada} \\Rightarrow p \\downarrow", "none", "o mesmo gás ocupa mais volume"],
          ["p \\downarrow \\Rightarrow T_{\\text{ebulição}} \\downarrow", "implies", "a temperatura de ebulição depende da pressão"],
          ["T_{\\text{água}} > T_{\\text{ebulição}} \\Rightarrow \\text{ferve de novo}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["Puxar o êmbolo com a ponta vedada diminui a pressão dentro da seringa. Com menos pressão, a água ferve a uma temperatura menor — a água, ainda quente, já está acima desse novo ponto de ebulição, e ferve de novo. É a panela de pressão ao contrário.", ["q1-d"]],
      ],
      resposta: { latex: "p \\downarrow \\Rightarrow T_{\\text{eb}} \\downarrow", text: "alternativa D" },
      macete: ["pressão manda na fervura", "Mais pressão, ponto de ebulição mais alto (panela de pressão, $\\approx 120\\,^\\circ\\text{C}$). Menos pressão, mais baixo (montanha, seringa). Volume maior com gás preso: pressão menor."],
      fecho: ["Queda de pressão: alternativa D.", "Macete: panela de pressão e seringa são o mesmo fenômeno, com sinais opostos."],
    }),

    ...questao({
      n: 2, nivel: "enem", fonte: "ENEM 2025 · questão 118", titulo: "A pilha sobre a laje",
      enunciado: [
        "A laje de um depósito tem $50\\,\\text{m}^2$ de área útil e suporta uma pressão máxima de $10^{4}\\,\\text{Pa}$. Um produto de densidade $1\\,250\\,\\text{kg/m}^3$ será empilhado uniformemente sobre toda a laje. Use $g = 10\\,\\text{m/s}^2$.",
        "Qual a altura máxima, em metro, da pilha que a laje suporta?",
      ],
      alternativas: ["$0{,}16$", "$0{,}50$", "$0{,}80$", "$1{,}60$", "$8{,}00$"],
      leitura: [
        "ENEM 2025. A pressão de uma pilha uniforme é como a de uma coluna de líquido.",
        "Pergunte: a área entra na resposta? Escreva $p = F/A$ com $F = \\rho\\,(A h)\\,g$ e veja.",
      ],
      resolucao: [
        DER("q2-d", [
          ["p = \\dfrac{m g}{A} = \\dfrac{\\rho\\,A h\\,g}{A} = \\rho g h", "none", "a área se cancela"],
          ["h = \\dfrac{10^{4}}{1\\,250 \\times 10} = 0{,}80\\,\\text{m}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O peso da pilha é a densidade vezes o volume, área vezes altura, vezes $g$. Dividindo pela área, ela some: a pressão é $\\rho g h$, como numa coluna de líquido. Então a altura máxima é 10 mil dividido por 12 500: 80 centímetros.", ["q2-d"]],
      ],
      resposta: { latex: "h_{\\max} = 0{,}80\\,\\text{m}", text: "alternativa C" },
      macete: ["coluna uniforme: p = ρgh", "Qualquer coluna uniforme (líquido, grão, pilha de caixas) faz pressão $\\rho g h$ na base, seja qual for a área. Dado de área num problema assim costuma ser distração."],
      fecho: ["80 cm: alternativa C.", "Macete: em coluna uniforme a área se cancela — confira antes de usar o dado."],
    }),

    ...questao({
      n: 3, nivel: "enem", fonte: "ENEM 2013 · questão 61", titulo: "O elevador hidráulico",
      enunciado: [
        "Um elevador hidráulico leva um cadeirante para um nível mais alto. A área do êmbolo que sustenta a plataforma é cinco vezes a área do cano por onde o motor bombeia o fluido. A pessoa tem $65\\,\\text{kg}$, a cadeira de rodas, $15\\,\\text{kg}$, e a plataforma, $20\\,\\text{kg}$. Despreze atritos; $g = 10\\,\\text{m/s}^2$.",
        "Para a plataforma subir com velocidade constante, qual a força que o motor exerce sobre o fluido?",
      ],
      alternativas: ["$20\\,\\text{N}$", "$100\\,\\text{N}$", "$200\\,\\text{N}$", "$1\\,000\\,\\text{N}$", "$5\\,000\\,\\text{N}$"],
      figura: DIAG("q3-fig", [-0.4, 7.4], [-0.6, 5], [
        rect([0, 0], [1, 2.6], "blue", "highlight"), rect([3, 0], [6.6, 2.6], "blue", "highlight"), rect([1, 0], [3, 0.5], "blue", "highlight"),
        rect([0, 2.6], [1, 2.9], "ink", "ink"), rect([3, 2.6], [6.6, 2.9], "ink", "ink", "plataforma"),
        vc([0.5, 4.0], [0.5, 3.0], "data", "$f$"), vc([4.8, 2.95], [4.8, 4.0], "intermediate", "$F$"),
      ], "sm", "êmbolo grande com área 5 vezes a do cano"),
      leitura: [
        "ENEM 2013. Velocidade constante: a força no êmbolo grande é igual ao peso total.",
        "Pascal: a pressão que o motor faz no cano chega igual ao êmbolo grande.",
      ],
      resolucao: [
        DER("q3-d", [
          ["F = (65 + 15 + 20) \\times 10 = 1\\,000\\,\\text{N}", "none", "tudo o que a plataforma ergue", "data"],
          ["\\dfrac{f}{A} = \\dfrac{F}{5A} \\Rightarrow f = \\dfrac{1\\,000}{5} = 200\\,\\text{N}", "therefore", "Pascal: mesma pressão", "intermediate"],
        ]),
      ],
      fala: [
        ["A plataforma ergue pessoa, cadeira e ela mesma: 100 kg, mil newtons. Pelo princípio de Pascal, a pressão é a mesma nos dois lados. Como a área grande é cinco vezes a pequena, a força pequena é cinco vezes menor: 200 newtons.", ["q3-d"]],
      ],
      resposta: { latex: "f = 200\\,\\text{N}", text: "alternativa C" },
      macete: ["força na razão das áreas", "$F_2/F_1 = A_2/A_1$ — e não esqueça de somar todas as massas erguidas (inclusive a da plataforma). Atenção: se a questão der diâmetros, a razão de áreas é o quadrado da razão dos diâmetros."],
      fecho: ["200 N: alternativa C.", "Macete: some tudo o que sobe e divida pela razão de áreas."],
    }),

    ...questao({
      n: 4, nivel: "enem", fonte: "ENEM 2015 · questão 63", titulo: "A geladeira que não abre",
      enunciado: [
        "Uma pessoa abre a geladeira, olha o que tem dentro e fecha a porta. Logo depois, tenta abri-la de novo e precisa fazer mais força do que o normal.",
        "A dificuldade extra para reabrir a geladeira ocorre porque o(a):",
      ],
      alternativas: [
        "volume de ar dentro da geladeira diminuiu",
        "motor da geladeira está funcionando com potência máxima",
        "força exercida pelo ímã fixado na porta da geladeira aumenta",
        "pressão no interior da geladeira está abaixo da pressão externa",
        "temperatura no interior da geladeira é inferior ao valor existente antes de ela ser aberta",
      ],
      leitura: [
        "ENEM 2015. Ao abrir a porta, entrou ar quente da cozinha; com a porta fechada, esse ar esfria.",
        "Cuidado com a E: a temperatura não é menor do que antes — e, mesmo que fosse, ela não empurra a porta. O que empurra a porta é pressão.",
      ],
      resolucao: [
        DER("q4-d", [
          ["\\text{ar quente entra, porta fecha, ar esfria a volume constante}", "none", "gás preso"],
          ["T \\downarrow \\Rightarrow p_{\\text{int}} \\downarrow \\;(< p_{\\text{atm}})", "implies", "$p/T$ constante"],
          ["F_{\\text{extra}} = (p_{\\text{atm}} - p_{\\text{int}})\\,A_{\\text{porta}}", "therefore", "a atmosfera empurra a porta", "intermediate"],
        ]),
      ],
      fala: [
        ["Quando a porta abre, entra ar da cozinha, mais quente. Com a porta fechada, esse ar esfria sem poder mudar de volume, e a pressão interna cai. Por fora, a atmosfera continua empurrando com a pressão normal. A diferença de pressão vezes a área da porta é a força extra.", ["q4-d"]],
      ],
      resposta: { latex: "p_{\\text{int}} < p_{\\text{ext}}", text: "alternativa D" },
      macete: ["força = diferença de pressão × área", "Uma diferença pequena faz uma força grande: só $1\\%$ de $10^5\\,\\text{Pa}$ numa porta de $0{,}5\\,\\text{m}^2$ dá $500\\,\\text{N}$. Por isso ventosas grudam e a porta \"prende\"."],
      fecho: ["Pressão interna abaixo da externa: alternativa D.", "Macete: quando algo \"gruda\", procure a diferença de pressão."],
    }),

    ...questao({
      n: 5, nivel: "ita", fonte: "ITA 2026 · questão 18", titulo: "Vasos comunicantes com êmbolos",
      enunciado: [
        "Um vaso comunicante contém $V_0 = 2{,}00\\,\\text{L}$ de água. Suas duas colunas verticais são ligadas, pela base, por um tubo horizontal de comprimento $L_0 = 10{,}0\\,\\text{cm}$ e seção $A_c = 100\\,\\text{cm}^2$. Sobre a água da coluna de área $A_1 = 100\\,\\text{cm}^2$ está um êmbolo de massa $m_1 = 200\\,\\text{g}$; sobre a coluna de área $A_2 = 400\\,\\text{cm}^2$, um êmbolo de massa $m_2 = 100\\,\\text{g}$.",
        "O sistema está em equilíbrio, sem atritos e com água incompressível. Qual a altura da coluna de água sob $m_1$? ($g = 10\\,\\text{m/s}^2$)",
      ],
      alternativas: ["$6{,}00\\,\\text{cm}$", "$2{,}35\\,\\text{cm}$", "$1{,}75\\,\\text{cm}$", "$0{,}75\\,\\text{cm}$", "$0{,}60\\,\\text{cm}$"],
      figura: DIAG("q5-fig", [-0.4, 9.4], [-0.4, 3.6], [
        rect([0, 0], [1.6, 0.8], "blue", "highlight"), rect([1.6, 0], [4.6, 0.8], "blue", "highlight"), rect([4.6, 0], [9, 2.2], "blue", "highlight"),
        rect([0, 0.8], [1.6, 1.0], "blue", "highlight"),
        rect([0, 1.0], [1.6, 1.3], "ink", "ink", "$m_1$"), rect([4.6, 2.2], [9, 2.45], "ink", "ink", "$m_2$"),
        sg([1.6, 0.4], [4.6, 0.4], "gray", "both", "$L_0$", true, "thin"),
        sg([-0.25, 0.8], [-0.25, 1.0], "variable", "none", "$h_1$"),
      ], "md", "h₁ e h₂ medidos acima do topo do tubo de ligação"),
      leitura: [
        "ITA 2026. Duas incógnitas ($h_1$ e $h_2$), duas equações: o equilíbrio de pressões e o volume total de água.",
        "Cada êmbolo faz uma pressão $mg/A$ sobre a água. As alturas $h_1$ e $h_2$ são medidas acima do tubo de ligação, que fica cheio.",
      ],
      resolucao: [
        DER("q5-d", [
          ["\\dfrac{m_1 g}{A_1} = \\dfrac{2}{0{,}01} = 200\\,\\text{Pa};\\quad \\dfrac{m_2 g}{A_2} = \\dfrac{1}{0{,}04} = 25\\,\\text{Pa}", "none", "", "data"],
          ["200 + 10^{4} h_1 = 25 + 10^{4} h_2 \\Rightarrow h_2 - h_1 = 1{,}75\\,\\text{cm}", "none", "mesmo nível, mesma pressão"],
          ["100\\,h_1 + 100 \\times 10 + 400\\,h_2 = 2\\,000 \\Rightarrow h_1 + 4h_2 = 10", "none", "volume em $\\text{cm}^3$"],
          ["h_1 + 4(h_1 + 1{,}75) = 10 \\Rightarrow 5h_1 = 3 \\Rightarrow h_1 = 0{,}60\\,\\text{cm}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O êmbolo 1 faz 200 pascals sobre a água; o 2, só 25. No nível do tubo, as pressões têm de ser iguais: a coluna 2 precisa ser mais alta, 1,75 cm a mais, para compensar. Agora o volume: o tubo leva um litro, e as colunas dividem o outro litro. Resolvendo, $h_1$ dá 0,6 cm.", ["q5-d"]],
      ],
      resposta: { latex: "h_1 = 0{,}60\\,\\text{cm}", text: "alternativa E" },
      macete: ["pressão + volume", "Vasos comunicantes com êmbolos: uma equação de pressões no mesmo nível e uma de conservação do volume. A alternativa C (1,75 cm) é a diferença de alturas — a resposta de quem parou na metade."],
      fecho: ["0,60 cm: alternativa E.", "Macete: duas incógnitas pedem duas leis — Stevin e conservação do volume."],
      pads: [
        pad("q5-r1", "Por que trabalhar em centímetros?", "Unidades na equação de volume.", {
          anchor: "q5-d",
          elements: [
            DER("q5-r1-d", [
              ["V_0 = 2{,}00\\,\\text{L} = 2\\,000\\,\\text{cm}^3", "none", ""],
              ["A_c L_0 = 100 \\times 10 = 1\\,000\\,\\text{cm}^3", "none", "o tubo de ligação"],
              ["100\\,h_1 + 400\\,h_2 = 1\\,000 \\Rightarrow h_1 + 4h_2 = 10\\,\\text{cm}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Com áreas em centímetros quadrados e volume em centímetros cúbicos, as alturas saem direto em centímetros. O tubo leva mil, e as colunas dividem os outros mil.", ["q5-r1-d"]],
          ],
        }),
      ],
    }),

    ...questao({
      n: 6, nivel: "ita", fonte: "ITA 2015 · questão 10", titulo: "O tubo em U no carro que acelera",
      enunciado: [
        "Um tubo em U de seção uniforme, cheio de líquido até a altura $h$ (com o veículo parado), está num veículo que se move com aceleração horizontal constante $a$. Os ramos verticais estão separados por uma distância $L$, e a diferença entre os níveis do líquido nos dois ramos é $z$.",
        "Qual é a aceleração $a$?",
      ],
      alternativas: ["$2zg/L$", "$(h - z)g/L$", "$(h + z)g/L$", "$2gh/L$", "$zg/L$"],
      figura: DIAG("q6-fig", [-1, 6], [-1.2, 4.2], [
        rect([0, 0], [0.6, 3.0], "blue", "highlight"), rect([0.6, 0], [4.4, 0.6], "blue", "highlight"), rect([4.4, 0], [5, 1.8], "blue", "highlight"),
        sg([0.3, -0.35], [4.7, -0.35], "gray", "both", "", false, "thin"), { kind: "label", at: [2.5, -0.8], text: "$L$", ink: "gray", size: "md", anchor: "center" },
        sg([-0.4, 1.8], [-0.4, 3.0], "variable", "both", "$z$"),
        sg([-0.4, 1.8], [5.4, 1.8], "gray", "none", "", true, "thin"),
        vc([2, 3.6], [3.6, 3.6], "red", "$a$"),
      ], "sm", "o ramo de trás fica mais alto"),
      leitura: [
        "ITA 2015. O \"$h$\" das alternativas é a altura inicial — uma pista falsa. O que importa é a parte horizontal do líquido, que acelera junto com o carro.",
        "Isole o líquido do trecho horizontal: quem o empurra para a frente? A diferença de pressão entre as duas pontas.",
      ],
      resolucao: [
        DER("q6-d", [
          ["p_{\\text{trás}} - p_{\\text{frente}} = \\rho g z", "none", "Stevin nos ramos verticais"],
          ["(\\rho g z)\\,A = (\\rho A L)\\,a", "none", "2ª lei no trecho horizontal"],
          ["a = \\dfrac{g z}{L}", "therefore", "", "intermediate"],
        ]),
      ],
      fala: [
        ["O trecho horizontal do líquido, de comprimento $L$, acelera com o carro. A única força horizontal nele vem da diferença de pressão entre as pontas, que é $\\rho g z$, por causa do desnível. Pela segunda lei, essa força vezes a área é a massa do trecho vezes $a$. Área e densidade se cancelam: $a = gz/L$.", ["q6-d"]],
      ],
      resposta: { latex: "a = \\dfrac{g z}{L}", text: "alternativa E" },
      macete: ["superfície inclinada: tg θ = a/g", "Num líquido acelerado horizontalmente, a superfície se inclina com $\\tan\\theta = a/g$. O tubo em U é um acelerômetro: $z/L = a/g$. O lado de trás sobe — como o café que derrama para trás quando o carro arranca."],
      fecho: ["$a = gz/L$: alternativa E.", "Macete: acelerômetro de líquido — $z/L = a/g$."],
    }),

    fechamento([
      "pressão manda no ponto de ebulição",
      "coluna uniforme: $p = \\rho g h$, a área se cancela",
      "Pascal: $F_2/F_1 = A_2/A_1$; some tudo o que sobe",
      "força de pressão = diferença de pressão × área",
      "vasos com êmbolos: pressões no mesmo nível + volume",
      "líquido acelerado: $\\tan\\theta = a/g$",
    ], [
      "Juntando: pressão é força por área, e num líquido parado cresce com a profundidade.",
      "E as perguntas do ITA só pedem mais uma lei ao lado: o volume ou a 2ª lei.",
    ]),
  ],
  simulator: {
    kind: "pressure",
    title: "Colunas e prensas",
    goal: "Calcular pressões de colunas e forças numa prensa hidráulica.",
    params: [{ key: "rho", value: 1000 }, { key: "h", value: 1 }, { key: "ratio", value: 5 }, { key: "F1", value: 200 }],
    experiments: [
      { id: "e1", title: "Uma coluna de 10 kPa", instruction: "Água, 1 m de profundidade.", params: [{ key: "rho", value: 1000 }, { key: "h", value: 1 }, { key: "ratio", value: 5 }, { key: "F1", value: 200 }], question: "Quanto vale ρgh? Que altura do produto da laje (1 250 kg/m³) faria o mesmo?", answer: "10⁴ Pa; o produto, 25% mais denso, precisa de 0,80 m." },
      { id: "e2", title: "O elevador hidráulico", instruction: "Razão de áreas 5 e 200 N no êmbolo menor.", params: [{ key: "rho", value: 1000 }, { key: "h", value: 1 }, { key: "ratio", value: 5 }, { key: "F1", value: 200 }], question: "Que força chega à plataforma?", answer: "1 000 N: o peso de 100 kg." },
      { id: "e3", title: "No fundo do mar", instruction: "Água do mar, 10 m.", params: [{ key: "rho", value: 1030 }, { key: "h", value: 10 }, { key: "ratio", value: 5 }, { key: "F1", value: 200 }], question: "Qual a pressão total?", answer: "Cerca de 2,0 × 10⁵ Pa: 1 atm do ar mais ≈ 1 atm de água." },
    ],
    studentQuestions: [{ question: "Por que a barragem é mais grossa embaixo?", answer: "Porque a pressão cresce com a profundidade: no fundo, ρgh é máxima." }],
  },
};
