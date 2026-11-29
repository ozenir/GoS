/**
 * Física · 1º ano EM — Empuxo e princípio de Arquimedes.
 * Origem do empuxo (diferença de pressão), flutuação, fração submersa e
 * peso aparente.
 * BNCC: EM13CNT101 e EM13CNT301.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, LIST, NOTE, pad, RES, step, T, TAB, vc } from "../kit.ts";

export const F1_EMPUXO: LessonContentInput = {
  plan: {
    title: "Empuxo e princípio de Arquimedes",
    statement:
      "Use $g = 10\\,\\text{m/s}^2$ e densidade da água $1{,}0\\,\\text{g/cm}^3$. Um bloco de madeira de $2{,}0\\,\\text{L}$ e densidade $0{,}60\\,\\text{g/cm}^3$ é colocado na água. (a) Quais são o peso do bloco e o empuxo máximo que a água pode exercer sobre ele? (b) Ele flutua? Que fração do volume fica submersa? (c) Uma pedra de $2{,}0\\,\\text{L}$ e densidade $2{,}5\\,\\text{g/cm}^3$ pendurada num dinamômetro: qual a leitura no ar e totalmente mergulhada na água?",
    subject: "Física",
    topic: "Hidrostática — empuxo e princípio de Arquimedes",
    subtopics: ["Empuxo", "Princípio de Arquimedes", "Flutuação e densidade", "Fração submersa", "Peso aparente"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Explicar a origem do empuxo pela diferença de pressão, aplicar $E = \\rho_L V_{sub} g$, prever se um corpo afunda ou flutua comparando densidades e calcular fração submersa e peso aparente (BNCC EM13CNT101).",
    prerequisites: ["Aula de hidrostática: pressão e Stevin", "Aula 8: leis de Newton", "Densidade"],
    finalAnswer: "(a) $P = 12\\,\\text{N}$, $E_{\\max} = 20\\,\\text{N}$; (b) flutua, com $60\\%$ do volume submerso; (c) $50\\,\\text{N}$ no ar e $30\\,\\text{N}$ na água.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Usar a densidade do corpo na fórmula do empuxo.",
        why: "Confunde o empuxo com o peso.",
        correction: "O empuxo é o peso do líquido deslocado: $E = \\rho_{\\text{líquido}} V_{\\text{submerso}}\\,g$.",
        stepId: "s2",
      },
      {
        mistake: "Achar que corpos pesados afundam e leves flutuam.",
        why: "Compara pesos, não densidades.",
        correction: "Quem decide é a densidade: um navio de aço de milhares de toneladas flutua porque, com o ar no casco, sua densidade média é menor que a da água.",
        stepId: "s3",
      },
      {
        mistake: "Para o corpo que flutua, usar o empuxo máximo ($20\\,\\text{N}$) como empuxo real.",
        why: "Esquece que só a parte submersa desloca água.",
        correction: "Flutuando em equilíbrio, $E = P = 12\\,\\text{N}$: só $1{,}2\\,\\text{L}$ ficam submersos.",
        stepId: "s4",
      },
    ],
    siblingProblem: {
      statement:
        "Um iceberg tem densidade $0{,}92\\,\\text{g/cm}^3$ e flutua na água do mar ($1{,}03\\,\\text{g/cm}^3$). Que fração do seu volume fica acima da superfície?",
      data: ["$\\rho_{\\text{gelo}} = 0{,}92\\,\\text{g/cm}^3$", "$\\rho_{\\text{mar}} = 1{,}03\\,\\text{g/cm}^3$"],
      hint: "Fração submersa = $\\rho_{\\text{corpo}}/\\rho_{\\text{líquido}}$.",
      answer: "Submerso: $0{,}92/1{,}03 \\approx 0{,}89$. Acima: cerca de $11\\%$ — a \"ponta do iceberg\".",
    },
  },
  steps: [
    step("s1", "introduction", "Por que um navio de aço flutua?", "Motivar o empuxo.", [
      T("s1-t", "Empuxo", "title"),
      LIST("s1-l", ["um prego de aço afunda; um navio de aço flutua", "dentro da piscina, levantamos um colega com facilidade", "uma bola cheia de ar, empurrada para o fundo, volta à superfície"], "arrow", "ink"),
      NOTE("s1-n", "definition", "Empuxo", "Força vertical, para cima, que um fluido exerce sobre um corpo mergulhado nele (total ou parcialmente)."),
    ], [
      ["Hoje: a força que os líquidos fazem para cima.", ["s1-t"]],
      ["Prego afunda, navio flutua; dentro da água tudo parece mais leve; a bola empurrada para o fundo volta. Em todos os casos há uma força do líquido para cima.", ["s1-l"]],
      ["Essa força se chama empuxo. Vamos ver de onde ela vem e quanto vale.", ["s1-n"]],
    ]),
    step("s2", "concepts", "O princípio de Arquimedes", "Deduzir o empuxo a partir da pressão.", [
      DIAG("s2-fig", [-0.6, 6], [-4.6, 0.6], [
        { kind: "rect", from: [0, -4.4], to: [5.4, 0], ink: "blue", fill: "none", dashed: false, label: "" },
        { kind: "rect", from: [1.8, -3.2], to: [3.6, -1.4], ink: "data", fill: "highlight", dashed: false, label: "" },
        vc([2.7, -0.6], [2.7, -1.35], "variable", "$p_1 A$"), vc([2.7, -4.0], [2.7, -3.25], "intermediate", "$p_2 A$"),
        vc([1.2, -2.3], [1.75, -2.3], "gray", ""), vc([4.2, -2.3], [3.65, -2.3], "gray", ""),
      ], "sm", "embaixo a pressão é maior que em cima"),
      DER("s2-d", [
        ["E = (p_2 - p_1)\\,A = \\rho_L\\,g\\,h\\,A", "none", "Stevin; as forças laterais se anulam"],
        ["E = \\rho_L\\,V_{sub}\\,g", "therefore", "$hA$ é o volume submerso", "result"],
      ], "vertical", "lg"),
      NOTE("s2-n", "remember", "Arquimedes", "Todo corpo mergulhado num fluido recebe um empuxo vertical, para cima, igual ao peso do fluido deslocado."),
    ], [
      ["Pense num cubo mergulhado. As forças laterais se cancelam. Mas a face de baixo está mais funda que a de cima e, pela lei de Stevin, sofre pressão maior. A diferença empurra o cubo para cima.", ["s2-fig"]],
      ["A diferença de pressão é $\\rho g h$; vezes a área, $\\rho g h A$. E $hA$ é o volume do cubo. Então o empuxo é densidade do líquido vezes volume submerso vezes $g$.", ["s2-d"]],
      ["É o princípio de Arquimedes: o empuxo é o peso do líquido que o corpo tira do lugar.", ["s2-n"]],
    ], {
      pads: [
        pad("s2-r1", "Vale para corpos de qualquer forma?", "Generaliza a dedução feita para o cubo.", {
          anchor: "s2-d",
          elements: [
            T("s2-r1-q", "Queremos mostrar: para qualquer forma, o empuxo é o peso do líquido deslocado."),
            DER("s2-r1-d", [
              ["\\text{troque o corpo por uma porção de líquido de mesma forma}", "none", "experimento mental"],
              ["\\text{essa porção fica em equilíbrio: o resto do líquido a sustenta com força} = \\text{seu peso}", "implies", ""],
              ["\\text{o resto do líquido não \"sabe\" o que está dentro: empurra o corpo do mesmo jeito}", "implies", ""],
              ["E = \\text{peso do líquido deslocado}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["O cubo foi só um exemplo fácil. E uma pedra irregular?", ["s2-r1-q"]],
            ["O argumento de Stevin e Arquimedes: imagine trocar a pedra por água com exatamente a mesma forma. Essa água fica parada, então o resto do líquido em volta a empurra para cima com uma força igual ao peso dela. Mas o líquido em volta faz a mesma pressão, esteja ali água ou pedra. Então a pedra recebe a mesma força: o peso da água que ela desloca.", ["s2-r1-d"]],
          ],
        }),
      ],
    }),
    step("s3", "concepts", "Afunda ou flutua?", "Comparar densidades.", [
      TAB("s3-tab", ["Comparação", "Corpo totalmente mergulhado", "Resultado"], [["$\\rho_c > \\rho_L$", "$P > E_{\\max}$", "afunda"], ["$\\rho_c = \\rho_L$", "$P = E$", "fica em equilíbrio em qualquer profundidade"], ["$\\rho_c < \\rho_L$", "$P < E_{\\max}$", "sobe e flutua com parte de fora"]], "peso × empuxo máximo"),
      EQ("s3-eq", "\\text{flutuando: } P = E \\Rightarrow \\rho_c V g = \\rho_L V_{sub}\\,g \\Rightarrow \\dfrac{V_{sub}}{V} = \\dfrac{\\rho_c}{\\rho_L}", "result", "lg"),
    ], [
      ["Mergulhado por inteiro, o corpo tem peso $\\rho_c V g$ e empuxo $\\rho_L V g$: o volume e o $g$ são os mesmos, quem decide é a densidade. Mais denso que o líquido, afunda; menos denso, sobe até flutuar.", ["s3-tab"]],
      ["Flutuando, peso e empuxo se igualam, e sai uma relação linda: a fração submersa é a razão entre as densidades.", ["s3-eq"]],
    ]),
    step("s4", "solution", "Itens (a) e (b): o bloco de madeira", "Calcular peso, empuxo máximo e fração submersa.", [
      T("s4-s", "(a) e (b) O bloco de madeira", "subtitle"),
      DER("s4-d", [
        ["P = \\rho_c V g = 0{,}60\\,\\tfrac{\\text{kg}}{\\text{L}} \\times 2{,}0\\,\\text{L} \\times 10 = 12\\,\\text{N}", "none", "$1\\,\\text{g/cm}^3 = 1\\,\\text{kg/L}$", "intermediate"],
        ["E_{\\max} = \\rho_L V g = 1{,}0 \\times 2{,}0 \\times 10 = 20\\,\\text{N}", "none", "se ficasse todo submerso", "intermediate"],
        ["E_{\\max} > P \\Rightarrow \\text{flutua};\\quad \\dfrac{V_{sub}}{V} = \\dfrac{0{,}60}{1{,}0} = 60\\%", "therefore", "$1{,}2\\,\\text{L}$ submersos, $E = 12\\,\\text{N}$", "intermediate"],
      ]),
      RES("s4-r", "Itens (a) e (b)", "P = 12\\,\\text{N};\\; E_{\\max} = 20\\,\\text{N};\\; 60\\%\\text{ submerso}"),
    ], [
      ["Truque de unidade: 1 grama por centímetro cúbico é 1 quilo por litro. A madeira tem $0{,}6$ kg por litro; 2 litros, $1{,}2$ kg: peso de 12 N. Se ficasse toda submersa, deslocaria 2 litros de água: 20 N de empuxo.", ["s4-s", "s4-d"]],
      ["O empuxo máximo passa do peso: o bloco sobe e flutua, com o empuxo igual ao peso, 12 N. Isso exige deslocar $1{,}2$ L de água: 60% do volume dentro da água — a razão das densidades.", ["s4-r"]],
    ], { newPage: true }),
    step("s5", "solution", "Item (c): peso aparente", "Calcular a leitura do dinamômetro com a pedra imersa.", [
      T("s5-s", "(c) A pedra no dinamômetro", "subtitle"),
      DIAG("s5-fig", [-1.6, 1.6], [-3.4, 1.4], [
        { kind: "rect", from: [-1.4, -3.2], to: [1.4, -0.6], ink: "blue", fill: "none", dashed: false, label: "" },
        { kind: "body", shape: "block", at: [0, -2], size: 0.9, ink: "data", label: "" },
        vc([0, -1.5], [0, 0.6], "variable", "$T$"), vc([-0.3, -2.4], [-0.3, -3.3], "red", "$P$"), vc([0.3, -2.4], [0.3, -1.6], "green", "$E$"),
      ], "sm", "T + E = P"),
      DER("s5-d", [
        ["\\text{no ar: } T = P = 2{,}5 \\times 2{,}0 \\times 10 = 50\\,\\text{N}", "none", ""],
        ["\\text{na água: } T = P - E = 50 - 1{,}0 \\times 2{,}0 \\times 10 = 30\\,\\text{N}", "none", "peso aparente", "intermediate"],
      ]),
      RES("s5-r", "Item (c)", "50\\,\\text{N no ar};\\quad 30\\,\\text{N na água}"),
    ], [
      ["Mergulhada, a pedra fica parada pendurada: a tração do dinamômetro mais o empuxo equilibram o peso.", ["s5-s", "s5-fig"]],
      ["No ar, o dinamômetro marca o peso, 50 N. Na água, o empuxo de 20 N ajuda a segurar, e ele marca 30: é o peso aparente. É por isso que levantamos pedras com facilidade dentro da piscina.", ["s5-d"]],
      ["50 N no ar, 30 N na água.", ["s5-r"]],
    ], { newPage: true }),
    step("s6", "verification", "Conferindo e resumindo", "Usar o peso aparente para medir densidade e reunir as ideias.", [
      DER("s6-d", [
        ["\\dfrac{P}{P - P_{ap}} = \\dfrac{\\rho_c V g}{\\rho_L V g} = \\dfrac{\\rho_c}{\\rho_L}", "none", "método de Arquimedes (a coroa do rei)"],
        ["\\dfrac{50}{50 - 30} = 2{,}5 \\;\\checkmark", "none", "densidade da pedra em g/cm³", "intermediate"],
      ]),
      LIST("s6-sum", ["empuxo = peso do líquido deslocado: $E = \\rho_L V_{sub} g$", "vem da diferença de pressão entre baixo e cima", "afunda, equilibra ou flutua: compare as densidades", "flutuando: $V_{sub}/V = \\rho_c/\\rho_L$", "peso aparente = $P - E$"], "check", "variable"),
    ], [
      ["Conferindo de outro jeito: o peso dividido pela perda de peso na água dá a densidade relativa — foi assim que Arquimedes testou a coroa do rei. 50 sobre 20: $2{,}5$, a densidade da pedra.", ["s6-d"]],
      ["Resumo: empuxo é o peso do líquido deslocado; vem da diferença de pressão; densidades decidem se afunda ou flutua; flutuando, fração submersa é a razão das densidades; e o peso aparente é o peso menos o empuxo.", ["s6-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "buoyancy",
    title: "Afunda ou flutua?",
    goal: "Comparar densidades e ver a fração submersa e o peso aparente.",
    params: [{ key: "V", value: 2 }, { key: "rhoC", value: 0.6 }, { key: "rhoL", value: 1 }],
    experiments: [
      { id: "e1", title: "O bloco de madeira", instruction: "2,0 L, densidade 0,60, na água.", params: [{ key: "V", value: 2 }, { key: "rhoC", value: 0.6 }, { key: "rhoL", value: 1 }], question: "Flutua? Que fração fica submersa?", answer: "Flutua, com 60% submerso; empuxo de 12 N, igual ao peso." },
      { id: "e2", title: "A pedra", instruction: "2,0 L, densidade 2,5, na água.", params: [{ key: "V", value: 2 }, { key: "rhoC", value: 2.5 }, { key: "rhoL", value: 1 }], question: "Qual o peso aparente no fundo?", answer: "Afunda; peso 50 N, empuxo 20 N, peso aparente 30 N." },
      { id: "e3", title: "Madeira no óleo", instruction: "Volte ao bloco de madeira, agora no óleo (0,80).", params: [{ key: "V", value: 2 }, { key: "rhoC", value: 0.6 }, { key: "rhoL", value: 0.8 }], question: "Afunda mais ou menos que na água?", answer: "Mais: 0,6/0,8 = 75% submerso. Líquido menos denso empurra menos por litro deslocado." },
      { id: "e4", title: "Ferro no mercúrio", instruction: "Densidade 7,9 (ferro), no mercúrio.", params: [{ key: "V", value: 2 }, { key: "rhoC", value: 7.9 }, { key: "rhoL", value: 13.6 }], question: "O ferro afunda no mercúrio?", answer: "Não: flutua, com cerca de 58% submerso, porque o mercúrio é mais denso que o ferro." },
    ],
    studentQuestions: [{ question: "Por que um navio de aço flutua?", answer: "O casco é oco e cheio de ar: a densidade média do navio (aço + ar) é menor que a da água, e ele desloca muita água." }],
  },
};
