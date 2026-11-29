/**
 * Física · 1º ano EM — Hidrostática: pressão, teorema de Stevin e princípio de Pascal.
 * Pressão e densidade, pressão hidrostática, pressão atmosférica, vasos
 * comunicantes e prensa hidráulica.
 * BNCC: EM13CNT101 e EM13CNT301.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, LIST, NOTE, pad, RES, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_HIDROSTATICA: LessonContentInput = {
  plan: {
    title: "Hidrostática: pressão, Stevin e Pascal",
    statement:
      "Use $g = 10\\,\\text{m/s}^2$, densidade da água $1\\,000\\,\\text{kg/m}^3$ e pressão atmosférica $1{,}0 \\times 10^{5}\\,\\text{Pa}$. (a) Uma pessoa de $600\\,\\text{N}$ está em pé, com área de apoio dos pés de $0{,}030\\,\\text{m}^2$. Que pressão ela exerce no chão? (b) Qual a pressão total sobre um mergulhador a $20\\,\\text{m}$ de profundidade num lago? (c) Numa prensa hidráulica, o êmbolo menor tem $10\\,\\text{cm}^2$ e o maior $500\\,\\text{cm}^2$. Que força no êmbolo menor equilibra um carro de $15\\,000\\,\\text{N}$ sobre o maior?",
    subject: "Física",
    topic: "Hidrostática — pressão, Stevin e Pascal",
    subtopics: ["Pressão", "Densidade", "Pressão hidrostática (Stevin)", "Pressão atmosférica", "Vasos comunicantes", "Princípio de Pascal e prensa hidráulica"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Calcular pressões, aplicar o teorema de Stevin ($p = p_0 + \\rho g h$) e o princípio de Pascal à prensa hidráulica, reconhecendo que ela multiplica força mas não energia (BNCC EM13CNT101).",
    prerequisites: ["Aula 8: leis de Newton", "Aula 12: trabalho", "Notação científica"],
    finalAnswer: "(a) $2{,}0 \\times 10^{4}\\,\\text{Pa}$; (b) $3{,}0 \\times 10^{5}\\,\\text{Pa} = 3\\,\\text{atm}$; (c) $300\\,\\text{N}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Esquecer a pressão atmosférica na pressão total.",
        why: "Usa só $\\rho g h$.",
        correction: "$\\rho g h$ é a pressão do líquido; a total soma a do ar sobre a superfície: $p = p_0 + \\rho g h$.",
        stepId: "s4",
      },
      {
        mistake: "Achar que a pressão no fundo depende da forma ou do volume do recipiente.",
        why: "Pensa que \"mais água pesa mais\".",
        correction: "Pela lei de Stevin, só a profundidade importa: vasos de formas diferentes, com o mesmo nível, têm a mesma pressão no fundo.",
        stepId: "s5",
      },
      {
        mistake: "Converter $\\text{cm}^2$ em $\\text{m}^2$ dividindo por 100.",
        why: "Esquece que a área é ao quadrado.",
        correction: "$1\\,\\text{cm}^2 = 10^{-4}\\,\\text{m}^2$. Na prensa, porém, basta a razão das áreas — não precisa converter.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement:
        "Um barômetro de mercúrio ($13\\,600\\,\\text{kg/m}^3$) marca $76\\,\\text{cm}$ ao nível do mar. Qual seria a altura da coluna se o barômetro usasse água?",
      data: ["$\\rho_{Hg} = 13\\,600\\,\\text{kg/m}^3$", "$h_{Hg} = 0{,}76\\,\\text{m}$"],
      hint: "As duas colunas equilibram a mesma pressão atmosférica: $\\rho_1 h_1 = \\rho_2 h_2$.",
      answer: "$h_{\\text{água}} = 13{,}6 \\times 0{,}76 \\approx 10{,}3\\,\\text{m}$ — por isso 10 m de água equivalem a cerca de 1 atm.",
    },
  },
  steps: [
    step("s1", "introduction", "Força concentrada ou espalhada", "Introduzir a pressão a partir de exemplos do cotidiano.", [
      T("s1-t", "Pressão", "title"),
      EQ("s1-eq", "p = \\dfrac{F}{A} \\qquad [\\text{Pa} = \\text{N/m}^2]", "result", "xl"),
      LIST("s1-l", ["faca afiada: área pequena, pressão grande", "raquete de neve: área grande, pressão pequena", "salto agulha afunda no gramado; tênis não"], "arrow", "ink"),
    ], [
      ["Hoje: pressão e fluidos.", ["s1-t"]],
      ["Pressão é força dividida pela área em que ela se distribui. Unidade: pascal, um newton por metro quadrado.", ["s1-eq"]],
      ["A mesma força pode cortar ou não, afundar ou não, conforme a área. Faca afiada, raquete de neve, salto agulha: é tudo pressão.", ["s1-l"]],
    ]),
    step("s2", "concepts", "Densidade e pressão nos líquidos", "Definir densidade e mostrar que o líquido exerce pressão em todas as direções.", [
      EQ("s2-eq", "\\rho = \\dfrac{m}{V} \\qquad \\text{água: } 1{,}0\\,\\text{g/cm}^3 = 1\\,000\\,\\text{kg/m}^3", "ink", "lg"),
      TAB("s2-tab", ["Unidade de pressão", "Valor"], [["1 atm", "$1{,}0 \\times 10^{5}\\,\\text{Pa}$"], ["76 cmHg (coluna de mercúrio)", "1 atm"], ["~10 m de coluna de água", "1 atm"]], "equivalências úteis", 0),
      NOTE("s2-n", "info", "Pressão no fluido", "Num líquido em repouso, a pressão num ponto age igualmente em todas as direções e empurra perpendicularmente qualquer superfície."),
    ], [
      ["Densidade é massa por volume. A da água, 1 grama por centímetro cúbico, é o mesmo que mil quilos por metro cúbico.", ["s2-eq"]],
      ["A pressão do ar ao nível do mar, 1 atmosfera, vale cerca de cem mil pascals — equivale a uma coluna de 76 cm de mercúrio ou de uns 10 metros de água.", ["s2-tab"]],
      ["E dentro do líquido, a pressão age em todas as direções: empurra o fundo, as paredes e qualquer objeto mergulhado.", ["s2-n"]],
    ]),
    step("s3", "development", "O teorema de Stevin", "Deduzir a pressão em função da profundidade.", [
      DIAG("s3-fig", [-0.6, 7.2], [-4.4, 1], [
        { kind: "rect", from: [0, -4], to: [6.6, 0], ink: "blue", fill: "none", dashed: false, label: "" },
        { kind: "rect", from: [2, -3], to: [3, 0], ink: "intermediate", fill: "highlight", dashed: true, label: "" },
        vc([2.5, 0.8], [2.5, 0.05], "gray", "$p_0 A$"), vc([2.5, -3.6], [2.5, -3.05], "data", "$p\\,A$"),
        vc([4.3, -1.2], [4.3, -2.2], "red", "$P = \\rho A h g$"),
        sg([3.4, 0], [3.4, -3], "variable", "both", "$h$", true),
      ], "md", "coluna imaginária de líquido em equilíbrio"),
      EQ("s3-eq", "p = p_0 + \\rho\\,g\\,h", "result", "xl"),
      NOTE("s3-n", "remember", "Consequência", "A pressão depende só da profundidade (e do líquido), não da forma do recipiente: pontos na mesma altura de um mesmo líquido em repouso têm a mesma pressão."),
    ], [
      ["Imagino uma coluna de líquido de base $A$ e altura $h$, parada. Por cima, o ar empurra com $p_0 A$; por baixo, o líquido empurra com $pA$; e ela tem peso $\\rho A h g$.", ["s3-fig"]],
      ["Equilíbrio: a força de baixo iguala as outras duas. Dividindo por $A$: $p = p_0 + \\rho g h$. É o teorema de Stevin.", ["s3-eq"]],
      ["A consequência: na mesma profundidade de um mesmo líquido, a mesma pressão — não importa a forma do vaso.", ["s3-n"]],
    ], {
      pads: [
        pad("s3-r1", "Por que o peso da coluna é ρAhg?", "Detalha a passagem de densidade para peso.", {
          anchor: "s3-eq",
          elements: [
            DER("s3-r1-d", [
              ["V = A\\,h", "none", "volume da coluna"],
              ["m = \\rho\\,V = \\rho\\,A\\,h", "implies", "definição de densidade"],
              ["P = m\\,g = \\rho\\,A\\,h\\,g", "implies", ""],
              ["p\\,A = p_0\\,A + \\rho A h g \\Rightarrow p = p_0 + \\rho g h", "therefore", "dividi por $A$", "result"],
            ]),
            T("s3-r1-c", "Conferindo: $10\\,\\text{m}$ de água dão $\\rho g h = 1\\,000 \\cdot 10 \\cdot 10 = 10^{5}\\,\\text{Pa}$ — uma atmosfera a mais.", "note", "intermediate"),
          ],
          say: [
            ["O volume da coluna é base vezes altura; a massa é densidade vezes volume; o peso, massa vezes $g$. No equilíbrio, a área aparece em todos os termos e se cancela.", ["s3-r1-d"]],
            ["Com água, cada 10 metros de profundidade somam mais ou menos uma atmosfera.", ["s3-r1-c"]],
          ],
        }),
      ],
    }),
    step("s4", "solution", "Itens (a) e (b)", "Calcular a pressão da pessoa e a do mergulhador.", [
      T("s4-s", "(a) e (b)", "subtitle"),
      DER("s4-d", [
        ["p = \\dfrac{600}{0{,}030} = 2{,}0 \\times 10^{4}\\,\\text{Pa}", "none", "(a)", "intermediate"],
        ["\\rho g h = 1\\,000 \\cdot 10 \\cdot 20 = 2{,}0 \\times 10^{5}\\,\\text{Pa}", "none", "(b) parte do lago"],
        ["p = 1{,}0 \\times 10^{5} + 2{,}0 \\times 10^{5} = 3{,}0 \\times 10^{5}\\,\\text{Pa} = 3\\,\\text{atm}", "implies", "mais o ar", "intermediate"],
      ]),
      RES("s4-r", "Itens (a) e (b)", "p_{\\text{pés}} = 2{,}0 \\times 10^{4}\\,\\text{Pa};\\quad p_{\\text{mergulhador}} = 3\\,\\text{atm}"),
    ], [
      ["Item (a): 600 newtons sobre $0{,}03$ metro quadrado: 20 mil pascals — um quinto da pressão atmosférica.", ["s4-s", "s4-d"]],
      ["Item (b): a 20 metros, a água soma duas atmosferas, e o ar sobre o lago, mais uma. O mergulhador sente três atmosferas — por isso os ouvidos doem e a descompressão precisa ser lenta.", ["s4-r"]],
    ], { newPage: true }),
    step("s5", "development", "Vasos comunicantes e pressão atmosférica", "Aplicar Stevin a situações clássicas.", [
      DIAG("s5-fig", [-0.4, 9.4], [-0.6, 3.6], [
        { kind: "polygon", points: [[0, 3], [0, 0], [9, 0], [9, 3]], closed: false, ink: "ink", fill: "none", dashed: false, label: "" },
        { kind: "rect", from: [0, 0], to: [9, 2.2], ink: "blue", fill: "highlight", dashed: false, label: "" },
        sg([3, 3], [3, 0.6], "ink"), sg([6, 3], [6, 0.6], "ink"),
        sg([-0.2, 2.2], [9.2, 2.2], "blue", "none", "mesmo nível", true),
      ], "md", "um só líquido: a superfície fica no mesmo nível em todos os ramos"),
      LIST("s5-l", ["vasos comunicantes com um líquido: mesmo nível (caixa-d'água, nível de pedreiro)", "dois líquidos imiscíveis em U: $\\rho_1 h_1 = \\rho_2 h_2$ a partir da superfície de separação", "pressão atmosférica: o canudinho funciona porque você reduz a pressão na boca e o ar empurra o líquido"], "arrow", "ink"),
    ], [
      ["Se pontos na mesma altura têm a mesma pressão, num recipiente com vários ramos interligados o líquido para no mesmo nível em todos eles. É o princípio dos vasos comunicantes — o da caixa-d'água e do nível de mangueira do pedreiro.", ["s5-fig"]],
      ["Com dois líquidos que não se misturam num tubo em U, as colunas acima da superfície de separação equilibram as pressões: o líquido menos denso fica mais alto. E o canudinho: quem empurra o refrigerante para cima é a pressão do ar.", ["s5-l"]],
    ], { newPage: true }),
    step("s6", "solution", "Item (c): Pascal e a prensa hidráulica", "Aplicar o princípio de Pascal.", [
      T("s6-s", "(c) Prensa hidráulica", "subtitle"),
      NOTE("s6-p", "definition", "Princípio de Pascal", "Um acréscimo de pressão num ponto de um líquido em equilíbrio se transmite integralmente a todos os pontos do líquido."),
      DER("s6-d", [
        ["\\dfrac{F_1}{A_1} = \\dfrac{F_2}{A_2} \\Rightarrow F_1 = F_2\\,\\dfrac{A_1}{A_2}", "none", "mesmo acréscimo de pressão"],
        ["F_1 = 15\\,000 \\times \\dfrac{10}{500} = 300\\,\\text{N}", "implies", "basta a razão: não precisa converter", "intermediate"],
      ]),
      RES("s6-r", "Item (c)", "F_1 = 300\\,\\text{N}"),
    ], [
      ["O princípio de Pascal: um aumento de pressão num ponto do líquido chega igualzinho a todos os outros pontos.", ["s6-s", "s6-p"]],
      ["Na prensa, a pressão no êmbolo pequeno é a mesma do grande. Como a área grande é 50 vezes maior, a força também é: para segurar 15 mil newtons, bastam 300 no êmbolo pequeno. E repare: só a razão das áreas importa, então não precisei converter centímetros quadrados.", ["s6-d"]],
      ["300 newtons — força de quem segura 30 quilos — equilibram um carro.", ["s6-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s6-r1", "A prensa multiplica a energia?", "Mostra que a prensa conserva o trabalho, como as polias.", {
          anchor: "s6-d",
          elements: [
            DER("s6-r1-d", [
              ["\\text{volume deslocado igual: } A_1\\,d_1 = A_2\\,d_2", "none", "líquido incompressível"],
              ["d_2 = d_1\\,\\dfrac{A_1}{A_2}", "implies", "o êmbolo grande sobe 50 vezes menos"],
              ["F_2\\,d_2 = F_1\\dfrac{A_2}{A_1} \\cdot d_1\\dfrac{A_1}{A_2} = F_1\\,d_1", "therefore", "mesmo trabalho", "result"],
            ]),
          ],
          say: [
            ["A prensa multiplica a força por 50. Será que multiplica também a energia? Não: o líquido não se comprime, então o volume que sai do cilindro pequeno entra no grande. Como a área é 50 vezes maior, o êmbolo grande sobe 50 vezes menos. Força 50 vezes maior, deslocamento 50 vezes menor: o trabalho é o mesmo. Exatamente como nas polias.", ["s6-r1-d"]],
          ],
        }),
      ],
    }),
    step("s7", "verification", "Resumo", "Reunir as ideias da aula.", [
      LIST("s7-sum", ["$p = F/A$, em pascals; 1 atm $\\approx 10^{5}$ Pa", "$\\rho = m/V$; água: $1\\,000\\,\\text{kg/m}^3$", "Stevin: $p = p_0 + \\rho g h$ — 10 m de água ≈ 1 atm", "mesma profundidade, mesma pressão (vasos comunicantes)", "Pascal: $F_1/A_1 = F_2/A_2$ — multiplica força, não energia"], "check", "variable"),
    ], [
      ["Resumo: pressão é força por área; Stevin dá a pressão com a profundidade; pontos na mesma altura do mesmo líquido têm a mesma pressão; e Pascal faz a prensa multiplicar a força — mas não a energia.", ["s7-sum"]],
    ]),
  ],
  simulator: {
    kind: "pressure",
    title: "Mergulho e prensa",
    goal: "Ver a pressão crescer com a profundidade e a prensa multiplicar a força.",
    params: [{ key: "rho", value: 1000 }, { key: "h", value: 20 }, { key: "ratio", value: 50 }, { key: "F1", value: 300 }],
    experiments: [
      { id: "e1", title: "O mergulhador do item (b)", instruction: "Água doce, 20 m de profundidade.", params: [{ key: "rho", value: 1000 }, { key: "h", value: 20 }, { key: "ratio", value: 50 }, { key: "F1", value: 300 }], question: "Qual a pressão total?", answer: "3,0 × 10⁵ Pa = 3 atm: 2 da água e 1 do ar." },
      { id: "e2", title: "Mercúrio", instruction: "Troque o líquido por mercúrio, a 1 m de profundidade.", params: [{ key: "rho", value: 13600 }, { key: "h", value: 1 }, { key: "ratio", value: 50 }, { key: "F1", value: 300 }], question: "Quanto vale ρgh a 1 m de mercúrio?", answer: "136 kPa ≈ 1,36 atm: o mercúrio é 13,6 vezes mais denso que a água. 76 cm dariam 1 atm." },
      { id: "e3", title: "A prensa do item (c)", instruction: "Razão de áreas 50 e 300 N no êmbolo menor; empurre.", params: [{ key: "rho", value: 1000 }, { key: "h", value: 10 }, { key: "ratio", value: 50 }, { key: "F1", value: 300 }], question: "Que força o êmbolo maior faz? Quanto ele sobe?", answer: "15 000 N, mas sobe 50 vezes menos que o pequeno desce: o trabalho é o mesmo." },
    ],
    studentQuestions: [{ question: "Por que a pressão não depende da largura do tanque?", answer: "Porque um tanque mais largo tem mais peso de água, mas também mais área de fundo: a razão peso/área, a pressão, depende só da altura." }],
  },
};
