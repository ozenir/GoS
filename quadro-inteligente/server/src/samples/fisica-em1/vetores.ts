/**
 * Física · 1º ano EM — Vetores: soma, decomposição e composição de movimentos.
 * Grandezas escalares e vetoriais, regra do polígono e do paralelogramo,
 * componentes, travessia de um rio.
 * BNCC: EM13CNT204 (movimentos) e EM13CNT301 (representações).
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, lbl, LIST, NOTE, pad, RES, sg, step, T, TAB, vc } from "../kit.ts";

export const F1_VETORES: LessonContentInput = {
  plan: {
    title: "Vetores: soma, decomposição e travessia de um rio",
    statement:
      "Um barco atravessa um rio de margens paralelas e largura $120\\,\\text{m}$. Em relação à água, sua velocidade tem módulo $5{,}0\\,\\text{m/s}$ e aponta perpendicularmente às margens; a correnteza tem velocidade $3{,}0\\,\\text{m/s}$, paralela às margens. (a) Qual o módulo da velocidade do barco em relação à margem? (b) Quanto tempo dura a travessia? (c) Quanto o barco é arrastado rio abaixo? (d) Para chegar exatamente ao ponto em frente, como o barqueiro deve apontar o barco e quanto tempo leva?",
    subject: "Física",
    topic: "Cinemática vetorial — vetores e composição de movimentos",
    subtopics: ["Grandezas escalares e vetoriais", "Regra do polígono e do paralelogramo", "Decomposição em componentes", "Velocidade relativa", "Independência dos movimentos"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Representar grandezas vetoriais, somá-las graficamente e por componentes e usar a composição de velocidades para analisar travessias e movimentos relativos (BNCC EM13CNT204).",
    prerequisites: ["Aula 2: movimento uniforme", "Teorema de Pitágoras", "Seno e cosseno no triângulo retângulo"],
    finalAnswer: "(a) $\\sqrt{34} \\approx 5{,}8\\,\\text{m/s}$; (b) $24\\,\\text{s}$; (c) $72\\,\\text{m}$; (d) apontar rio acima, a $37^\\circ$ da perpendicular ($\\sin\\theta = 3/5$); a travessia leva $30\\,\\text{s}$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Somar os módulos: $5 + 3 = 8\\,\\text{m/s}$.",
        why: "Trata velocidades como números, ignorando direções.",
        correction: "Só se somam módulos quando os vetores têm a mesma direção e sentido. Perpendiculares: $\\sqrt{5^2 + 3^2}$.",
        stepId: "s4",
      },
      {
        mistake: "Achar que a correnteza aumenta o tempo de travessia.",
        why: "Pensa que o barco \"anda mais\" porque a trajetória é inclinada.",
        correction: "O tempo depende só da componente perpendicular às margens: $120/5 = 24\\,\\text{s}$, com ou sem correnteza.",
        stepId: "s5",
      },
      {
        mistake: "Para chegar em frente, apontar o barco $3\\,\\text{m/s}$ \"para cima\" e manter $5\\,\\text{m/s}$ para a frente.",
        why: "Esquece que o motor dá $5\\,\\text{m/s}$ no total.",
        correction: "A velocidade em relação à água (5) é a hipotenusa; a correnteza (3) e a velocidade útil (4) são os catetos.",
        stepId: "s6",
      },
    ],
    siblingProblem: {
      statement:
        "Um avião voa com velocidade de $400\\,\\text{km/h}$ em relação ao ar, apontando para o norte, e o vento sopra a $300\\,\\text{km/h}$ para o leste. Qual o módulo da velocidade em relação ao solo? E se o piloto quiser voar exatamente para o norte, com que velocidade avança?",
      data: ["$v_{\\text{ar}} = 400\\,\\text{km/h}$", "$v_{\\text{vento}} = 300\\,\\text{km/h}$"],
      hint: "Mesmo triângulo 3-4-5 da aula, agora com 300 e 400.",
      answer: "Apontando para o norte: $\\sqrt{400^2 + 300^2} = 500\\,\\text{km/h}$. Para seguir exatamente para o norte, 400 é a hipotenusa: $\\sqrt{400^2 - 300^2} \\approx 265\\,\\text{km/h}$.",
    },
  },
  steps: [
    step("s1", "introduction", "A travessia do rio", "Apresentar a situação e a diferença entre grandezas escalares e vetoriais.", [
      T("s1-t", "Vetores", "title"),
      DIAG("s1-fig", [-1, 13], [-1.4, 8], [
        sg([-0.5, 0], [12.5, 0], "ink", "none", "", false, "bold"), sg([-0.5, 6], [12.5, 6], "ink", "none", "", false, "bold"),
        lbl([12.6, 0], "margem", "ink", "right", "sm"), lbl([12.6, 6], "margem", "ink", "right", "sm"),
        { kind: "body", shape: "block", at: [2, 0.6], size: 0.7, ink: "data", label: "barco" },
        vc([2, 1.1], [2, 4.4], "data", "$5\\,\\text{m/s}$"),
        vc([7, 3], [9.4, 3], "variable", "correnteza $3\\,\\text{m/s}$"),
        sg([0.6, 0], [0.6, 6], "gray", "both", "$120\\,\\text{m}$", true),
      ], "lg", "o barco aponta para a outra margem; a água o arrasta"),
      TAB("s1-tab", ["Escalar", "Vetorial"], [["massa, tempo, temperatura, energia", "deslocamento, velocidade, aceleração, força"], ["basta o número e a unidade", "precisa de módulo, direção e sentido"]], "duas espécies de grandeza"),
    ], [
      ["Hoje: vetores. Começo com um barco atravessando um rio.", ["s1-t"]],
      ["O barco aponta para a outra margem a 5 metros por segundo em relação à água; mas a água também se move, a 3 metros por segundo, rio abaixo. Para onde o barco vai de verdade? Com que velocidade? A resposta exige somar velocidades — e velocidades não se somam como números.", ["s1-fig"]],
      ["Algumas grandezas ficam completas com um número e uma unidade: massa, tempo, energia. Outras precisam também de direção e sentido: deslocamento, velocidade, força. Essas são vetoriais, e as representamos por setas.", ["s1-tab"]],
    ]),
    step("s2", "concepts", "Somando vetores", "Somar vetores pelas regras do polígono e do paralelogramo.", [
      NOTE("s2-def", "definition", "Vetor", "Seta com módulo (tamanho), direção (a reta) e sentido (para onde aponta). Notação: $\\vec v$; módulo: $|\\vec v|$ ou $v$."),
      DIAG("s2-fig", [-0.5, 12], [-0.6, 4.6], [
        vc([0, 0], [4, 0], "data", "$\\vec A$"), vc([4, 0], [5.5, 3], "variable", "$\\vec B$"), vc([0, 0], [5.5, 3], "result", "$\\vec R$"),
        lbl([2.6, -0.5], "polígono: ponta com cauda", "gray", "below", "sm"),
        vc([7, 0], [11, 0], "data", ""), vc([7, 0], [8.5, 3], "variable", ""),
        sg([11, 0], [12.5, 3], "gray", "none", "", true), sg([8.5, 3], [12.5, 3], "gray", "none", "", true),
        vc([7, 0], [12.5, 3], "result", ""),
        lbl([9.6, -0.5], "paralelogramo", "gray", "below", "sm"),
      ], "lg", "duas regras, a mesma resultante"),
      TAB("s2-tab", ["Ângulo entre A e B", "Resultante", "Exemplo (A = 5, B = 3)"], [["$0^\\circ$ (mesmo sentido)", "$A + B$", "$8$"], ["$180^\\circ$ (opostos)", "$|A - B|$", "$2$"], ["$90^\\circ$ (perpendiculares)", "$\\sqrt{A^2 + B^2}$", "$\\sqrt{34} \\approx 5{,}8$"]], "casos que mais caem", 2),
    ], [
      ["Um vetor é uma seta: o tamanho é o módulo, a reta é a direção, a ponta indica o sentido.", ["s2-def"]],
      ["Para somar, coloco a cauda do segundo vetor na ponta do primeiro; a resultante vai da cauda do primeiro à ponta do último. É a regra do polígono. Ou desenho os dois saindo do mesmo ponto e completo o paralelogramo: a diagonal é a resultante. Dá a mesma seta.", ["s2-fig"]],
      ["Três casos resolvem quase tudo. Mesmo sentido: soma os módulos. Opostos: subtrai. Perpendiculares: Pitágoras. Com 5 e 3, a soma pode dar qualquer valor de 2 a 8 — depende do ângulo.", ["s2-tab"]],
    ], {
      questions: [["Qual o valor mínimo e máximo da soma de dois vetores?", "Entre $|A - B|$ (opostos) e $A + B$ (mesmo sentido). Com 5 e 3, entre 2 e 8."]],
    }),
    step("s3", "development", "Decompondo um vetor", "Escrever um vetor por suas componentes e somar componente a componente.", [
      DIAG("s3-fig", [-0.6, 6], [-0.6, 4.4], [
        { kind: "axes", origin: [0, 0], xLength: 5.6, yLength: 4, xLabel: "$x$", yLabel: "$y$", ink: "ink" },
        vc([0, 0], [4.4, 3], "data", "$\\vec A$"),
        sg([4.4, 0], [4.4, 3], "intermediate", "none", "$A_y$", true), sg([0, 3], [4.4, 3], "gray", "none", "", true),
        sg([0, -0.25], [4.4, -0.25], "intermediate", "none", "$A_x$"),
        { kind: "angle", vertex: [0, 0], from: [4, 0], to: [4.4, 3], radius: 1, label: "$\\theta$", ink: "variable", arrow: false, right: false },
      ], "md", "componentes: as sombras do vetor nos eixos"),
      EQ("s3-eq", "A_x = A\\cos\\theta \\qquad A_y = A\\sin\\theta \\qquad A = \\sqrt{A_x^2 + A_y^2}", "ink", "lg"),
      NOTE("s3-n", "tip", "Somar por componentes", "$R_x = A_x + B_x$ e $R_y = A_y + B_y$. Depois, $R = \\sqrt{R_x^2 + R_y^2}$. Funciona para qualquer número de vetores e qualquer ângulo."),
    ], [
      ["Todo vetor no plano pode ser trocado por dois perpendiculares: um ao longo do eixo $x$, outro ao longo do $y$. São as componentes — como as sombras do vetor projetadas nos eixos.", ["s3-fig"]],
      ["No triângulo retângulo formado, o vetor é a hipotenusa: a componente ao lado do ângulo é $A\\cos\\theta$, a oposta é $A\\sin\\theta$. E o módulo volta pelo Pitágoras.", ["s3-eq"]],
      ["Somar por componentes é o método universal: soma os $x$ entre si, os $y$ entre si, e só no fim calcula o módulo.", ["s3-n"]],
    ], {
      pads: [
        pad("s3-r1", "Por que a componente ao lado do ângulo é A cos θ?", "Definição de seno e cosseno aplicada ao vetor.", {
          anchor: "s3-eq",
          elements: [
            T("s3-r1-q", "Queremos mostrar: no triângulo retângulo de hipotenusa $A$, o cateto adjacente a $\\theta$ vale $A\\cos\\theta$."),
            DER("s3-r1-d", [
              ["\\cos\\theta = \\dfrac{\\text{cateto adjacente}}{\\text{hipotenusa}} = \\dfrac{A_x}{A}", "none", "definição"],
              ["A_x = A\\cos\\theta", "implies", "multipliquei por $A$", "result"],
              ["\\sin\\theta = \\dfrac{A_y}{A} \\Rightarrow A_y = A\\sin\\theta", "none", "o mesmo para o oposto", "result"],
            ]),
            T("s3-r1-c", "Conferindo: $A = 5$, $\\theta = 37^\\circ$ ($\\cos = 0{,}8$; $\\sin = 0{,}6$) dá $A_x = 4$ e $A_y = 3$ — e $4^2 + 3^2 = 5^2$ ✓", "note", "intermediate"),
          ],
          say: [
            ["As fórmulas das componentes não são novidade: são as definições de seno e cosseno.", ["s3-r1-q"]],
            ["O cosseno é o cateto adjacente sobre a hipotenusa. Aqui, a hipotenusa é o próprio vetor e o cateto adjacente é a componente $x$. Multiplicando, sai $A\\cos\\theta$. O seno dá a componente $y$.", ["s3-r1-d"]],
            ["Com o triângulo 3-4-5: hipotenusa 5, ângulo de 37 graus, componentes 4 e 3. O Pitágoras fecha.", ["s3-r1-c"]],
          ],
        }),
      ],
    }),
    step("s4", "solution", "Item (a): a velocidade resultante", "Somar a velocidade do barco e a da correnteza.", [
      T("s4-s", "(a) Velocidade em relação à margem", "subtitle"),
      EQ("s4-eq", "\\vec v_{\\text{margem}} = \\vec v_{\\text{barco/água}} + \\vec v_{\\text{água/margem}}", "ink", "md"),
      DER("s4-d", [
        ["v = \\sqrt{5{,}0^2 + 3{,}0^2} = \\sqrt{34}", "none", "vetores perpendiculares"],
        ["v \\approx 5{,}8\\,\\text{m/s}", "implies", "", "intermediate"],
      ]),
      RES("s4-r", "Item (a)", "v \\approx 5{,}8\\,\\text{m/s}"),
    ], [
      ["Item (a). A velocidade do barco em relação à margem é a soma vetorial da velocidade em relação à água com a velocidade da água em relação à margem.", ["s4-s", "s4-eq"]],
      ["As duas são perpendiculares: Pitágoras. Raiz de 25 mais 9, raiz de 34: cerca de $5{,}8$ metros por segundo. Não é 8, que seria a soma de números.", ["s4-d"]],
      ["O barco anda a $5{,}8$ m/s, numa trajetória inclinada rio abaixo.", ["s4-r"]],
    ], { newPage: true }),
    step("s5", "solution", "Itens (b) e (c): tempo e arraste", "Usar a independência dos movimentos.", [
      T("s5-s", "(b) e (c): cada direção por si", "subtitle"),
      DER("s5-d", [
        ["\\perp \\text{margens: } t = \\dfrac{120}{5{,}0} = 24\\,\\text{s}", "none", "só a componente que atravessa", "intermediate"],
        ["\\parallel \\text{margens: } x = 3{,}0 \\times 24 = 72\\,\\text{m}", "none", "a correnteza arrasta durante a travessia", "intermediate"],
      ]),
      RES("s5-r", "Itens (b) e (c)", "t = 24\\,\\text{s};\\quad x = 72\\,\\text{m rio abaixo}"),
    ], [
      ["Agora o truque de Galileu: movimentos perpendiculares são independentes. O que faz o barco atravessar é só a componente perpendicular às margens, 5 m/s. Então a travessia leva 120 dividido por 5: 24 segundos — com ou sem correnteza.", ["s5-s", "s5-d"]],
      ["Durante esses 24 segundos, a correnteza arrasta o barco a 3 m/s: 72 metros rio abaixo.", ["s5-r"]],
    ], {
      pads: [
        pad("s5-r1", "Por que a correnteza não muda o tempo de travessia?", "Independência dos movimentos perpendiculares.", {
          anchor: "s5-d",
          elements: [
            T("s5-r1-q", "Queremos mostrar: o tempo para atravessar só depende da componente da velocidade perpendicular às margens."),
            DER("s5-r1-d", [
              ["y(t) = 5{,}0\\,t \\quad (\\text{atravessando})", "none", "a correnteza é paralela: não tem componente $y$"],
              ["x(t) = 3{,}0\\,t \\quad (\\text{arrastado})", "none", ""],
              ["y = 120 \\Rightarrow t = 24\\,\\text{s} \\text{ — não aparece o 3,0}", "therefore", "", "result"],
            ]),
          ],
          say: [
            ["Parece estranho: o caminho inclinado é mais longo, mas o tempo é o mesmo.", ["s5-r1-q"]],
            ["Escrevo a posição em cada eixo. A correnteza é paralela às margens: não empurra o barco nem para perto nem para longe da outra margem. Na direção $y$, só conta o 5. A travessia acaba quando $y = 120$, e o 3 nem aparece na conta. O caminho é mais longo, mas a velocidade também é maior: as duas coisas se compensam.", ["s5-r1-d"]],
          ],
        }),
      ],
    }),
    step("s6", "solution", "Item (d): chegar em frente", "Compor velocidades para obter uma resultante perpendicular às margens.", [
      T("s6-s", "(d) Chegar exatamente em frente", "subtitle"),
      DIAG("s6-fig", [-3.6, 3.6], [-0.4, 5.6], [
        vc([0, 0], [-3, 4], "data", "$5$ (barco/água)"), vc([-3, 4], [0, 4], "variable", "$3$"), vc([0, 0], [0, 4], "result", "$4$"),
        { kind: "angle", vertex: [0, 0], from: [0, 4], to: [-3, 4], radius: 1.2, label: "$\\theta$", ink: "gray", arrow: false, right: false },
      ], "sm", "a resultante deve ser perpendicular às margens"),
      DER("s6-d", [
        ["v_{\\text{útil}} = \\sqrt{5{,}0^2 - 3{,}0^2} = 4{,}0\\,\\text{m/s}", "none", "5 é a hipotenusa agora"],
        ["\\sin\\theta = \\dfrac{3}{5} \\Rightarrow \\theta \\approx 37^\\circ \\text{ rio acima}", "none", "", "intermediate"],
        ["t = \\dfrac{120}{4{,}0} = 30\\,\\text{s}", "implies", "", "intermediate"],
      ]),
      RES("s6-r", "Item (d)", "\\theta \\approx 37^\\circ \\text{ rio acima};\\; t = 30\\,\\text{s}"),
    ], [
      ["Para chegar em frente, a velocidade em relação à margem tem de ser perpendicular às margens. O barqueiro aponta um pouco rio acima, para que a componente contra a correnteza cancele os 3 m/s.", ["s6-s", "s6-fig"]],
      ["Agora os 5 m/s do barco são a hipotenusa; um cateto é 3, o outro é 4. O ângulo com a perpendicular tem seno $3/5$: cerca de 37 graus. E a travessia, a 4 m/s, leva 30 segundos — mais que antes, porque parte do esforço é gasta contra a correnteza.", ["s6-d"]],
      ["Aponta 37 graus rio acima e leva 30 segundos.", ["s6-r"]],
    ], { newPage: true }),
    step("s7", "verification", "Conferindo e resumindo", "Conferir por componentes e reunir as regras.", [
      DER("s7-d", [
        ["\\text{componentes do barco: } (-5\\sin 37^\\circ;\\; 5\\cos 37^\\circ) = (-3;\\; 4)", "none", ""],
        ["+\\;\\text{correnteza } (3;\\; 0) = (0;\\; 4) \\;\\checkmark", "none", "resultante só atravessa", "intermediate"],
      ]),
      LIST("s7-sum", ["vetor: módulo, direção e sentido", "soma: polígono ou paralelogramo; perpendiculares → Pitágoras", "componentes: $A\\cos\\theta$ e $A\\sin\\theta$; soma eixo por eixo", "movimentos perpendiculares são independentes", "$\\vec v_{\\text{margem}} = \\vec v_{\\text{barco/água}} + \\vec v_{\\text{água}}$"], "check", "variable"),
    ], [
      ["Conferindo o item (d) por componentes: o barco tem $-3$ no eixo da correnteza e 4 atravessando; a correnteza soma 3 e zero. Resultado: zero e 4. A resultante é perpendicular às margens.", ["s7-d"]],
      ["Resumo: vetor tem módulo, direção e sentido; soma-se ponta com cauda; perpendiculares, Pitágoras; componentes, seno e cosseno; e movimentos perpendiculares não interferem um no outro.", ["s7-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "vectors",
    title: "A travessia em vetores",
    goal: "Somar as velocidades do barco e da correnteza e ver a resultante.",
    params: [{ key: "a", value: 5 }, { key: "angA", value: 90 }, { key: "b", value: 3 }, { key: "angB", value: 0 }, { key: "op", value: 0 }],
    experiments: [
      { id: "e1", title: "O barco apontando em frente", instruction: "A = barco (5, a 90°), B = correnteza (3, a 0°).", params: [{ key: "a", value: 5 }, { key: "angA", value: 90 }, { key: "b", value: 3 }, { key: "angB", value: 0 }, { key: "op", value: 0 }], question: "Qual o módulo da resultante? Para onde ela aponta?", answer: "√34 ≈ 5,8 m/s, inclinada rio abaixo (cerca de 59° com a margem)." },
      { id: "e2", title: "Apontando rio acima", instruction: "Gire A para 125° (37° rio acima da perpendicular).", params: [{ key: "a", value: 5 }, { key: "angA", value: 125 }, { key: "b", value: 3 }, { key: "angB", value: 0 }, { key: "op", value: 0 }], question: "A resultante fica perpendicular às margens? Quanto vale?", answer: "Quase: Rx ≈ 0,1 e Ry ≈ 4,1. Com exatamente 126,9° (37° da perpendicular), Rx = 0 e R = 4 m/s." },
      { id: "e3", title: "Mesmo sentido e opostos", instruction: "Coloque A = 5 e B = 3 ambos a 0°; depois B a 180°.", params: [{ key: "a", value: 5 }, { key: "angA", value: 0 }, { key: "b", value: 3 }, { key: "angB", value: 0 }, { key: "op", value: 0 }], question: "Quanto vale a resultante em cada caso?", answer: "Mesmo sentido: 8 (barco descendo o rio a favor da correnteza). Opostos: 2 (subindo contra ela)." },
      { id: "e4", title: "Diferença de vetores", instruction: "A = 5 a 0°, B = 3 a 90°, operação A − B.", params: [{ key: "a", value: 5 }, { key: "angA", value: 0 }, { key: "b", value: 3 }, { key: "angB", value: 90 }, { key: "op", value: 1 }], question: "Como fica A − B?", answer: "É A somado ao oposto de B: componentes (5; −3), módulo √34 ≈ 5,8. Diferença de vetores é soma com o vetor invertido." },
    ],
    studentQuestions: [{ question: "Por que o simulador leva B até a ponta de A?", answer: "É a regra do polígono: a soma vai da cauda do primeiro à ponta do último." }],
  },
};
