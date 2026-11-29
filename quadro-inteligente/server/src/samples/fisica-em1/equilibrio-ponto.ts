/**
 * Física · 1º ano EM — Estática: equilíbrio do ponto material.
 * Condição de equilíbrio, decomposição das trações, triângulo de forças,
 * fios quase horizontais.
 * BNCC: EM13CNT204 e EM13CNT301.
 */
import type { LessonContentInput } from "@qi/shared";
import { DER, DIAG, EQ, LIST, NOTE, pad, pt, RES, sg, step, T, vc } from "../kit.ts";

export const F1_EQUILIBRIO_PONTO: LessonContentInput = {
  plan: {
    title: "Equilíbrio do ponto material: trações em fios",
    statement:
      "Um semáforo de peso $200\\,\\text{N}$ está pendurado num nó sustentado por dois cabos presos a postes. O cabo 1 faz $30^\\circ$ com a horizontal e o cabo 2 faz $60^\\circ$. (a) Quais as trações nos cabos? (b) E se os dois cabos fizessem $30^\\circ$ com a horizontal? (c) Por que um cabo (ou um varal) muito esticado arrebenta com facilidade? Use $\\sin 30^\\circ = \\cos 60^\\circ = 0{,}50$ e $\\cos 30^\\circ = \\sin 60^\\circ \\approx 0{,}87$.",
    subject: "Física",
    topic: "Estática — equilíbrio do ponto material",
    subtopics: ["Condição de equilíbrio", "Decomposição de forças", "Trações em fios", "Triângulo de forças", "Fios quase horizontais"],
    level: "Ensino Médio — 1º ano",
    learningObjective:
      "Aplicar a condição de equilíbrio $\\sum \\vec F = \\vec 0$ a um ponto, decompondo as forças em eixos, e explicar por que trações crescem muito quando os fios ficam quase horizontais (BNCC EM13CNT204).",
    prerequisites: ["Aula 7: leis de Newton", "Aula de vetores: decomposição", "Seno e cosseno"],
    finalAnswer: "(a) $T_1 = 100\\,\\text{N}$ e $T_2 \\approx 173\\,\\text{N}$; (b) $200\\,\\text{N}$ em cada cabo; (c) $T = P/(2\\sin\\theta)$ cresce sem limite quando $\\theta \\to 0$.",
    estimatedMinutes: 30,
    commonMistakes: [
      {
        mistake: "Achar que cada cabo sustenta metade do peso (100 N).",
        why: "Só vale com cabos verticais.",
        correction: "Cabos inclinados sustentam só com a componente vertical, e ainda puxam um contra o outro na horizontal. Cada tração depende dos ângulos.",
        stepId: "s4",
      },
      {
        mistake: "Trocar seno e cosseno ao decompor.",
        why: "Decora \"x é cosseno\" sem olhar de qual eixo o ângulo é medido.",
        correction: "Com o ângulo medido a partir da horizontal, a componente horizontal é $T\\cos\\theta$ e a vertical $T\\sin\\theta$.",
        stepId: "s3",
      },
      {
        mistake: "Pensar que o cabo menos inclinado é o mais tracionado.",
        why: "Intuição de que o cabo \"mais deitado\" sofre mais.",
        correction: "No nó do semáforo, o cabo mais próximo da vertical (60°) carrega mais: $T_2 \\approx 173\\,\\text{N} > T_1 = 100\\,\\text{N}$.",
        stepId: "s4",
      },
    ],
    siblingProblem: {
      statement:
        "Um quadro de $40\\,\\text{N}$ é pendurado num prego por um fio cujos dois ramos fazem, cada um, $45^\\circ$ com a horizontal. Qual a tração em cada ramo? E se cada ramo fizesse $15^\\circ$ ($\\sin 15^\\circ \\approx 0{,}26$)?",
      data: ["$P = 40\\,\\text{N}$", "$\\sin 45^\\circ \\approx 0{,}71$"],
      hint: "Simetria: $2T\\sin\\theta = P$.",
      answer: "$45^\\circ$: $T = 40/(2 \\cdot 0{,}71) \\approx 28\\,\\text{N}$. $15^\\circ$: $T \\approx 40/0{,}52 \\approx 77\\,\\text{N}$ — quase o dobro do peso.",
    },
  },
  steps: [
    step("s1", "introduction", "O semáforo pendurado", "Apresentar a situação de equilíbrio.", [
      T("s1-t", "Equilíbrio do ponto material", "title"),
      DIAG("s1-fig", [-0.6, 10.6], [-3.2, 3.6], [
        sg([0, -3], [0, 3.2], "ink", "none", "", false, "bold"), sg([10, -3], [10, 3.2], "ink", "none", "", false, "bold"),
        sg([0, 3], [6.6, 0.5], "ink"), sg([10, 3], [6.6, 0.5], "ink"),
        pt([6.6, 0.5], "ink", "nó"), sg([6.6, 0.5], [6.6, -0.8], "ink"),
        { kind: "rect", from: [6.1, -2.6], to: [7.1, -0.8], ink: "data", fill: "highlight", dashed: false, label: "200 N" },
        { kind: "angle", vertex: [6.6, 0.5], from: [4.6, 0.5], to: [0, 3], radius: 1.4, label: "$30^\\circ$", ink: "variable", arrow: false, right: false },
        { kind: "angle", vertex: [6.6, 0.5], from: [8.6, 0.5], to: [10, 3], radius: 1.2, label: "$60^\\circ$", ink: "intermediate", arrow: false, right: false },
        sg([4.4, 0.5], [9, 0.5], "gray", "none", "", true),
      ], "lg", "cabo 1 a 30°, cabo 2 a 60°, ambos com a horizontal"),
      NOTE("s1-n", "definition", "Ponto material em equilíbrio", "Corpo cujas dimensões não importam, parado (ou em MRU). Pela 1ª lei: a resultante das forças sobre ele é nula."),
    ], [
      ["Hoje começamos a estática: corpos em equilíbrio.", ["s1-t"]],
      ["Um semáforo de 200 newtons pende de um nó; dois cabos seguram o nó, com inclinações diferentes. Quanto cada cabo precisa aguentar?", ["s1-fig"]],
      ["O nó é um ponto material: não importa seu tamanho, e ele está parado. Pela primeira lei, a soma das forças sobre ele é zero.", ["s1-n"]],
    ]),
    step("s2", "concepts", "A condição de equilíbrio", "Escrever a condição de equilíbrio em componentes.", [
      EQ("s2-eq", "\\sum \\vec F = \\vec 0 \\iff \\begin{cases} \\sum F_x = 0 \\\\ \\sum F_y = 0 \\end{cases}", "result", "lg"),
      DIAG("s2-fig", [-4, 4], [-3.4, 3], [
        vc([0, 0], [-2.6, 1.5], "variable", "$T_1$"), vc([0, 0], [1.25, 2.17], "intermediate", "$T_2$"), vc([0, 0], [0, -2.9], "red", "$P$"),
        sg([-2.6, 1.5], [-2.6, 0], "gray", "none", "", true), sg([1.25, 2.17], [1.25, 0], "gray", "none", "", true),
        sg([-3.4, 0], [3, 0], "gray", "none", "", true), pt([0, 0], "ink", ""),
      ], "sm", "as três forças sobre o nó"),
    ], [
      ["Equilíbrio é resultante nula. Como a resultante é um vetor, isso vale em cada eixo: a soma das componentes horizontais é zero, e a das verticais também.", ["s2-eq"]],
      ["Sobre o nó agem três forças: as duas trações, ao longo dos cabos, e o peso do semáforo, transmitido pelo fio de baixo. Desenho as três saindo do nó — o primeiro passo de todo problema de estática.", ["s2-fig"]],
    ]),
    step("s3", "development", "Decompondo as trações", "Escrever as componentes de cada tração.", [
      DER("s3-d", [
        ["x:\\; T_2\\cos 60^\\circ - T_1\\cos 30^\\circ = 0", "none", "os cabos puxam um contra o outro"],
        ["y:\\; T_1\\sin 30^\\circ + T_2\\sin 60^\\circ - P = 0", "none", "juntos sustentam o peso"],
      ], "vertical", "lg"),
      NOTE("s3-n", "tip", "Qual é seno, qual é cosseno?", "Com o ângulo medido da horizontal: componente horizontal = $T\\cos\\theta$; vertical = $T\\sin\\theta$. Se o ângulo for medido da vertical, trocam."),
    ], [
      ["Com os ângulos medidos da horizontal, cada tração tem componente horizontal $T\\cos\\theta$ e vertical $T\\sin\\theta$. Na horizontal, os cabos puxam em sentidos opostos e se equilibram. Na vertical, juntos seguram os 200 newtons.", ["s3-d"]],
      ["Cuidado com a troca de seno e cosseno: ela depende de onde o ângulo é medido. Olhe o desenho, não a fórmula decorada.", ["s3-n"]],
    ]),
    step("s4", "solution", "Item (a): as trações", "Resolver o sistema.", [
      T("s4-s", "(a) Trações nos cabos", "subtitle"),
      DER("s4-d", [
        ["x:\\; 0{,}50\\,T_2 = 0{,}87\\,T_1 \\Rightarrow T_2 = 1{,}73\\,T_1", "none", "", "intermediate"],
        ["y:\\; 0{,}50\\,T_1 + 0{,}87 \\times 1{,}73\\,T_1 = 200 \\Rightarrow 2{,}0\\,T_1 = 200", "implies", ""],
        ["T_1 = 100\\,\\text{N};\\quad T_2 \\approx 173\\,\\text{N}", "therefore", "", "intermediate"],
      ]),
      RES("s4-r", "Item (a)", "T_1 = 100\\,\\text{N};\\quad T_2 \\approx 173\\,\\text{N}"),
    ], [
      ["Da equação horizontal, $T_2$ é $1{,}73$ vez $T_1$. Substituindo na vertical: $0{,}5\\,T_1 + 1{,}5\\,T_1 = 200$, então $T_1 = 100$ newtons e $T_2 \\approx 173$.", ["s4-s", "s4-d"]],
      ["O cabo mais em pé, o de 60 graus, carrega mais. E a soma das trações, 273 N, passa do peso: os cabos gastam força puxando um contra o outro.", ["s4-r"]],
    ], {
      newPage: true,
      pads: [
        pad("s4-r1", "O triângulo de forças: outro caminho", "Resolução geométrica, útil quando os ângulos são notáveis.", {
          anchor: "s4-d",
          elements: [
            T("s4-r1-q", "Equilíbrio de três forças: colocadas ponta com cauda, elas formam um triângulo fechado."),
            DIAG("s4-r1-f", [-0.6, 3.2], [-0.4, 4.4], [
              vc([0, 4], [0, 0], "red", "$P = 200$"), vc([0, 0], [1.73 * 1.0, 1.0], "variable", "$T_1$"), vc([1.73, 1.0], [0, 4], "intermediate", "$T_2$"),
            ], "sm", "P, T₁ e T₂ fecham o triângulo"),
            DER("s4-r1-d", [
              ["\\text{ângulos do triângulo: } 30^\\circ,\\; 60^\\circ,\\; 90^\\circ", "none", "os cabos são perpendiculares entre si"],
              ["T_1 = P\\sin 30^\\circ = 100\\,\\text{N};\\quad T_2 = P\\cos 30^\\circ \\approx 173\\,\\text{N}", "therefore", "triângulo retângulo de hipotenusa $P$", "result"],
            ]),
          ],
          say: [
            ["Se a resultante é zero, as três forças, colocadas uma na ponta da outra, voltam ao ponto de partida: formam um triângulo fechado.", ["s4-r1-q", "s4-r1-f"]],
            ["Aqui os cabos fazem 30 e 60 graus com a horizontal: são perpendiculares entre si. O triângulo é retângulo, com o peso na hipotenusa. Então $T_1 = P\\sin 30^\\circ$ e $T_2 = P\\cos 30^\\circ$ — sem sistema nenhum.", ["s4-r1-d"]],
          ],
        }),
      ],
    }),
    step("s5", "solution", "Itens (b) e (c): cabos simétricos e quase horizontais", "Analisar o caso simétrico e o limite de ângulo pequeno.", [
      T("s5-s", "(b) e (c)", "subtitle"),
      DER("s5-d", [
        ["\\text{simétrico: } 2\\,T\\sin\\theta = P \\Rightarrow T = \\dfrac{P}{2\\sin\\theta}", "none", "as horizontais se cancelam"],
        ["\\theta = 30^\\circ: T = \\dfrac{200}{2 \\times 0{,}50} = 200\\,\\text{N}", "none", "(b): cada cabo aguenta o peso inteiro!", "intermediate"],
        ["\\theta \\to 0 \\Rightarrow \\sin\\theta \\to 0 \\Rightarrow T \\to \\infty", "none", "(c)", "intermediate"],
      ]),
      NOTE("s5-n", "warning", "Não existe fio perfeitamente horizontal com carga", "Com $10^\\circ$, $T \\approx 2{,}9\\,P$; com $5^\\circ$, $T \\approx 5{,}7\\,P$. Por isso varais e cabos de energia são instalados com alguma \"barriga\"."),
    ], [
      ["Com os dois cabos a 30 graus, por simetria as trações são iguais, e duas componentes verticais seguram o peso: $2T\\sin\\theta = P$. Com seno de 30 igual a meio, cada cabo aguenta 200 N — o peso inteiro, cada um!", ["s5-s", "s5-d"]],
      ["E quanto mais esticado o cabo, menor o ângulo, menor o seno — e maior a tração. Um cabo quase horizontal precisaria de uma tração enorme. É por isso que um varal esticado demais arrebenta com pouca roupa.", ["s5-n"]],
    ], { newPage: true }),
    step("s6", "verification", "Conferindo e resumindo", "Conferir o equilíbrio e reunir o método.", [
      DER("s6-d", [
        ["x:\\; 173 \\times 0{,}50 = 86{,}5 \\approx 100 \\times 0{,}87 = 87 \\;\\checkmark", "none", ""],
        ["y:\\; 100 \\times 0{,}50 + 173 \\times 0{,}87 = 50 + 150 = 200 \\;\\checkmark", "none", "", "intermediate"],
      ]),
      LIST("s6-sum", ["equilíbrio: $\\sum F_x = 0$ e $\\sum F_y = 0$", "desenhe todas as forças saindo do ponto", "ângulo da horizontal: $T\\cos\\theta$ (x) e $T\\sin\\theta$ (y)", "três forças em equilíbrio formam um triângulo fechado", "simétrico: $T = P/(2\\sin\\theta)$ — cresce muito com ângulo pequeno"], "check", "variable"),
    ], [
      ["Conferindo: na horizontal, $86{,}5$ contra 87 — iguais, dentro do arredondamento. Na vertical, 50 mais 150, os 200 do peso.", ["s6-d"]],
      ["Resumo: resultante nula em cada eixo; desenhe as forças; decomponha com cuidado; três forças fecham um triângulo; e fio esticado demais tem tração enorme.", ["s6-sum"]],
    ], { newPage: true }),
  ],
  simulator: {
    kind: "knot",
    title: "O nó do semáforo",
    goal: "Ver como as trações mudam com os ângulos dos cabos.",
    params: [{ key: "P", value: 200 }, { key: "alpha", value: 30 }, { key: "beta", value: 60 }],
    experiments: [
      { id: "e1", title: "O item (a)", instruction: "Peso de 200 N, cabos a 30° e 60°.", params: [{ key: "P", value: 200 }, { key: "alpha", value: 30 }, { key: "beta", value: 60 }], question: "Quais as trações? Qual cabo carrega mais?", answer: "T₁ = 100 N e T₂ ≈ 173 N: o cabo mais em pé (60°) carrega mais." },
      { id: "e2", title: "Cabos simétricos", instruction: "Os dois cabos a 30°.", params: [{ key: "P", value: 200 }, { key: "alpha", value: 30 }, { key: "beta", value: 30 }], question: "Quanto vale cada tração?", answer: "200 N cada: o peso inteiro em cada cabo." },
      { id: "e3", title: "Cabos quase horizontais", instruction: "Os dois cabos a 10°.", params: [{ key: "P", value: 200 }, { key: "alpha", value: 10 }, { key: "beta", value: 10 }], question: "O que acontece com as trações?", answer: "Cerca de 576 N cada: quase três vezes o peso." },
      { id: "e4", title: "Quase verticais", instruction: "Os dois cabos a 80°.", params: [{ key: "P", value: 200 }, { key: "alpha", value: 80 }, { key: "beta", value: 80 }], question: "E agora?", answer: "Cerca de 102 N cada: quase metade do peso, como se fossem verticais." },
    ],
    studentQuestions: [{ question: "Por que a soma das trações passa do peso?", answer: "Porque parte de cada tração é horizontal: os cabos gastam força puxando um contra o outro. Só as componentes verticais sustentam o peso." }],
  },
};
