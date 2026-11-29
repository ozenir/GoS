/**
 * Física · Mecânica — Hidrodinâmica.
 * Fluido ideal, vazão Q = A·v, equação da continuidade, equação de Bernoulli
 * (energia por volume), tubo de Venturi, equação de Torricelli e aplicações
 * (mangueira apertada, sustentação, telhados).
 * BNCC: EM13CNT101 (conservação) e EM13CNT204.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, lbl, LIST, NOTE, pad, poly, RES, ROWW, sg, step, T, TAB, vc } from "../kit.ts";

/** Contorno de um tubo que se estreita (meia-altura r1 → r2), para os desenhos. */
const tubo = (r1: number, r2: number, x0 = 0, x1 = 3, x2 = 4.4, x3 = 7.4): [number, number][] => [
  [x0, r1], [x1, r1], [x2, r2], [x3, r2], [x3, -r2], [x2, -r2], [x1, -r1], [x0, -r1],
];

export const F_HIDRODINAMICA: LessonContentInput = {
  plan: {
    title: "Hidrodinâmica: vazão, continuidade, Bernoulli e Torricelli",
    statement:
      "Uma mangueira de jardim com diâmetro interno de $2{,}0\\,\\text{cm}$ despeja $0{,}30\\,\\text{L/s}$ de água. Use $\\pi \\approx 3$, $g = 10\\,\\text{m/s}^2$ e $\\rho_{\\text{água}} = 1\\,000\\,\\text{kg/m}^3$. (a) Com que velocidade a água sai da mangueira? (b) O jardineiro aperta a ponta com o polegar, deixando uma saída de $1{,}0\\,\\text{cm}$ de diâmetro. Com que velocidade a água sai agora? (c) Num tubo horizontal com esses dois diâmetros (um tubo de Venturi), qual a diferença de pressão entre o trecho largo e o estreito, e que desnível ela produz em dois manômetros de coluna d'água? (d) A mangueira é ligada a uma caixa d'água cujo nível está $5{,}0\\,\\text{m}$ acima da saída. Desprezando perdas, com que velocidade a água sairia?",
    subject: "Física",
    topic: "Hidrodinâmica — vazão, continuidade, Bernoulli e Torricelli",
    subtopics: ["Fluido ideal", "Vazão", "Equação da continuidade", "Equação de Bernoulli", "Tubo de Venturi", "Teorema de Torricelli", "Sustentação e efeitos do vento"],
    level: "Ensino Médio",
    learningObjective:
      "Aplicar a vazão, a equação da continuidade e a equação de Bernoulli a escoamentos em tubos e jatos, interpretando Bernoulli como conservação de energia por unidade de volume (BNCC EM13CNT101 e EM13CNT204).",
    prerequisites: ["Hidrostática (pressão e teorema de Stevin)", "Conservação da energia mecânica", "Área do círculo"],
    finalAnswer:
      "(a) $A = 3{,}0 \\times 10^{-4}\\,\\text{m}^2$, $v = Q/A = 1{,}0\\,\\text{m/s}$. (b) Área 4 vezes menor: $v = 4{,}0\\,\\text{m/s}$. (c) $\\Delta p = \\tfrac12\\rho(v_2^2 - v_1^2) = 7{,}5\\,\\text{kPa}$, desnível de $75\\,\\text{cm}$ de água. (d) $v = \\sqrt{2gh} = 10\\,\\text{m/s}$.",
    estimatedMinutes: 45,
    commonMistakes: [
      {
        mistake: "Achar que apertar a ponta da mangueira aumenta a vazão.",
        why: "O jato vai mais longe e parece \"sair mais água\".",
        correction: "A vazão é a mesma (a água que entra tem de sair); o que aumenta é a velocidade, porque a área diminuiu.",
        stepId: "s3",
      },
      {
        mistake: "Dividir a velocidade por 2 quando o diâmetro dobra.",
        why: "Esquece que a área depende do quadrado do diâmetro.",
        correction: "$A \\propto d^2$: diâmetro dobrado, área ×4, velocidade ÷4.",
        stepId: "s3",
      },
      {
        mistake: "Dizer que a pressão é maior onde a água corre mais depressa, \"porque bate com mais força\".",
        why: "Confunde a pressão do fluido em movimento com o impacto de um jato que para num obstáculo.",
        correction: "Bernoulli: num tubo horizontal, onde a velocidade aumenta a pressão DIMINUI — a energia de pressão vira energia cinética.",
        stepId: "s4",
      },
    ],
    siblingProblem: {
      statement:
        "Num tubo horizontal, a água passa de um trecho de $4{,}0\\,\\text{cm}$ de diâmetro, a $0{,}50\\,\\text{m/s}$, para um de $2{,}0\\,\\text{cm}$. Qual a velocidade no trecho estreito e a diferença de pressão entre os trechos?",
      data: ["$d_1 = 4{,}0\\,\\text{cm}$, $v_1 = 0{,}50\\,\\text{m/s}$", "$d_2 = 2{,}0\\,\\text{cm}$", "$\\rho = 1\\,000\\,\\text{kg/m}^3$"],
      hint: "Diâmetro pela metade, área ÷4.",
      answer: "$v_2 = 2{,}0\\,\\text{m/s}$; $\\Delta p = \\tfrac12 \\cdot 1\\,000 \\cdot (4 - 0{,}25) \\approx 1{,}9\\,\\text{kPa}$.",
    },
  },
  steps: [
    step("s1", "introduction", "Fluidos em movimento e a vazão", "Apresentar o fluido ideal e definir vazão.", [
      T("s1-t", "Hidrodinâmica", "title"),
      LIST("s1-h", [
        "incompressível: a densidade não muda",
        "sem viscosidade: sem atrito interno",
        "regime estacionário: em cada ponto, a velocidade não muda com o tempo",
      ], "check", "variable"),
      EQ("s1-q", "Q = \\dfrac{V}{\\Delta t} = A\\,v", "result", "xl"),
    ], [
      ["Na hidrostática, o fluido estava parado. Agora ele se move. Para começar, um modelo simples: o fluido ideal — incompressível, sem atrito interno e com escoamento estável, em que cada ponto do tubo vê sempre a mesma velocidade. A água em canos se comporta assim muito bem.", ["s1-t", "s1-h"]],
      ["A primeira grandeza é a vazão: o volume que passa por segundo. Em litros por segundo ou metros cúbicos por segundo. E ela se escreve como área vezes velocidade.", ["s1-q"]],
    ], {
      pads: [
        pad("s1-r1", "Por que $Q = A\\,v$?", "A forma $Q = Av$ é usada em todo o resto da aula.", {
          anchor: "s1-q",
          elements: [
            DIAG("s1-r1-f", [-0.4, 7.4], [-1.6, 1.8], [
              poly([[0, 1], [7, 1], [7, -1], [0, -1]], "data", "none"),
              poly([[3, 1], [5.6, 1], [5.6, -1], [3, -1]], "data", "data", "$V = A\\,v\\,\\Delta t$"),
              sg([3, -1.35], [5.6, -1.35], "gray", "both", "$v\\,\\Delta t$", false, "thin"),
              lbl([1.5, 0], "$A$", "data", "center", "md"),
              vc([0.4, 1.4], [2.4, 1.4], "red", "$v$"),
            ], "md", "em $\\Delta t$, passa pela seção um cilindro de comprimento $v\\,\\Delta t$"),
            DER("s1-r1-d", [
              ["V = A \\cdot (v\\,\\Delta t)", "none", "volume do cilindro"],
              ["Q = \\dfrac{V}{\\Delta t} = A\\,v", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Olhe uma seção do tubo, de área $A$. Em um intervalo $\\Delta t$, a água que estava até uma distância $v\\,\\Delta t$ atrás dela passa: um cilindro de área $A$ e comprimento $v\\,\\Delta t$.", ["s1-r1-f"]],
            ["O volume é $A\\,v\\,\\Delta t$; dividindo pelo tempo, a vazão é $A\\,v$.", ["s1-r1-d"]],
          ],
        }),
      ],
    }),

    step("s2", "concepts", "A equação da continuidade", "Mostrar que a vazão é a mesma em todas as seções.", [
      DIAG("s2-f", [-0.4, 7.8], [-1.6, 1.6], [
        poly(tubo(1.1, 0.55), "data", "highlight"),
        vc([0.6, 0], [1.8, 0], "variable", "$v_1$"),
        vc([4.9, 0], [7.3, 0], "red", "$v_2$"),
        lbl([1.6, -0.75], "$A_1$", "data", "center", "sm"),
        lbl([6.1, -0.32], "$A_2$", "data", "center", "sm"),
      ], "lg", "o que entra por $A_1$ sai por $A_2$"),
      EQ("s2-eq", "A_1\\,v_1 = A_2\\,v_2", "result", "xl"),
      NOTE("s2-n", "remember", "Consequência", "Onde o tubo afina, a água acelera: área 4 vezes menor, velocidade 4 vezes maior. É o polegar na mangueira e o rio que corre mais depressa nos trechos estreitos."),
    ], [
      ["Água é praticamente incompressível, e o tubo não acumula nem perde água. Então, a cada segundo, o volume que entra pela seção larga é o mesmo que sai pela estreita: a vazão é a mesma em todo o tubo.", ["s2-f"]],
      ["Essa é a equação da continuidade: $A_1v_1 = A_2v_2$.", ["s2-eq"]],
      ["Consequência direta: onde o tubo afina, a água acelera. É o que você faz com o polegar na mangueira, e é por isso que o rio corre mais rápido onde fica estreito.", ["s2-n"]],
    ], { newPage: true }),

    step("s3", "solution", "Itens (a) e (b): a mangueira e o polegar", "Calcular a velocidade com Q = Av e com a continuidade.", [
      DER("s3-d", [
        ["A_1 = \\dfrac{\\pi d^2}{4} = \\dfrac{3 \\cdot (2{,}0 \\times 10^{-2})^2}{4} = 3{,}0 \\times 10^{-4}\\,\\text{m}^2", "none", "", "data"],
        ["Q = 0{,}30\\,\\text{L/s} = 3{,}0 \\times 10^{-4}\\,\\text{m}^3/\\text{s}", "none", "$1\\,\\text{L} = 10^{-3}\\,\\text{m}^3$", "data"],
        ["v_1 = \\dfrac{Q}{A_1} = 1{,}0\\,\\text{m/s}", "implies", "item (a)", "intermediate"],
        ["d \\div 2 \\Rightarrow A \\div 4 \\Rightarrow v_2 = 4\\,v_1 = 4{,}0\\,\\text{m/s}", "implies", "item (b): mesma vazão", "intermediate"],
      ]),
      RES("s3-r", "Itens (a) e (b)", "v_1 = 1{,}0\\,\\text{m/s};\\quad v_2 = 4{,}0\\,\\text{m/s}"),
    ], [
      ["Item (a). Área da mangueira: $\\pi d^2/4$, com $d$ em metros: $3{,}0 \\times 10^{-4}$ metros quadrados. A vazão, em metros cúbicos por segundo: 0,30 litro é $3{,}0 \\times 10^{-4}$. Dividindo, 1,0 m/s.", ["s3-d"]],
      ["Item (b). O polegar reduz o diâmetro à metade. A área depende do quadrado do diâmetro: fica 4 vezes menor. A vazão não muda — a água que entra tem de sair —, então a velocidade fica 4 vezes maior: 4,0 m/s. Por isso o jato vai mais longe.", ["s3-r"]],
    ], { newPage: true }),

    step("s4", "concepts", "A equação de Bernoulli", "Enunciar Bernoulli como conservação de energia por volume.", [
      EQ("s4-eq", "p + \\tfrac{1}{2}\\rho v^2 + \\rho g h = \\text{constante}", "result", "xl"),
      TAB("s4-t", ["termo", "significado"], [
        ["$p$", "energia de pressão, por volume"],
        ["$\\tfrac12 \\rho v^2$", "energia cinética, por volume"],
        ["$\\rho g h$", "energia potencial, por volume"],
      ], "conservação da energia ao longo de uma linha de corrente"),
      NOTE("s4-n", "remember", "No tubo horizontal", "Mesma altura: onde a velocidade aumenta, a pressão diminui. Mais rápido, menos pressão."),
    ], [
      ["A equação de Bernoulli: pressão, mais $\\tfrac12\\rho v^2$, mais $\\rho g h$, é constante ao longo do escoamento.", ["s4-eq"]],
      ["Cada termo é uma energia por unidade de volume. A pressão é a energia que o resto do fluido entrega ao empurrar; meio $\\rho v^2$ é a cinética; $\\rho g h$ é a potencial. Bernoulli é a conservação da energia, escrita para fluidos.", ["s4-t"]],
      ["E a consequência que mais aparece em prova: num tubo horizontal, onde a água acelera, a pressão cai. Mais rápido, menos pressão.", ["s4-n"]],
    ], {
      newPage: true,
      questions: [
        ["É por isso que o avião voa?", "Em parte: o ar passa mais rápido sobre a asa e a pressão em cima fica menor. A explicação completa também envolve o ar ser desviado para baixo pela asa (3ª lei de Newton)."],
        ["Por que o vento forte arranca telhados?", "O ar rápido passa por cima, com pressão menor; dentro da casa o ar está parado, com pressão maior. A diferença empurra o telhado para cima."],
      ],
      pads: [
        pad("s4-r1", "De onde vem Bernoulli?", "A equação é apresentada como conservação de energia; o rascunho mostra o trabalho da pressão.", {
          anchor: "s4-eq",
          elements: [
            T("s4-r1-q", "Queremos mostrar: o trabalho das forças de pressão sobre um volume $V$ de fluido é $(p_1 - p_2)\\,V$, e ele vira energia cinética e potencial."),
            DER("s4-r1-d", [
              ["W_{\\text{pressão}} = p_1 A_1 \\Delta x_1 - p_2 A_2 \\Delta x_2 = (p_1 - p_2)\\,V", "none", "força × deslocamento; $A\\Delta x = V$ nos dois lados"],
              ["(p_1 - p_2)\\,V = \\tfrac12 \\rho V (v_2^2 - v_1^2) + \\rho V g (h_2 - h_1)", "none", "teorema da energia: $m = \\rho V$"],
              ["p_1 + \\tfrac12\\rho v_1^2 + \\rho g h_1 = p_2 + \\tfrac12\\rho v_2^2 + \\rho g h_2", "therefore", "dividi por $V$ e separei os índices", "result"],
            ]),
          ],
          say: [
            ["Acompanhe uma porção de água atravessando o tubo. Atrás dela, o fluido empurra com pressão $p_1$; na frente, resiste com $p_2$.", ["s4-r1-q"]],
            ["O trabalho da força de trás é $p_1A_1$ vezes o deslocamento; o da frente, negativo. Como a mesma porção de volume $V$ entra e sai, o trabalho total é $(p_1 - p_2)V$. Pelo teorema da energia, ele vira variação de energia cinética e potencial. Dividindo por $V$ e separando o que é do ponto 1 e do ponto 2, aparece Bernoulli.", ["s4-r1-d"]],
          ],
        }),
      ],
    }),

    step("s5", "solution", "Item (c): o tubo de Venturi", "Calcular a diferença de pressão e o desnível dos manômetros.", [
      ROWW("s5-row", [
        [1, [
          DIAG("s5-f", [-0.4, 7.8], [-1.4, 4.4], [
            poly(tubo(1.0, 0.5), "data", "highlight"),
            poly([[1.3, 1.0], [1.3, 3.8], [1.7, 3.8], [1.7, 1.0]], "gray", "none"),
            poly([[5.7, 0.5], [5.7, 3.8], [6.1, 3.8], [6.1, 0.5]], "gray", "none"),
            poly([[1.3, 1.0], [1.3, 3.4], [1.7, 3.4], [1.7, 1.0]], "data", "data"),
            poly([[5.7, 0.5], [5.7, 1.9], [6.1, 1.9], [6.1, 0.5]], "data", "data"),
            sg([6.5, 3.4], [6.5, 1.9], "intermediate", "both", "$\\Delta h$", false, "thin"),
            sg([1.7, 3.4], [6.5, 3.4], "gray", "none", "", true, "thin"),
            lbl([1.5, -0.6], "1", "ink", "center", "sm"),
            lbl([5.9, -0.9], "2", "ink", "center", "sm"),
          ], "md", "a coluna sobre o trecho estreito é mais baixa"),
        ]],
        [1.3, [
          DER("s5-d", [
            ["p_1 - p_2 = \\tfrac12 \\rho (v_2^2 - v_1^2)", "none", "Bernoulli, mesma altura"],
            ["= \\tfrac12 \\cdot 1\\,000 \\cdot (4^2 - 1^2) = 7\\,500\\,\\text{Pa}", "implies", "", "data"],
            ["\\Delta h = \\dfrac{\\Delta p}{\\rho g} = \\dfrac{7\\,500}{10\\,000} = 0{,}75\\,\\text{m}", "implies", "Stevin nos manômetros", "intermediate"],
          ]),
          RES("s5-r", "Item (c)", "\\Delta p = 7{,}5\\,\\text{kPa};\\quad \\Delta h = 75\\,\\text{cm}"),
        ]],
      ]),
    ], [
      ["Item (c). No tubo horizontal, Bernoulli fica só com pressão e velocidade: $p_1 - p_2 = \\tfrac12\\rho(v_2^2 - v_1^2)$. Com 1 e 4 m/s: meio vezes mil vezes 15, 7 500 pascals.", ["s5-f", "s5-d"]],
      ["Os manômetros medem a pressão pela altura da coluna d'água — é o teorema de Stevin. Desnível: 7 500 sobre $\\rho g$, 0,75 m. A coluna sobre o trecho estreito fica 75 cm mais baixa. Medindo esse desnível, o tubo de Venturi mede a vazão: é um medidor de vazão sem partes móveis.", ["s5-r"]],
    ], { newPage: true }),

    step("s6", "solution", "Item (d): o teorema de Torricelli", "Deduzir a velocidade de saída por um orifício.", [
      ROWW("s6-row", [
        [1, [
          DIAG("s6-f", [-0.4, 6.4], [-0.6, 5.6], [
            poly([[0, 0], [0, 5], [3, 5], [3, 0]], "gray", "none"),
            poly([[0, 0], [0, 4.6], [3, 4.6], [3, 0]], "data", "highlight"),
            { kind: "curve", points: [[3, 0.6], [4.0, 0.5], [4.9, 0.1]], ink: "data", dashed: false, arrow: "end", smooth: true, label: "" },
            sg([-0.25, 4.6], [-0.25, 0.6], "intermediate", "both", "$h = 5\\,\\text{m}$", false, "thin"),
            vc([3.05, 0.6], [4.1, 0.6], "red", "$v$"),
          ], "sm", "nível largo, quase parado; saída a $h$ abaixo"),
        ]],
        [1.4, [
          DER("s6-d", [
            ["p_{\\text{atm}} + 0 + \\rho g h = p_{\\text{atm}} + \\tfrac12\\rho v^2 + 0", "none", "topo (quase parado) e saída: ambos ao ar"],
            ["v = \\sqrt{2 g h} = \\sqrt{2 \\cdot 10 \\cdot 5} = 10\\,\\text{m/s}", "implies", "", "intermediate"],
          ]),
          RES("s6-r", "Item (d)", "v = \\sqrt{2gh} = 10\\,\\text{m/s}"),
          NOTE("s6-n", "info", "Curioso", "É a mesma velocidade de uma pedra caindo de 5 m. A água \"cai\" pela altura da coluna."),
        ]],
      ]),
    ], [
      ["Item (d). Bernoulli entre a superfície da caixa e a saída. Os dois pontos estão ao ar livre: a pressão é a atmosférica nos dois, e se cancela. A caixa é larga: o nível desce devagarinho, velocidade praticamente zero lá em cima. Sobra: $\\rho g h = \\tfrac12\\rho v^2$.", ["s6-f", "s6-d"]],
      ["Então $v = \\sqrt{2gh}$: 10 m/s. Repare que é a velocidade de uma pedra que cai 5 metros — é o teorema de Torricelli, de 1643.", ["s6-r", "s6-n"]],
    ], {
      questions: [["E a garrafa furada em três alturas?", "O furo mais baixo tem mais coluna acima: $v = \\sqrt{2gh}$ maior. A velocidade só depende da altura da coluna sobre o furo."]],
    }),

    step("s7", "verification", "Conferindo e resumindo", "Verificar unidades e consistência e resumir as leis.", [
      DER("s7-d", [
        ["[\\tfrac12 \\rho v^2] = \\dfrac{\\text{kg}}{\\text{m}^3}\\cdot\\dfrac{\\text{m}^2}{\\text{s}^2} = \\dfrac{\\text{N}}{\\text{m}^2} = \\text{Pa} \\;\\checkmark", "none", "mesma unidade da pressão"],
        ["\\text{(c) e (d): } \\tfrac12\\rho v^2 \\text{ com } v = 10 \\Rightarrow 50\\,\\text{kPa} = \\rho g \\cdot 5\\,\\text{m} \\;\\checkmark", "none", "coluna de 5 m vira velocidade"],
        ["Q = A_2 v_2 = 0{,}75 \\times 10^{-4} \\cdot 4{,}0 = 3{,}0 \\times 10^{-4}\\,\\text{m}^3/\\text{s} \\;\\checkmark", "none", "a vazão no polegar é a mesma", "result"],
      ]),
      LIST("s7-sum", [
        "vazão: $Q = V/\\Delta t = A\\,v$",
        "continuidade: $A_1 v_1 = A_2 v_2$ — afinou, acelerou",
        "Bernoulli: $p + \\tfrac12\\rho v^2 + \\rho g h$ constante — mais rápido, menos pressão",
        "Torricelli: $v = \\sqrt{2gh}$",
      ], "check", "variable"),
    ], [
      ["Conferências. As unidades: $\\tfrac12\\rho v^2$ dá pascal, como a pressão — Bernoulli soma coisas da mesma espécie. A coluna de 5 m vale 50 kPa, exatamente a energia cinética por volume de um jato a 10 m/s. E no polegar, área de $0{,}75 \\times 10^{-4}$ a 4 m/s: a mesma vazão de antes.", ["s7-d"]],
      ["Resumo: vazão é área vezes velocidade; ela se conserva ao longo do tubo; Bernoulli é a energia por volume — mais rápido, menos pressão; e Torricelli dá a velocidade de saída de um reservatório.", ["s7-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "flow",
    title: "O tubo de Venturi da aula",
    goal: "Ver a continuidade (partículas mais rápidas no estreito) e Bernoulli (coluna mais baixa onde a água corre mais).",
    params: [{ key: "Q", value: 0.3 }, { key: "d1", value: 2 }, { key: "d2", value: 1 }],
    experiments: [
      { id: "e1", title: "Itens (b) e (c)", instruction: "Vazão 0,30 L/s; tubo de 2,0 cm com estrangulamento de 1,0 cm.", params: [{ key: "Q", value: 0.3 }, { key: "d1", value: 2 }, { key: "d2", value: 1 }], question: "Quantas vezes a água é mais rápida no estreito? Qual o desnível dos manômetros?", answer: "4 vezes (área ÷4). Com π exato, v₁ ≈ 0,95 e v₂ ≈ 3,8 m/s, Δh ≈ 68 cm; com π ≈ 3, como na aula, 1,0 e 4,0 m/s e 75 cm." },
      { id: "e2", title: "Sem estrangulamento", instruction: "Os dois trechos com 2,0 cm.", params: [{ key: "Q", value: 0.3 }, { key: "d1", value: 2 }, { key: "d2", value: 2 }], question: "E agora, há desnível?", answer: "Não: mesma área, mesma velocidade, mesma pressão (num fluido ideal)." },
      { id: "e3", title: "Dobrando a vazão", instruction: "Vazão 0,60 L/s, mesmo tubo de 2,0 e 1,0 cm.", params: [{ key: "Q", value: 0.6 }, { key: "d1", value: 2 }, { key: "d2", value: 1 }], question: "O desnível dobra?", answer: "Quadruplica: as velocidades dobram e Δp depende de v². É assim que o Venturi mede vazões." },
      { id: "e4", title: "O polegar apertado demais", instruction: "Estrangulamento de 0,5 cm.", params: [{ key: "Q", value: 0.3 }, { key: "d1", value: 2 }, { key: "d2", value: 0.5 }], question: "O que acontece com a pressão no estreito?", answer: "A água chega a ≈ 15 m/s e a pressão cai abaixo da atmosférica: a coluna esvazia — sucção. É o princípio dos pulverizadores e das trompas d'água." },
    ],
    studentQuestions: [{ question: "Se a pressão diminui no estreito, por que o tubo não amassa?", answer: "Diminui em relação ao trecho largo, mas na maioria dos casos continua maior que a atmosférica. Só com estrangulamentos fortes ela fica abaixo — e aí o tubo \"puxa\" ar ou líquido por um furo lateral." }],
  },
};
